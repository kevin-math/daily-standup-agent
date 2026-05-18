# Standup Master

An autonomous daily standup agent built with Claude Code. Every morning it fetches live data from Jira, GitHub, and Outlook Calendar, then posts a concise 5-message briefing to Slack — all without any manual input.

---

## What It Does

At run time the agent:

1. Queries Jira for all tickets assigned to you in the active sprint
2. Queries Jira for recent mentions of you (last 7 days, capped at 10)
3. Fetches unread GitHub notifications and open pull requests
4. Fetches today's Outlook calendar events
5. Generates 5 short Slack messages and posts them to your channel

Each Slack message covers one topic so you can read the whole briefing in under a minute.

### The 5 Messages

| # | Message | Content |
|---|---------|---------|
| 1 | 📅 Today's Meetings | All calendar events with time, title, and status (cancelled / tentative / you are host) |
| 2 | 🎯 My Tickets | Active sprint tickets grouped by status (🟠 In Progress, 🟣 To Do, etc.) with Jira links |
| 3 | 💬 Jira Mentions | Brief summary — urgent items called out, low-signal mentions grouped into one line |
| 4 | 🌐 Pull Requests | Open PRs and pending review requests |
| 5 | 🔔 Focus for Today | Top 3 priorities with one-sentence reasoning, plus a closing motivational line |

---

## Architecture

```
run.ps1
  └── claude -p "daily-briefing-prompt.txt"
        ├── Atlassian MCP  →  Jira tickets + mentions
        ├── GitHub MCP     →  notifications + PRs
        ├── M365 MCP       →  Outlook calendar
        ├── writes briefing.json
        └── node send-to-slack.js
              └── POST × 5 to SLACK_WEBHOOK_URL
```

### Files

```
standup-master/
├── run.ps1                     # Entry point
├── daily-briefing-prompt.txt   # Agent prompt (data steps + Slack template)
├── send-to-slack.js            # Reads briefing.json, posts to Slack
├── briefing.json               # Generated — 5 Block Kit message payloads
├── package.json                # ESM, dotenv dependency
├── .env                        # SLACK_WEBHOOK_URL
└── .claude/
    └── settings.json           # Pre-approved MCP + Bash permissions
```

---

## Setup

### Prerequisites

- [Claude Code](https://claude.ai/code) CLI installed and authenticated
- Node.js 18+
- The following MCP servers connected in Claude Code:
  - Atlassian (Jira)
  - GitHub
  - Microsoft 365 (Outlook Calendar)

### Installation

```powershell
cd standup-master
npm install
```

### Configuration

**1. Create `.env`**

```env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

Create an Incoming Webhook in your Slack workspace: Slack App → Incoming Webhooks → Add New Webhook.

**2. Verify `.claude/settings.json`**

The file pre-approves all required MCP tools and write permissions so the agent runs without prompts. It must be valid JSON (no comments) and must include:

```json
{
  "permissions": {
    "allow": [
      "mcp__claude_ai_Atlassian__searchJiraIssuesUsingJql",
      "mcp__claude_ai_Microsoft_365__outlook_calendar_search",
      "mcp__github-mcp__list_notifications",
      "mcp__github-mcp__list_pull_requests",
      "Bash(node *)",
      "Write(**)"
    ]
  }
}
```

See the full list of required permissions in `.claude/settings.json`.

---

## Running

```powershell
.\run.ps1
```

The script passes the prompt to Claude via `claude -p`. Claude autonomously calls the MCP servers, writes `briefing.json`, and runs `node send-to-slack.js`.

### Scheduling (Windows Task Scheduler)

To run automatically every weekday morning:

1. Open Task Scheduler → Create Basic Task
2. Trigger: Daily, weekdays, e.g. 08:00 AWST
3. Action: Start a program
   - Program: `powershell.exe`
   - Arguments: `-NonInteractive -File "C:\dev\Claude\standup-master\run.ps1"`
4. Start in: `C:\dev\Claude\standup-master`

---

## Slack Message Format

Messages use [Slack Block Kit](https://api.slack.com/block-kit) — structured blocks rather than plain text. This gives:

- Bold `header` blocks for section titles
- Two-column `section.fields` for calendar entries (time | meeting details)
- `divider` blocks between items for readability
- `context` blocks for secondary info (sprint name, timestamps)
- Clickable Jira ticket links via mrkdwn `<URL|TEXT>` syntax
- Status emoji for instant visual scanning: 🟠 🟣 🔵 🧪 🔴 ✅

`briefing.json` is a JSON array of 5 payloads. `send-to-slack.js` posts them in sequence with 300ms between each to preserve ordering in Slack.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `error: unknown option '-Xd'` | Prompt text with a dash-prefixed word gets parsed as a CLI flag | Check `daily-briefing-prompt.txt` for any word starting with `-` that PowerShell word-splits |
| Write blocked — no `briefing.json` | `Write(**)` missing from settings.json | Add `"Write(**)"` to the allow list |
| All MCP tools blocked | `settings.json` is invalid JSON (e.g. has `//` comments) | Validate with `node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"` |
| Slack returns `invalid_blocks` | Block Kit JSON malformed | `send-to-slack.js` auto-retries with plain text fallback |
| `briefing.json` missing on Slack send | Write was blocked in this run | Fix permissions and re-run; the node script falls back to `briefing.txt` if present |

---

## How the Prompt Works

`daily-briefing-prompt.txt` is a plain text file structured in 6 steps:

- **Steps 1–4**: Explicit instructions for each MCP data fetch (JQL queries, API calls, result limits)
- **Step 5**: A Block Kit JSON template with `ALL_CAPS` placeholders that Claude fills with live data
- **Step 6**: Instructions to write `briefing.json` and run `node send-to-slack.js`

The template enforces brevity — each Slack message section has a word-count constraint and grouping rules (e.g. "group low-signal mentions into one summary line") so the output stays scannable.

---

## Customisation

**Change which Jira tickets appear**
Edit the JQL in Step 1 of `daily-briefing-prompt.txt`:
```
assignee = currentUser() AND sprint in openSprints() ORDER BY status ASC
```

**Add or remove Slack sections**
Edit the JSON template in Step 5. The array length must stay consistent with the count declared in the output rules.

**Change the time zone label**
Search for `AWST` in `daily-briefing-prompt.txt` and replace with your zone.

**Adjust mention lookback window**
Change `startOfDay(-7)` in Step 2 to e.g. `startOfDay(-3)` for 3 days.
