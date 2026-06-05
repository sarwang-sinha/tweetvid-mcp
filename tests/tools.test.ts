import { describe, expect, it } from "vitest";
import { CreateVideoSchema, TOOL_DEFINITIONS } from "../src/tools.js";

describe("tool definitions", () => {
  it("exposes the v1 core video tools", () => {
    expect(TOOL_DEFINITIONS.map((tool) => tool.name)).toMatchInlineSnapshot(`
      [
        "get_workspace",
        "get_quota",
        "get_render_options",
        "list_templates",
        "list_voices",
        "create_preview",
        "create_video",
        "get_video_status",
        "download_video",
        "share_video",
      ]
    `);
  });

  it("does not expose social publishing fields in create_video", () => {
    const keys = Object.keys(CreateVideoSchema);
    expect(keys).not.toContain("post_to_youtube");
    expect(keys).not.toContain("post_to_instagram");
    expect(keys).not.toContain("post_to_tiktok");
    expect(keys).not.toContain("youtube_scheduled_at");
    expect(keys).not.toContain("instagram_scheduled_at");
  });
});
