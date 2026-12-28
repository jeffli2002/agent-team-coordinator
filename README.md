# Agent Team Coordinator

**English** | **[简体中文文档 (README.zh-CN.md)](README.zh-CN.md)** · [Orca plugin directory](https://orca.dev/plugins/jeffli2002/agent-team-coordinator) · [Quick start](#quick-start)

Build a non-overlapping AI team on top of Orca’s native agents and bots in 4 steps—scan installed agents on your computer, scaffold a shared operating workspace (`AGENTS.md`, `MEMORY.md`, `handoffs/`, and per-role `SOUL.md` drafts), launch native Orca bot-creation cards, and optionally track strict file deliverables under one task ID.

> **中文用户**：完整简体中文说明、功能示意图、17 个 MCP 工具清单与 4 步快速开始指南请查看 **[简体中文说明（README.zh-CN.md）](README.zh-CN.md)**。

![Product overview showing the 4-step team wizard, shared workspace, and 17 MCP tools.](screenshots/overview.jpg)

![Team setup flow from scanning local agents to scaffolding shared workspace folders and launching native Orca bots.](screenshots/team-flow.jpg)

## What it adds

| In Orca | What you can do |
| --- | --- |
| **AI team setup & task queries (Sidebar)** | Pick a team preset (`Personal AI Team`, `Solo Dev Team`, or `Content Studio`), switch English/Chinese templates, preview your shared workspace & role boundaries, and prepare verification queries offline. |
| **Local MCP server (17 tools)** | Start immediately with **3 team-starter tools** (agent scan, shared workspace & handoff scaffolding, native Orca Create-bot cards), plus **14 strict delivery verification tools** for SHA-256 acceptance and timeout reconciliation. |
| **Shared workspace & task ledger** | Standardize cross-bot collaboration with shared `AGENTS.md`, `MEMORY.md`, `tasks/index.md`, `handoffs/`, and `roles/*/SOUL.md`—never overwriting existing files. |

### 3 Built-in Team Presets (Customizable, EN / 简体中文)

1. **Personal AI Team** (`personal-ai-team`, 5 roles): Coordinator, Developer, Writer, Researcher, Designer — plus numbered folders `10-projects/`, `20-research/`, `30-content/`, `40-operations/`.
2. **Solo Dev Team** (`solo-dev-team`, 4 roles): Coordinator, Architect & Researcher, Developer, QA & Reviewer — plus `10-specs/`, `20-engineering/`, `30-qa-releases/`.
3. **Content Studio** (`content-studio`, 4 roles): Coordinator, Topic Researcher, Lead Writer, Visual Designer — plus `10-topics/`, `20-drafts/`, `30-assets/`, `40-reviews/`.

Every preset supports adding, removing, or renaming roles and folders before anything is written to disk.

### 17 local MCP tools

Open **What it adds (17)** in the sidebar to see all 17 MCP tools expanded across five groups, even before connecting the service. Select **Hide tool list** if you want a compact view.

![The Team setup tab showing the 4-step AI team starter wizard, presets, roles, and shared workspace folders.](screenshots/setup.png)

![The What it adds tab showing all 17 local MCP tools expanded in five groups.](screenshots/tools.png)

The first **3 team-setup tools** work right away without binding a task ledger. The remaining **14 strict verification tools** keep multi-round handoffs and SHA-256 deliverable checks tied to one bound Orca coordinator session (only the bound coordinator runs Orca’s native `dispatch` command).

| # | MCP tool | Group | What it does |
| ---: | --- | --- | --- |
| 1 | `recommend_team` | Set up your AI team | Scan installed Orca agents on this machine and match them to non-overlapping roles. |
| 2 | `scaffold_team_workspace` | Set up your AI team | Dry-run preview (`apply: false`) or create shared `AGENTS.md`, `MEMORY.md`, `tasks/index.md`, `handoffs/`, `outputs/`, domain folders, and `roles/*/SOUL.md` without overwriting existing files. |
| 3 | `propose_team_bots` | Set up your AI team | Build CLI plans (`mode: "plan"`) or launch Orca’s native `orca bot create --offer` approval cards (`mode: "offer"`) for your core roles. |
| 4 | `check_environment` | Verify session & plan | Check the local Node.js version and verify the coordinator’s session identity. |
| 5 | `discover_agents` | Verify session & plan | List agents Orca detects in the bound workspace, or browse the built-in catalog offline. |
| 6 | `create_task` | Verify session & plan | Set the task ID, objective, acceptance criteria and output file under `outputs/`. |
| 7 | `plan_task` | Verify session & plan | Choose the responsible role, agent and delivery channel for this round. |
| 8 | `request_dispatch` | Confirm handoff | Lock the plan for approval and return its fingerprint. The task stays unsent. |
| 9 | `reconcile` | Confirm handoff | After a timeout, check whether Orca sent the original request without sending it again. |
| 10 | `register_receipt` | Confirm handoff | Confirm from Orca’s records that the assigned agent received the task. |
| 11 | `register_delivery` | Review delivery | Check the agent’s completion record and file path, then record the file’s SHA-256 digest. |
| 12 | `return_task` | Review delivery | Record what needs fixing and start another round under the same task ID. |
| 13 | `accept_task` | Review delivery | Save the coordinator’s review only if the file still matches the reviewed digest. |
| 14 | `task_status` | Track & share | Look up the current round, stage and evidence recorded for the task. |
| 15 | `task_summary` | Track & share | See what is pending, whether the task was accepted and whether the file still matches. |
| 16 | `task_history` | Track & share | Read the timeline across rounds, up to 100 events per page. |
| 17 | `prepare_handoff` | Track & share | Validate a tool request for the coordinator to review later. The request stays unexecuted. |

### Follow one task through review

| 1 · Assign and confirm receipt | 2 · Return and verify |
| --- | --- |
| ![The coordinator selects the developer for DEMO-01.](screenshots/assign.jpg) | ![The developer revises the same task for a second review.](screenshots/revise.jpg) |

![The Example tab shows a release note returned for missing instructions and accepted after revision.](screenshots/review.png)

*The example uses fictional data. Opening the example never contacts an agent.*

## Quick start

Use **Orca 1.4.322+** and **Node.js 22.16+**. Orca must be able to run `node`.

### 1. Install the panel and local service

1. Open the [community listing](https://orca.dev/plugins/jeffli2002/agent-team-coordinator) and choose **Open in Orca**. Check the publisher `jeffli2002`, source and permissions before installing. If Orca cannot find the listing, go to **Settings → Plugins → Refresh catalogs**, wait for the refresh, then reopen the link or search for **Agent Team Coordinator**.
2. Download and extract the [matching source archive](https://github.com/jeffli2002/agent-team-coordinator/archive/refs/tags/v0.2.1.zip) or use your approved package. From its root, run:

```sh
node scripts/smoke.mjs
node scripts/install.mjs
```

3. In **Settings → MCP servers → From plugins**, locate `agent-team-coordinator` and enable it for your intended workspace. Avoid registering a second copy of the same server.

The sidebar runs in Orca’s sandbox without extra host capabilities. The MCP service installs into `~/.agent-team-coordinator/v0.2.0/` (keeping any existing `v0.1.0` binding untouched) and runs as a local Node.js process under your OS account.

### 2. Set up your AI team (4 steps, no binding required)

1. **Scan & recommend**: Ask your Orca chat to call `recommend_team` with `{ "preset": "personal-ai-team", "language": "en" }` (or `"zh-CN"`). It invokes Orca’s `orca agent installed` and pairs each role with agents already on your machine.
2. **Preview & create shared workspace**: Call `scaffold_team_workspace` with `{ "workspacePath": "/abs/path/to/my-ai-team", "preset": "personal-ai-team", "language": "en", "apply": false }`. Inspect the file tree, then re-run with `"apply": true`. Existing files are never overwritten.
3. **Propose core bots natively**: Add/open the shared workspace folder in Orca, then call `propose_team_bots` with `"mode": "plan"` to inspect commands or `"mode": "offer"` inside a native Orca chat to display Orca’s official **Create bot** approval cards (`orca bot create --offer`). Nothing is created until you approve each card.
4. **Optional — bind strict delivery verification**: If you also want SHA-256 deliverable checks, same-task-ID revision rounds, and timeout reconciliation, bind one dedicated coordinator session:

```sh
ATC="$HOME/.agent-team-coordinator/v0.2.0/server.cjs"
orca orchestration run-current --full --environment local --json
node "$ATC" probe '<absolute Orca CLI path>' '<absolute project path>'
node "$ATC" bind '{"cli":"<absolute Orca CLI path>","project":"<absolute project path>","owner":"<coordinator UUID>","run":"<run ID>","grants":[{"agent":"antigravity","channel":"worker"}]}'
node "$ATC" call check_environment '{}'
node "$ATC" call discover_agents '{}'
```

## Local data and removal

- `scaffold_team_workspace` only writes inside the user-specified workspace directory (refusing `/`, `$HOME`, system paths, `~/.orca`, `~/.ssh`, `~/.agent-team-coordinator`, and symlink escapes) and never overwrites existing files.
- `propose_team_bots` never edits `~/.orca/bots/` directly; it delegates solely to Orca’s native `orca bot create --offer` approval cards.
- Optional strict-verification state (`binding.json` and `ledger.sqlite`) stays locally in `~/.agent-team-coordinator/v0.2.0/`. Keep secrets out of shared Markdown files and task descriptions.

## For contributors

```sh
orca plugin types . --json
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run packlocal
cd release/agent-team-coordinator-0.2.1
shasum -a 256 -c ../SHA256SUMS
orca plugin validate . --json
orca plugin test . --json
orca plugin check . --json
node scripts/smoke.mjs
```

Additional Chinese documentation: [compatibility matrix](docs/COMPATIBILITY.md) · [native test procedure](docs/NATIVE-TEST.md).
