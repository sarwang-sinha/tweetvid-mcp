import { describe, expect, it } from "vitest";
import { DEFAULT_API_BASE, normalizeApiBase, redactSecrets, resolveConfig } from "../src/config.js";

describe("config", () => {
  it("requires a TweetVid agent token", () => {
    expect(() => resolveConfig({})).toThrow("TWEETVID_AGENT_TOKEN is required");
  });

  it("requires the expected token prefix", () => {
    expect(() => resolveConfig({ TWEETVID_AGENT_TOKEN: "wrong" })).toThrow("must start with tv_agent_");
  });

  it("uses default API base and trims custom base", () => {
    expect(resolveConfig({ TWEETVID_AGENT_TOKEN: "tv_agent_abc" }).apiBase).toBe(DEFAULT_API_BASE);
    expect(normalizeApiBase("https://example.com/api/v1/agent///")).toBe("https://example.com/api/v1/agent");
  });

  it("redacts TweetVid tokens from errors", () => {
    expect(redactSecrets("failed for tv_agent_secret-value")).not.toContain("tv_agent_secret");
  });
});
