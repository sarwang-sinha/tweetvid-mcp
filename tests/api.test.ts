import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TweetVidApiClient } from "../src/api.js";

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

describe("TweetVidApiClient", () => {
  it("sends bearer auth on API calls", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const client = new TweetVidApiClient(
      { apiBase: "https://tweetvid.test/api/v1/agent", agentToken: "tv_agent_secret" },
      fetchMock as unknown as typeof fetch
    );

    await client.get("/me");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://tweetvid.test/api/v1/agent/me",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer tv_agent_secret" })
      })
    );
  });

  it("redacts API token from errors", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ detail: { error: { message: "bad tv_agent_secret", retryable: false } } }), {
        status: 400,
        headers: { "content-type": "application/json" }
      })
    );
    const client = new TweetVidApiClient(
      { apiBase: "https://tweetvid.test/api/v1/agent", agentToken: "tv_agent_secret" },
      fetchMock as unknown as typeof fetch
    );

    await expect(client.get("/me")).rejects.toThrow("[REDACTED_TWEETVID_AGENT_TOKEN]");
    await expect(client.get("/me")).rejects.not.toThrow("tv_agent_secret");
  });

  it("does not send social fields when creating videos", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: "processing" }), { status: 200 }));
    const client = new TweetVidApiClient(
      { apiBase: "https://tweetvid.test/api/v1/agent", agentToken: "tv_agent_secret" },
      fetchMock as unknown as typeof fetch
    );

    await client.createVideo({ tweet_text: "Build in public", idempotency_key: "idem-1" });
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const form = init.body as FormData;

    expect(form.has("tweet_text")).toBe(true);
    expect(form.has("post_to_youtube")).toBe(false);
    expect(form.has("post_to_instagram")).toBe(false);
    expect(form.has("post_to_tiktok")).toBe(false);
    expect(init.headers).toEqual(expect.objectContaining({ "Idempotency-Key": "idem-1" }));
  });

  it("downloads videos to the requested output path", async () => {
    const dir = await mkdtemp(join(tmpdir(), "tweetvid-mcp-"));
    tempDirs.push(dir);
    const outputPath = join(dir, "video.mp4");
    const fetchMock = vi.fn(async () => new Response(Buffer.from("mp4-bytes"), { status: 200 }));
    const client = new TweetVidApiClient(
      { apiBase: "https://tweetvid.test/api/v1/agent", agentToken: "tv_agent_secret" },
      fetchMock as unknown as typeof fetch
    );

    const result = await client.downloadVideo({ video_id: "1234567890", output_path: outputPath });

    expect(result).toEqual({ output_path: outputPath, bytes: 9 });
    expect(await readFile(outputPath, "utf8")).toBe("mp4-bytes");
  });
});
