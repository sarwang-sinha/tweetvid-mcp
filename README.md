# tweetvid-mcp

Official MCP server for TweetVid. It lets Claude, Cursor, and other MCP clients render tweet or short-form text videos through your TweetVid account.

MCP v1 is intentionally render-only. It can create previews, create video renders, check status, download finished MP4s, and create share links. It does not publish or schedule posts to social channels.

## Requirements

- Node.js 20 or newer
- A TweetVid account with an active workspace
- A personal agent token from TweetVid Dashboard > Settings > Agent Access

## Claude Desktop

```bash
npx tweetvid-mcp install
```

The installer prompts for your `tv_agent_...` token and writes your Claude Desktop MCP config on macOS. Restart Claude Desktop after installation.

Manual config:

```json
{
  "mcpServers": {
    "tweetvid": {
      "command": "npx",
      "args": ["-y", "tweetvid-mcp"],
      "env": {
        "TWEETVID_AGENT_TOKEN": "tv_agent_your_token_here"
      }
    }
  }
}
```

## Claude Code

```bash
claude mcp add tweetvid -- npx -y tweetvid-mcp
export TWEETVID_AGENT_TOKEN=tv_agent_your_token_here
```

## Cursor / Manual

```json
{
  "mcpServers": {
    "tweetvid": {
      "command": "npx",
      "args": ["-y", "tweetvid-mcp"],
      "env": {
        "TWEETVID_AGENT_TOKEN": "tv_agent_your_token_here"
      }
    }
  }
}
```

For local development or staging, set:

```bash
export TWEETVID_API_BASE=http://127.0.0.1:8000/api/v1/agent
```

## Tools

- `get_workspace`: Read plan, quota, connected channels, and token metadata.
- `get_quota`: Read render quota and reset timing.
- `get_render_options`: Read templates, voices, defaults, upload constraints, and plan-gated capabilities.
- `list_templates`: List renderable user templates.
- `list_voices`: List AI and custom voices.
- `create_preview`: Create a static preview from text.
- `create_video`: Create a full TweetVid render. Supports text, template, voice, author, color, attached photo, and idempotency key. Social posting is not available in MCP v1.
- `get_video_status`: Poll render status and output URLs.
- `download_video`: Save a completed MP4 locally.
- `share_video`: Enable a public share link for a completed video.

## Optional X/Twitter Source Packets

TweetVid MCP renders the text, author, and media context you pass to it. If an
OpenClaw workflow needs to discover tweets first, keep that step outside
TweetVid and pass only reviewed inputs into `create_preview` or `create_video`.

For OpenClaw agents, [TweetClaw](https://github.com/Xquik-dev/tweetclaw) can
supply source packets from search tweets, search tweet replies, scrape tweets,
user lookup, follower export, media download, monitor snapshots, webhook events,
or giveaway draws.

```bash
openclaw plugins install npm:@xquik/tweetclaw
```

Use those packets to choose `tweet_text`, `tweet_id`, `tweet_author`, template,
and attached photo values. TweetVid remains render-only. Keep posting, replies,
direct messages, account actions, API keys, and approvals in the source
workflow or client.

## Security

- Never commit `TWEETVID_AGENT_TOKEN`.
- Use scoped tokens and revoke leaked tokens from TweetVid settings.
- MCP v1 does not expose social publishing tools.
- Downloaded videos are written only to `~/Downloads` by default or an explicit `output_path`.
