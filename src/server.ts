import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TweetVidApiClient } from "./api.js";
import { resolveConfig } from "./config.js";
import { TOOL_DEFINITIONS, textResult } from "./tools.js";

export function createTweetVidMcpServer(client: TweetVidApiClient): McpServer {
  const server = new McpServer({
    name: "tweetvid",
    version: "0.1.0"
  });

  for (const tool of TOOL_DEFINITIONS) {
    server.tool(tool.name, tool.description, tool.inputSchema, async (args) => {
      const result = await tool.handler(client, args);
      return textResult(result);
    });
  }

  return server;
}

export async function startServer(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const config = resolveConfig(env);
  const client = new TweetVidApiClient(config);
  const server = createTweetVidMcpServer(client);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
