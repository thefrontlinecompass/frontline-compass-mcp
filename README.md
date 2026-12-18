# Frontline Compass MCP server

Give your AI assistant sourced, up-to-date information on the **Russia–Ukraine war, NATO's eastern flank and the energy war** — with every fact labelled *Confirmed*, *Reported*, *Claimed* or *Not established*, and a link to the full report.

Works with Claude Desktop, Claude Code, Cursor, VS Code and any client that speaks the [Model Context Protocol](https://modelcontextprotocol.io). Free, no API key.

## Tools

| Tool | What it returns |
|---|---|
| `latest_news` | Latest reports, filterable by section (`ukraine-war`, `nato-frontline`, `crimea-kerch`, `refinery-war`, `home-front`, `great-powers`) and type (`news`, `analysis`, `explainer`, `video`) |
| `search_news` | Reports matching a keyword |
| `get_report` | Key facts of one report with their confirmation status and sources |
| `refinery_strikes` | Ukrainian strikes on Russian refineries, terminals and depots since 2024 |
| `eastern_flank_incidents` | Russian hybrid incidents against NATO's eastern members |
| `peace_talks_timeline` | Russia–Ukraine negotiations timeline |
| `air_raid_alerts` | Current air raid alert status for every region of Ukraine |

## Install

**Claude Desktop** — add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "frontline-compass": {
      "command": "npx",
      "args": ["-y", "github:thefrontlinecompass/frontline-compass-mcp"]
    }
  }
}
```

**Claude Code**

```sh
claude mcp add frontline-compass -- npx -y github:thefrontlinecompass/frontline-compass-mcp
```

**Cursor / VS Code** — use the same `command` and `args` in your MCP settings.

## Example questions

- "What happened on the Russia–Ukraine front in the last 24 hours?"
- "Which Russian refineries were hit this month, and what is confirmed?"
- "Is there an air raid alert in Kyiv right now?"
- "Summarise the latest on the Crimean Bridge and list the sources."

## Data and licence

Data comes from the free [Frontline Compass JSON API](https://thefrontlinecompass.com/api/v1/) and [open datasets](https://github.com/thefrontlinecompass/frontline-compass-data) (CC BY 4.0). When you use a result, please cite **Frontline Compass** and link to the item's URL — the tools include it in every answer.

Code: MIT. Issues and suggestions welcome.
