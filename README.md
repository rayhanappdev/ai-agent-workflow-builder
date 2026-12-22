# AgentDesk BD — AI Agent Workflow Builder

Build custom AI agents, give them a goal, and watch them work **step by step**:
plan → tool calls → results → final answer. Every run is saved with its full trace.

**Works fully offline.** No API key, no `npm install`, no database — just Node.js.
The built-in tools are real, deterministic local implementations (a safe
calculator, task planner, extractive summarizer, keyword extractor and an
Asia/Dhaka-aware date helper), and the UI clearly labels this as
**Offline Demo Mode**. Add a Gemini or OpenAI key in `.env` and the same
workflow switches to **Live AI Mode**, where the model polishes the final answer.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **Agent templates** — Study Assistant, Job Application Helper, Content Planner,
  Customer Support and Research Assistant, ready to clone and customise.
- **Custom agent builder** — name, goal, instructions, tone
  (friendly / professional / concise / motivational / formal) and an
  allowed-tools picker, with full CRUD over a REST API.
- **Tool registry with real local tools**
  - `calculator` — safe recursive-descent arithmetic evaluator (no `eval`),
    supports `+ - * / % ^`, parentheses, `pi`/`e`, `sqrt/abs/round/floor/ceil`.
  - `task_planner` — detects study / job / content / support / research goals
    and breaks them into ordered steps with time estimates.
  - `summarizer` — extractive summary using word-frequency sentence scoring.
  - `keyword_extractor` — top keywords, repeated phrases and hashtags.
  - `datetime` — Asia/Dhaka-aware answers: "tomorrow", "in 5 days", "next Friday".
- **Step-by-step agent runs** — the runner plans which allowed tools a goal
  needs (numbers → calculator, dates → datetime, long text → summarizer +
  keywords), executes them for real, and composes the final answer from the
  tool outputs. Each step records input, output, status and duration.
- **Run history** — every execution saved; click any run to replay its trace.
- **Dashboard** — total agents, total runs, success rate, average run time,
  popular-tools bar chart and recent runs.
- **Modern UI** — sidebar dashboard layout, dark/light theme toggle,
  animations, loading skeletons, empty and error states, inline SVG icons.
- **Optional live AI** — set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env`
  (see `.env.example`); failures fall back to the demo answer automatically.
  Keys are never committed and never returned by the API.

## Screenshots

> Run the app and open the Dashboard, Agents, Run Agent and Tools pages —
> the sidebar badge shows whether you are in Offline Demo or Live AI mode.

## Tech stack

| Layer    | Technology                                             |
|----------|--------------------------------------------------------|
| Backend  | Node.js (≥ 18) built-ins only — `node:http`, zero npm dependencies |
| Frontend | Vanilla JavaScript SPA (ES modules), modern CSS, hash routing |
| Storage  | In-memory store with seed data (swap-ready model layer) |
| Tests    | `node:test` + `node:assert` (tools, runner, HTTP API)   |

## Folder structure

```
ai-agent-workflow-builder/
├── backend/
│   ├── server.js                  # entry point (npm start)
│   ├── src/
│   │   ├── app.js                 # HTTP server assembly
│   │   ├── config/env.js          # .env loader + demo/live mode detection
│   │   ├── models/store.js        # in-memory store + seed templates
│   │   ├── middleware/            # cors, jsonBody, staticFiles, errorHandler, logger
│   │   ├── services/
│   │   │   ├── agentService.js    # templates + agent CRUD
│   │   │   ├── runService.js      # planner + step executor + answer composer
│   │   │   ├── statsService.js    # dashboard statistics
│   │   │   ├── aiProvider.js      # optional Gemini/OpenAI, demo fallback
│   │   │   └── tools/             # calculator, taskPlanner, summarizer,
│   │   │                          # keywordExtractor, dateTime, toolRegistry
│   │   ├── controllers/           # agents, tools, runs, stats
│   │   ├── routes/                # tiny router + API route table
│   │   └── utils/                 # httpError, id, text, validate
│   └── tests/                     # tools.test.js, agentRunner.test.js, api.test.js
├── frontend/
│   ├── index.html
│   └── src/
│       ├── app.js                 # shell, sidebar, hash routing, theme
│       ├── pages/                 # dashboard, agents, builder, run, tools, history
│       ├── components/            # ui.js (icons/toast/modal/steps), charts.js
│       ├── services/api.js        # REST client
│       ├── utils/                 # dom.js, format.js
│       └── styles/main.css        # dark + light themes
├── .env.example
├── package.json
└── README.md
```

## How to run

```bash
# 1. Clone
git clone https://github.com/rayhanappdev/ai-agent-workflow-builder.git
cd ai-agent-workflow-builder

# 2. Start (no npm install needed — zero dependencies)
npm start
# -> http://localhost:3000
```

Optional live AI mode:

```bash
cp .env.example .env   # then set GEMINI_API_KEY or OPENAI_API_KEY
npm start
```

Run the tests:

```bash
npm test
```

## API

All responses are JSON: `{ "success": true, "data": ... }` or
`{ "success": false, "error": "..." }`.

| Method | Endpoint                     | Description                                  |
|--------|------------------------------|----------------------------------------------|
| GET    | `/api`                       | API index with all endpoints                 |
| GET    | `/api/health`                | Status, mode (demo/live), provider, timezone |
| GET    | `/api/stats`                 | Dashboard statistics                         |
| GET    | `/api/templates`             | List agent templates                         |
| POST   | `/api/templates/:id/clone`   | Clone a template into your agents            |
| GET    | `/api/agents`                | List your agents                             |
| POST   | `/api/agents`                | Create an agent                              |
| GET    | `/api/agents/:id`            | Get one agent                                |
| PUT    | `/api/agents/:id`            | Update an agent                              |
| DELETE | `/api/agents/:id`            | Delete an agent                              |
| POST   | `/api/agents/:id/runs`       | Run a specific agent                         |
| GET    | `/api/tools`                 | List registered tools                        |
| POST   | `/api/tools/:id/execute`     | Execute one tool directly                    |
| GET    | `/api/runs`                  | Run history (`?agentId=&limit=`)             |
| POST   | `/api/runs`                  | Create a run `{ agentId, goal, input? }`     |
| GET    | `/api/runs/:id`              | One run with full step trace                 |
| DELETE | `/api/runs/:id`              | Delete a run                                 |

Example:

```bash
curl -X POST http://localhost:3000/api/runs \
  -H "Content-Type: application/json" \
  -d '{"agentId":"tpl_job_helper","goal":"Plan my job application, salary 45000 * 12, deadline in 5 days"}'
```

## Demo mode vs live mode

| | Offline Demo Mode (default) | Live AI Mode (optional) |
|---|---|---|
| API key | Not needed | `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` |
| Planning & tools | Local deterministic tools | Same local tools |
| Final answer | Composed from tool outputs | Polished by the model, facts preserved |
| Network | None | One provider call per run, demo fallback on error |

## Notes & limitations

- Data lives in memory and resets when the server restarts — the model layer
  (`backend/src/models/store.js`) is deliberately isolated so a real database
  can replace it without touching services or controllers.
- The planner is heuristic (keyword/pattern based) by design: predictable,
  testable and free. A live model can be layered on via `aiProvider.js`.

## Author

**Md Rabbi Rayhan** — CSE student & Flutter developer from Bangladesh.
GitHub: [@rayhanappdev](https://github.com/rayhanappdev)

## License

[MIT](LICENSE)
