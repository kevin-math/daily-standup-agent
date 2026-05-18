# Prerequisites

Everything you need to run the standup agent on a fresh machine.

---

## 1. Claude Code CLI

Install from [claude.ai/code](https://claude.ai/code), then authenticate:

```powershell
claude --version   # confirm it's installed
claude             # opens interactive session — authenticate on first run
```

---

## 2. Node.js 18+

Download from [nodejs.org](https://nodejs.org). Verify:

```powershell
node --version   # must be v18 or higher
```

Then install project dependencies:

```powershell
cd standup-master
npm install
```

---

## 3. MCP Servers

Three MCP servers must be connected in Claude Code. Connect them via **Claude Code → Settings → MCP Servers**. Each authenticates via OAuth on first use.

| Server | Provider | Used for |
|--------|----------|---------|
| Atlassian | Atlassian Cloud | Jira tickets and mentions |
| GitHub (`github-mcp`) | GitHub | Pull requests and notifications |
| Microsoft 365 | Microsoft | Outlook calendar |

> These are user-level connections — set them up once and they work for all projects.

---

## 4. Slack Webhook

Create an Incoming Webhook for your Slack workspace:

1. Go to **api.slack.com/apps** → your app (or create one) → **Incoming Webhooks**
2. Toggle **Activate Incoming Webhooks** on
3. Click **Add New Webhook to Workspace** → select a channel
4. Copy the webhook URL

Create a `.env` file in the project root:

```
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

> `.env` is not committed to the repo — you must create it manually on each machine.

---

## Quick Checklist

```
[ ] claude --version          → responds with a version
[ ] node --version            → v18 or higher
[ ] npm install               → no errors
[ ] Atlassian MCP connected   → Claude Code Settings → MCP Servers
[ ] GitHub MCP connected      → Claude Code Settings → MCP Servers
[ ] Microsoft 365 connected   → Claude Code Settings → MCP Servers
[ ] .env created              → contains SLACK_WEBHOOK_URL
```

Once all boxes are ticked, run:

```powershell
.\run.ps1
```
