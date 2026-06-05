import { z } from "zod";
import { TweetVidApiClient } from "./api.js";

const EmptyInput = {};

export const CreatePreviewSchema = {
  text: z.string().min(1).max(512).describe("Tweet or short-form text for a static preview.")
};

export const CreateVideoSchema = {
  tweet_text: z.string().min(1).max(512).describe("Tweet or short script text to render."),
  tweet_id: z.string().optional().describe("Optional source tweet ID for idempotent source tracking."),
  voice_type: z.enum(["ai", "cloned"]).default("ai").describe("Use an AI voice or an existing cloned voice."),
  voice_id: z.string().optional().describe("Optional AI voice ID or cloned voice record ID."),
  tweet_author: z.string().default("User").describe("Display author/handle for the render."),
  background_color: z.string().default("#0a1128").describe("Hex background color when the template allows it."),
  template_id: z.string().optional().describe("Optional TweetVid template ID from list_templates."),
  attached_photo_path: z.string().optional().describe("Optional local image path to attach to the render."),
  idempotency_key: z.string().optional().describe("Optional retry key. Generated automatically when omitted.")
};

export const VideoIdSchema = {
  video_id: z.string().min(1).describe("TweetVid video ID.")
};

export const DownloadVideoSchema = {
  video_id: z.string().min(1).describe("TweetVid video ID."),
  output_path: z.string().optional().describe("Optional local output path. Defaults to ~/Downloads/tweetvid_<id>.mp4.")
};

export type ToolDefinition = {
  name: string;
  description: string;
  inputSchema: Record<string, z.ZodTypeAny>;
  handler: (client: TweetVidApiClient, args: Record<string, unknown>) => Promise<unknown>;
};

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "get_workspace",
    description: "Read TweetVid plan, quota, connected channels, and token metadata.",
    inputSchema: EmptyInput,
    handler: (client) => client.get("/me")
  },
  {
    name: "get_quota",
    description: "Read TweetVid render quota, reset timing, and rendering availability.",
    inputSchema: EmptyInput,
    handler: (client) => client.get("/quota")
  },
  {
    name: "get_render_options",
    description: "Read available TweetVid templates, voices, defaults, upload constraints, and plan-gated capabilities.",
    inputSchema: EmptyInput,
    handler: (client) => client.get("/render-options")
  },
  {
    name: "list_templates",
    description: "List renderable TweetVid templates in the authenticated workspace.",
    inputSchema: EmptyInput,
    handler: (client) => client.get("/templates")
  },
  {
    name: "list_voices",
    description: "List AI voices and active custom voices available to TweetVid renders.",
    inputSchema: EmptyInput,
    handler: (client) => client.get("/voices")
  },
  {
    name: "create_preview",
    description: "Create a static TweetVid preview from text. This does not consume full render quota.",
    inputSchema: CreatePreviewSchema,
    handler: (client, args) => client.createPreview(String(args.text || ""))
  },
  {
    name: "create_video",
    description: "Create a full TweetVid video render. MCP v1 does not publish or schedule social posts.",
    inputSchema: CreateVideoSchema,
    handler: (client, args) =>
      client.createVideo({
        tweet_text: String(args.tweet_text || ""),
        tweet_id: optionalString(args.tweet_id),
        voice_type: args.voice_type === "cloned" ? "cloned" : "ai",
        voice_id: optionalString(args.voice_id),
        tweet_author: optionalString(args.tweet_author) || "User",
        background_color: optionalString(args.background_color) || "#0a1128",
        template_id: optionalString(args.template_id),
        attached_photo_path: optionalString(args.attached_photo_path),
        idempotency_key: optionalString(args.idempotency_key)
      })
  },
  {
    name: "get_video_status",
    description: "Poll TweetVid render status and retrieve output URLs when ready.",
    inputSchema: VideoIdSchema,
    handler: (client, args) => client.get(`/videos/${encodeURIComponent(String(args.video_id || ""))}`)
  },
  {
    name: "download_video",
    description: "Download a completed TweetVid MP4 to ~/Downloads or an explicit local output path.",
    inputSchema: DownloadVideoSchema,
    handler: (client, args) =>
      client.downloadVideo({
        video_id: String(args.video_id || ""),
        output_path: optionalString(args.output_path)
      })
  },
  {
    name: "share_video",
    description: "Enable a public TweetVid share link for a completed video.",
    inputSchema: VideoIdSchema,
    handler: (client, args) => client.postJson(`/videos/${encodeURIComponent(String(args.video_id || ""))}/share`)
  }
];

function optionalString(value: unknown): string | undefined {
  const normalized = String(value || "").trim();
  return normalized || undefined;
}

export function textResult(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(value, null, 2)
      }
    ]
  };
}
