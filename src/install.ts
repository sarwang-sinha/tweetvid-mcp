import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir, platform } from "node:os";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

type ClaudeConfig = {
  mcpServers?: Record<string, unknown>;
};

export function claudeDesktopConfigPath(): string {
  if (platform() !== "darwin") {
    throw new Error("Automatic Claude Desktop install is currently supported on macOS only. Use the manual README config for this system.");
  }
  return join(homedir(), "Library", "Application Support", "Claude", "claude_desktop_config.json");
}

export async function installClaudeDesktop(options: { token?: string; apiBase?: string } = {}): Promise<string> {
  const token = (options.token || (await promptToken())).trim();
  if (!token.startsWith("tv_agent_")) {
    throw new Error("TweetVid agent token must start with tv_agent_.");
  }
  const configPath = claudeDesktopConfigPath();
  const config = await readClaudeConfig(configPath);
  const mcpServers = config.mcpServers && typeof config.mcpServers === "object" ? config.mcpServers : {};
  const env: Record<string, string> = {
    TWEETVID_AGENT_TOKEN: token
  };
  if (options.apiBase) {
    env.TWEETVID_API_BASE = options.apiBase;
  }
  mcpServers.tweetvid = {
    command: "npx",
    args: ["-y", "tweetvid-mcp"],
    env
  };
  config.mcpServers = mcpServers;
  await mkdir(dirname(configPath), { recursive: true });
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  return configPath;
}

async function readClaudeConfig(configPath: string): Promise<ClaudeConfig> {
  if (!existsSync(configPath)) {
    return {};
  }
  const text = await readFile(configPath, "utf8");
  if (!text.trim()) {
    return {};
  }
  return JSON.parse(text) as ClaudeConfig;
}

async function promptToken(): Promise<string> {
  const rl = createInterface({ input, output });
  try {
    return await rl.question("Paste your TweetVid agent token (tv_agent_...): ");
  } finally {
    rl.close();
  }
}
