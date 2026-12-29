# Model Context Protocol (MCP) & AI Integration Guide

## 1. Overview
The **Maheswaran Chess Academy MCP Server** provides tools, resources, and prompts for AI assistants (such as Claude Desktop, Cursor, Antigravity, or custom agents) to interact directly with academy databases, solve chess puzzles, explain positions, and search curriculum courses.

---

## 2. Admin AI Key Configuration (Admin Panel)

1. Log in to the Payload Admin Panel at `/admin`.
2. In the navigation sidebar under **Academy Admin**, click **AI & Coach Settings** (`/admin/globals/ai-settings`).
3. Configure the following fields:
   - **Enable AI Coaching Ecosystem**: Toggle to enable/disable features.
   - **AI Provider**: Choose between **Google Gemini**, **OpenAI**, **Groq**, **OpenRouter**, or **Anthropic**.
   - **AI Provider API Key**: Paste your key (e.g. `AIzaSy...` for Gemini or `sk-...` for OpenAI/Groq).
   - **Model Identifier**: Specify the model (e.g., `gemini-1.5-flash`, `gpt-4o-mini`, `llama-3.3-70b-versatile`).
   - **Coach Tone & Persona**: Select Grandmaster Maheswaran, Tactical Mentor, Friendly Trainer, or Tournament Master.
   - **Custom Coaching Guidelines**: Customize academy rules, calculation philosophies, or training advice.
   - **Feature Toggles**: Individually enable or disable puzzle hints, FEN analysis, or student chat.
4. Click **Save Changes**. Changes take effect immediately without restarting the server!

---

## 3. Available MCP Tools

| Tool Name | Parameters | Description |
| :--- | :--- | :--- |
| `get_daily_puzzle` | *(none)* | Fetches today's tactical chess puzzle, FEN, who to move, and solution. |
| `explain_fen_position` | `fen` (string, required), `side` ('white'/'black') | Analyzes a position with Grandmaster evaluation logic. |
| `get_student_leaderboard` | `limit` (number, optional) | Retrieves top students by puzzle score and attendance. |
| `search_courses` | `query` (string, optional) | Searches curriculum courses, lesson modules, and syllabuses. |
| `get_upcoming_tournaments`| *(none)* | Lists upcoming student tournaments and championships. |
| `ask_grandmaster_coach` | `question` (string, required), `fen` (optional) | Asks Chief Coach Maheswaran for strategic or tactical advice. |

---

## 4. Connecting External MCP Clients

### A. Claude Desktop Integration
Add the following to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "chess-academy": {
      "command": "npx",
      "args": [
        "tsx",
        "D:\\Mohan\\viyaga\\fm-maheswaran-payload-chess\\scripts\\mcp-server.ts"
      ]
    }
  }
}
```

### B. HTTP JSON-RPC Integration (Web & External Agents)
Send standard JSON-RPC 2.0 POST requests to:
`http://localhost:3000/api/mcp`

#### Example `tools/list`:
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}'
```

#### Example `tools/call` for `get_daily_puzzle`:
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
      "name": "get_daily_puzzle",
      "arguments": {}
    }
  }'
```

#### Example `tools/call` for `explain_fen_position`:
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "explain_fen_position",
      "arguments": {
        "fen": "r1bqk2r/pppp1ppp/2n5/4p3/2B1n3/2P2N2/PPP2PPP/R1BQK2R w KQkq - 0 6",
        "side": "white"
      }
    }
  }'
```

---

## 5. Student AI Features on the Website

1. **Floating AI Grandmaster Coach**:
   - Available on the bottom-right of every page.
   - Students can ask chess questions, get opening tips, and prepare for tournaments.
2. **Daily Tactical Puzzle Hints (`/puzzles`)**:
   - Students can click **AI Clue** to receive guidance that trains their calculation vision without spoiling the exact move notation.
3. **FEN Studio Analysis (`/fen-converter`)**:
   - Students and coaches can click **AI Grandmaster Breakdown** alongside Stockfish to see strategic imbalances, weak squares, and candidate plans explained in plain English.
