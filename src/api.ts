import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";
import { TweetVidMcpConfig, redactSecrets } from "./config.js";

export class TweetVidApiError extends Error {
  status: number;
  payload: unknown;
  retryable: boolean;

  constructor(message: string, options: { status: number; payload: unknown; retryable?: boolean }) {
    super(message);
    this.name = "TweetVidApiError";
    this.status = options.status;
    this.payload = options.payload;
    this.retryable = Boolean(options.retryable);
  }
}

export type CreateVideoInput = {
  tweet_text: string;
  tweet_id?: string;
  voice_type?: "ai" | "cloned";
  voice_id?: string;
  tweet_author?: string;
  background_color?: string;
  template_id?: string;
  attached_photo_path?: string;
  idempotency_key?: string;
};

export type DownloadVideoInput = {
  video_id: string;
  output_path?: string;
};

type FetchLike = typeof fetch;

export class TweetVidApiClient {
  private readonly config: TweetVidMcpConfig;
  private readonly fetchImpl: FetchLike;

  constructor(config: TweetVidMcpConfig, fetchImpl: FetchLike = fetch) {
    this.config = config;
    this.fetchImpl = fetchImpl;
  }

  async get(path: string): Promise<unknown> {
    return this.requestJson(path, { method: "GET" });
  }

  async postForm(path: string, form: FormData, headers: Record<string, string> = {}): Promise<unknown> {
    return this.requestJson(path, {
      method: "POST",
      body: form as unknown as BodyInit,
      headers
    });
  }

  async postJson(path: string): Promise<unknown> {
    return this.requestJson(path, { method: "POST" });
  }

  async createPreview(text: string): Promise<unknown> {
    const form = new FormData();
    form.set("text", text);
    return this.postForm("/previews", form);
  }

  async createVideo(input: CreateVideoInput): Promise<unknown> {
    const form = new FormData();
    form.set("tweet_text", input.tweet_text);
    this.setOptionalFormValue(form, "tweet_id", input.tweet_id);
    form.set("voice_type", input.voice_type || "ai");
    this.setOptionalFormValue(form, "voice_id", input.voice_id);
    form.set("tweet_author", input.tweet_author || "User");
    form.set("background_color", input.background_color || "#0a1128");
    this.setOptionalFormValue(form, "template_id", input.template_id);
    if (input.attached_photo_path) {
      const fileName = basename(input.attached_photo_path);
      const bytes = await import("node:fs/promises").then((fs) => fs.readFile(input.attached_photo_path!));
      form.set("attached_photo", new File([bytes], fileName));
    }
    const idempotencyKey = input.idempotency_key || `tweetvid-mcp-${randomUUID()}`;
    return this.postForm("/videos", form, { "Idempotency-Key": idempotencyKey });
  }

  async downloadVideo(input: DownloadVideoInput): Promise<{ output_path: string; bytes: number }> {
    const outputPath = input.output_path || join(homedir(), "Downloads", `tweetvid_${input.video_id.slice(0, 8)}.mp4`);
    await mkdir(dirname(outputPath), { recursive: true });
    const response = await this.fetchImpl(this.url(`/videos/${encodeURIComponent(input.video_id)}/download`), {
      method: "GET",
      headers: this.authHeaders()
    });
    if (!response.ok) {
      await this.throwApiError(response);
    }
    if (!response.body) {
      throw new TweetVidApiError("TweetVid returned an empty download response.", {
        status: response.status,
        payload: null,
        retryable: true
      });
    }
    const arrayBuffer = await response.arrayBuffer();
    const bytes = Buffer.from(arrayBuffer);
    await writeFile(outputPath, bytes);
    return { output_path: outputPath, bytes: bytes.byteLength };
  }

  authHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.agentToken}`
    };
  }

  private setOptionalFormValue(form: FormData, key: string, value: string | undefined): void {
    const normalized = String(value || "").trim();
    if (normalized) {
      form.set(key, normalized);
    }
  }

  private async requestJson(path: string, init: RequestInit): Promise<unknown> {
    const response = await this.fetchImpl(this.url(path), {
      ...init,
      headers: {
        ...this.authHeaders(),
        ...(init.headers || {})
      }
    });
    if (!response.ok) {
      await this.throwApiError(response);
    }
    return response.json();
  }

  private url(path: string): string {
    return `${this.config.apiBase}${path.startsWith("/") ? path : `/${path}`}`;
  }

  private async throwApiError(response: Response): Promise<never> {
    let payload: unknown = null;
    let message = `TweetVid API request failed with status ${response.status}.`;
    let retryable = response.status >= 500;
    try {
      payload = await response.json();
      const detail = typeof payload === "object" && payload !== null ? (payload as { detail?: unknown }).detail : undefined;
      const error = typeof detail === "object" && detail !== null ? (detail as { error?: { message?: string; retryable?: boolean } }).error : undefined;
      if (error?.message) {
        message = error.message;
      } else if (typeof detail === "string") {
        message = detail;
      }
      if (typeof error?.retryable === "boolean") {
        retryable = error.retryable;
      }
    } catch {
      const text = await response.text().catch(() => "");
      if (text) {
        message = text;
      }
    }
    throw new TweetVidApiError(redactSecrets(message, this.config.agentToken), {
      status: response.status,
      payload,
      retryable
    });
  }
}
