export const DEFAULT_API_BASE = "https://tweetvid.in/api/v1/agent";

export type TweetVidMcpConfig = {
  apiBase: string;
  agentToken: string;
};

export function redactSecrets(value: unknown, token?: string): string {
  let text = value instanceof Error ? value.message : String(value ?? "");
  if (token) {
    text = text.split(token).join("[REDACTED_TWEETVID_AGENT_TOKEN]");
  }
  text = text.replace(/tv_agent_[A-Za-z0-9._~+-]+/g, "[REDACTED_TWEETVID_AGENT_TOKEN]");
  return text;
}

export function normalizeApiBase(value: string | undefined): string {
  const raw = (value || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
  if (!raw) {
    return DEFAULT_API_BASE;
  }
  return raw;
}

export function resolveConfig(env: NodeJS.ProcessEnv = process.env): TweetVidMcpConfig {
  const agentToken = String(env.TWEETVID_AGENT_TOKEN || "").trim();
  if (!agentToken) {
    throw new Error(
      "TWEETVID_AGENT_TOKEN is required. Create a token in TweetVid Dashboard > Settings > Agent Access."
    );
  }
  if (!agentToken.startsWith("tv_agent_")) {
    throw new Error("TWEETVID_AGENT_TOKEN must start with tv_agent_.");
  }
  return {
    apiBase: normalizeApiBase(env.TWEETVID_API_BASE),
    agentToken
  };
}
