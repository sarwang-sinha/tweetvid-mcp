import { Command } from "commander";
import { redactSecrets } from "./config.js";
import { installClaudeDesktop } from "./install.js";
import { startServer } from "./server.js";

export function createProgram(): Command {
  const program = new Command();

  program
    .name("tweetvid-mcp")
    .description("TweetVid MCP server for safe core video rendering workflows.")
    .version("0.1.0");

  program
    .command("install")
    .description("Install TweetVid MCP into Claude Desktop on macOS.")
    .option("--key <token>", "TweetVid agent token. Prefer the prompt or environment variable when possible.")
    .option("--api-base <url>", "Override TweetVid Agent API base URL.")
    .action(async (options: { key?: string; apiBase?: string }) => {
      try {
        const path = await installClaudeDesktop({ token: options.key, apiBase: options.apiBase });
        console.log(`TweetVid MCP installed. Restart Claude Desktop. Config: ${path}`);
      } catch (error) {
        console.error(redactSecrets(error, options.key));
        process.exitCode = 1;
      }
    });

  program.action(async () => {
    try {
      await startServer();
    } catch (error) {
      console.error(redactSecrets(error, process.env.TWEETVID_AGENT_TOKEN));
      process.exitCode = 1;
    }
  });

  return program;
}
