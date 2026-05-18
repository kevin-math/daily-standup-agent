# Standup Master — Claude Code Context

## What This Project Does

Generates a daily standup briefing by fetching live data from Jira, GitHub, and Outlook Calendar, then posting 5 focused Slack messages via webhook.

## How to Run

```powershell
.\run.ps1
```

This reads `daily-briefing-prompt.txt` and executes it via `claude -p`. Claude fetches data through MCP servers, writes `briefing.json`, then runs `node send-to-slack.js`.

## Key Files

| File | Purpose |
|------|---------|
| `daily-briefing-prompt.txt` | The full agent prompt — data fetching steps + Slack Block Kit JSON template |
| `send-to-slack.js` | Reads `briefing.json` (array of 5 payloads), posts each to Slack webhook with 300ms delay |
| `briefing.json` | Generated output — array of 5 Block Kit message objects |
| `run.ps1` | Entry point — passes prompt to `claude -p` |
| `.env` | `SLACK_WEBHOOK_URL` |
| `.claude/settings.json` | Pre-approved MCP and Bash permissions |

## Output Format

`briefing.json` is a JSON array of exactly 5 objects, each posted as a separate Slack message:

1. `📅 Today's Meetings` — calendar for the day
2. `🎯 My Tickets` — active sprint Jira tickets grouped by status
3. `💬 Jira Mentions` — brief summary of recent mentions (max 10, last 7 days)
4. `🌐 Pull Requests` — open PRs and review requests from GitHub notifications
5. `🔔 Focus for Today` — top 3 priorities with one-sentence reasoning

## MCP Servers Used

| Server | Data fetched |
|--------|-------------|
| `mcp__claude_ai_Atlassian` | Jira tickets (`assignee = currentUser() AND sprint in openSprints()`) + mentions |
| `mcp__github-mcp` | Unread notifications, open PRs |
| `mcp__claude_ai_Microsoft_365` | Today's Outlook calendar events |

## send-to-slack.js Behaviour

- Reads `briefing.json` — supports both a single object `{}` and an array `[]`
- Posts each message sequentially with 300ms between sends (preserves order in Slack)
- On JSON parse failure: falls back to `briefing.txt` plain text
- On `invalid_blocks` from Slack API: retries with plain `text` field only

## Permissions Required

`.claude/settings.json` must contain `"Write(briefing.json)"` for the agent to write its output. All MCP tool names and `"Bash(node send-to-slack.js)"` are pre-approved in that file.

## Environment

```
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

Node.js ESM (`"type": "module"` in package.json). Requires `dotenv` (`npm install`).
