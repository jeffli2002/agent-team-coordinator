# Agent Team Coordinator

[Orca plugin directory](https://orca.dev/plugins/jeffli2002/agent-team-coordinator) · [简体中文](README.zh-CN.md) · [Quick start](#quick-start)

Assign work to AI agents from one Orca session. Review the actual file, ask the same agent for a revision, and check that the file you use still matches the one you accepted.

![Product overview showing the sidebar, 14 MCP tools and task history.](screenshots/overview.jpg)

## What it adds

| In Orca | What you can do |
| --- | --- |
| **Coordinator setup & task queries** | Follow setup steps, prepare a status, summary, or history request, and walk through a two-round example in the sidebar. |
| **Local MCP server** | Use [14 local MCP tools](#14-local-mcp-tools) to find agents, prepare assignments, verify receipts and review files. |
| **Task history** | Keep revisions under one task ID. Compare the current file with the accepted copy by its SHA-256 digest. If a send times out, check the original request before doing anything else. |

### 14 local MCP tools

Open **Setup** in the sidebar to see all 14 MCP tools expanded directly under **What it adds**, even before connecting the service. Select **Hide tool list** if you want a compact view of the setup steps below.

Only the bound coordinator can send approved work using Orca’s native `dispatch` command. The 14 tools below help you prepare and verify that work.

| # | MCP tool | What it does |
| ---: | --- | --- |
| 1 | `check_environment` | Check the local Node.js version and verify the coordinator’s session identity. |
| 2 | `discover_agents` | List agents Orca detects in this workspace, or browse the built-in catalog offline. |
| 3 | `create_task` | Set the task ID, objective, acceptance criteria and output file under `outputs/`. |
| 4 | `plan_task` | Choose the responsible role, agent and delivery channel for this round. |
| 5 | `request_dispatch` | Lock the plan for approval and return its fingerprint. The task stays unsent. |
| 6 | `reconcile` | After a timeout, check whether Orca sent the original request without sending it again. |
| 7 | `register_receipt` | Confirm from Orca’s records that the assigned agent received the task. |
| 8 | `register_delivery` | Check the agent’s completion record and file path, then record the file’s SHA-256 digest. |
| 9 | `return_task` | Record what needs fixing and start another round under the same task ID. |
| 10 | `accept_task` | Save the coordinator’s review only if the file still matches the reviewed digest. |
| 11 | `task_status` | Look up the current round, stage and evidence recorded for the task. |
| 12 | `task_summary` | See what is pending, whether the task was accepted and whether the file still matches. |
| 13 | `task_history` | Read the timeline across rounds, up to 100 events per page. |
| 14 | `prepare_handoff` | Validate a tool request for the coordinator to review later. The request stays unexecuted. |

### Follow one task through review

| 1 · Assign and confirm receipt | 2 · Return and verify |
| --- | --- |
| ![The coordinator selects the developer for DEMO-01.](screenshots/assign.jpg) | ![The developer revises the same task for a second review.](screenshots/revise.jpg) |

The three illustrations above explain the workflow. The screenshots below show the actual Orca panel. In **Example**, a developer revises a release note after the coordinator spots missing setup instructions.

![The Example tab shows a release note returned for missing instructions and accepted after revision.](screenshots/review.png)

*The example uses fictional data. Opening the example never contacts an agent.*

## Quick start

Use **Orca 1.4.322+** and **Node.js 22.16+**. Orca must be able to run `node`. The native two-round workflow was tested on macOS arm64 with Antigravity in v0.1.0. Discovery and offline ACP handshakes were tested for Kimi Code and DeepSeek Harness. Their live task execution remains unverified.

### 1. Install the panel and local service

1. Open the [community listing](https://orca.dev/plugins/jeffli2002/agent-team-coordinator) and choose **Open in Orca**. Check the publisher `jeffli2002`, source and permissions before installing. If Orca cannot find the listing, go to **Settings → Plugins → Refresh catalogs**, wait for the refresh, then reopen the link or search for **Agent Team Coordinator**. [Orca tracks this behavior here](https://github.com/stablyai/orca/issues/86519).
2. Download and extract the [matching source archive](https://github.com/jeffli2002/agent-team-coordinator/archive/refs/tags/v0.1.3.zip) or use your approved package. From its root, review the bundled installer and run the following commands. The first checks both launch paths using a temporary home directory. The second installs the local service for your account.

```sh
node scripts/smoke.mjs
node scripts/install.mjs
```

3. In **Settings → MCP servers → From plugins**, locate `agent-team-coordinator`. Enable it only for the intended workspace. If your setup cannot limit access appropriately, leave it off. Avoid registering a second copy of the same server.

The sidebar runs in Orca's sandbox without extra host capabilities. The MCP service runs as a separate Node.js process with your operating system user's permissions. **Plugin v0.1.3 reuses service v0.1.0.** If you already have that service and a working binding, keep them. The installer checks the bundle and refuses to overwrite different files.

![The Setup tab expands all 14 MCP tools under What it adds by default, grouped by planning, handoff, review and tracking.](screenshots/tools.png)

![The Setup tab with the tool list collapsed focuses on the three connection steps.](screenshots/setup.png)

### 2. Connect one coordinator

Use a dedicated Orca run in a registered local project. In the native session you chose to coordinate, check the current run. On macOS, use the paths below as a template.

```sh
ATC="$HOME/.agent-team-coordinator/v0.1.0/server.cjs"
orca orchestration run-current --full --environment local --json
node "$ATC" probe '<absolute Orca CLI path>' '<absolute project path>'
```

Use an existing dedicated run or create one for the project with the owner's approval. Choose an agent returned by the probe and verify its account and quota. Copy the coordinator's Orca session UUID without the address prefix. Replace all placeholders with your own values. Only grant approved routes. The example grants one Antigravity worker.

```sh
node "$ATC" bind '{"cli":"<absolute Orca CLI path>","project":"<absolute project path>","owner":"<coordinator UUID>","run":"<run ID>","grants":[{"agent":"antigravity","channel":"worker"}]}'
node "$ATC" call check_environment '{}'
node "$ATC" call discover_agents '{}'
```

Reconnect the service if it started before binding. Check for `identity=verified` in the chosen session. If an MCP client lacks native context, use `prepare_handoff` to generate an unexecuted request. The coordinator reviews the tool and arguments and runs the native `call` command. Never share credentials or override identity variables.

### 3. Review a handoff

Start with a small file in a test project. Ask the coordinator to prepare a plan and stop before sending.

> Prepare a task named DEMO-01 for a developer. Draft a short release note in outputs/release.md describing what changed and how to install the update. Show me the agent, acceptance criteria, and destination before you send it.

Use the [tool list](#14-local-mcp-tools) to follow each step. The sidebar prepares requests without reading your task history or starting work.

If sending returns `unknown`, use `reconcile` for that round and pause until the result is clear. Retrying a send could duplicate the assignment. When a file arrives, read it against the criteria before accepting. A summary with both `accepted` and `currentVerified` set to `true` means the current file matches the reviewed version.

![The Task query tab shows the task ID field, query selector, and guidance for interpreting replies.](screenshots/query.png)

## Local data and removal

- The coordinator accepts one regular file in the project's `outputs/` folder. Use a simple filename ending in `.md`, `.txt`, `.json` or `.csv`, from 1 byte to 8 MiB.
- The service stores the binding and SQLite history in `~/.agent-team-coordinator/v0.1.0/`. History includes task text, identifiers, review notes and file digests. The database is unencrypted. Keep secrets out of task descriptions. Each execution agent has its own permissions and usage costs.
- Before removal, resolve outstanding tasks, disconnect the MCP server and disable or uninstall the plugin. Removing the panel leaves the separately installed service, local ledger, and project files in place. Close relevant processes before archiving the service directory. Never reuse another session's binding.

## For contributors

Run these from a clean source checkout. Use the packaged directory for plugin checks so dependency links stay outside the release. The offline tests simulate Orca receipts. They do not send live work.

```sh
orca plugin types . --json
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run packlocal
cd release/agent-team-coordinator-0.1.3
shasum -a 256 -c ../SHA256SUMS
orca plugin validate . --json
orca plugin test . --json
orca plugin check . --json
node scripts/smoke.mjs
```

Additional documentation in Chinese includes the [compatibility matrix](docs/COMPATIBILITY.md) and the [native test procedure](docs/NATIVE-TEST.md).
