# 兼容矩阵 · 0.1.0

2026-12-27，macOS arm64（Darwin 25.5.0），Orca 1.4.322，Node 22.23.2。表中“模拟”只表示服务层用测试替身执行，不能用作原生兼容承诺。L1 为工作区发现，L2 为真实执行，L3 为可对应到发送方与执行方的原生回执和验收，L4 为断线、迟到、对账和重启防重。L1 通过不代表已登录、可免费调用或特定模型可用。

| 平台与执行端 | L1 | L2 | L3 | L4 | 证据和缺口 |
| --- | --- | --- | --- | --- | --- |
| macOS · Kimi Code `kimi` 0.41.0 | 实测发现 | 未测 | 模拟 | 模拟 | CLI 版本、禁网 ACP v1 初始化成功。未登录验证、未发模型请求。按配置模型启动 |
| macOS · DeepSeek Harness `dsh` 0.1.5-rc.2 | 实测发现 | 未测 | 模拟 | 模拟 | 指定安装位置的官方 CLI，`--profile acp` 初始化成功，ACP agentInfo.version 为 0.0.1。当前 shell PATH 未找到 dsh，Orca 仍发现该 id。Chat 模式的模型参数支持不外推到 TUI |
| macOS · `codex` | 实测发现 | 本开发会话有原生派单证据，插件未测 | 插件未测 | 未测 | 本次外层开发派单可核对 Task、Dispatch、工作区、执行端、进度和宿主的输入接收记录。该单不算产品验收 |
| macOS · `antigravity` | 实测发现 | 实测通过 | 实测通过 | 实测通过 | 已在隔离项目完成真实双轮闭环（首轮派单、交付核验、退回同号补交、`followUpOf` 校验、终态验收与旧轮次 `late_round` 拦截），并修复完结任务在 `task-list` 缺 `dispatch_id` 时回退 `dispatch-show` 的核验链路 |
| macOS · `claude codebuddy opencode gemini reasonix` | 实测发现 | 未测 | 未测 | 未测 | 安装版本、账号、模型和功能未探测 |
| 其余 38 个目录 id | 本次未列出 | 未测 | 未测 | 未测 | 可能未安装、禁用或本机不可见。逐项见下方目录 |
| 新 id、未安装、未登录、能力受限 | 模拟 | 模拟 | 未测 | 未测 | 新 id 可经明确授权进入 worker，后面三种情况拒绝请求 |
| 本地指定 Bot、空闲终端 | 仅模拟 | 仅模拟 | 仅模拟 | 未测 | 未查询私人 Bot 目录、未给现有终端发消息。地址格式与宿主回执字段必须用专用环境验证 |
| Windows、Linux、SSH、WSL、配对主机 | 未测 | 未测 | 未测 | 未测 | 当前绑定只接受本机 hostId=local，不能把本机结果当作其他主机的能力 |

## 目录与路由

[Orca Supported agents](https://orca.dev/docs/agents/supported) 的预置表含 42 行。本机 1.4.322 附带的 Agent 显示名表含 47 个 id，含 2 个变体和 3 个额外 id。目录仅用于展示和解释，执行判断取自绑定工作区的 `agent installed --worktree id:<workspace-id> --environment local --json`。先验证 `worktree show`，再解 `result.agents` 信封，保留未收录的安全 id。不会按本机已安装清单排除未来引擎。

| 来源 | 记录 |
| --- | --- |
| 文档表且本机发现 | `claude codebuddy codex opencode gemini antigravity kimi reasonix dsh` |
| 文档表其余 | `claude-agent-teams muse grok copilot pi omp prime-agent ante aider goose amp kilo kiro crush aug autohand cline codebuff freebuff command-code zcode continue cursor devin droid mistral-vibe minimax-code qoder qwen-code rovo hermes openclaw trae` |
| 本机 CLI 变体或扩展 | `opencode2 qoder-cn openclaude mimo-code jcode` |

`role` 说明工作职责，`agent` 是执行端，模型来自宿主有效配置，观察到时写入 proof.model。v0.1 不传 `--effort` 或 `--model`，也不接受隐式改写。`agent models` 的实时查询可能开启临时会话，本次未调用。`agent installed` 默认只给 id、name、default，故登录状态为 unknown。受阻状态、明确登录失败和不具备选定通道时拒绝，授予路由也不能绕开动态检查。

- **worker** 是推荐路径。`worker-start` 在指定工作区按宿主偏好选择 Chat 或终端。补交通过 `send --to dispatch:<id>` 继续上轮负责人，核对 followUpOf。结构化会话与终端都使用同一套受管派单和回执。
- **terminal** 仅复用绑定且实测为空闲的同项目终端，`--terminal` 和 `--agent` 互斥。禁止模拟键盘或向终端透传 shell。没有可靠身份就拒绝。
- **bot** 是实验性路由，必须单独指定并授权 `bot:<id>`。派发使用原生 handoff，接收和交付需在同一 Run 内找到原发件和两条对应原消息的 reply。配置中的 agent 仅为用户声明的期望，不能借此证明 Bot 的实际模型。若宿主使用其他地址、线程或收件格式则保留待核，不能自行认定成功。默认不启用。
- 外部 CLI、ACP 和 API 仅定义 `ExternalAdapter` 接口，未注册公网或第三方执行器。无自动降级与轮询。

## 证据复验

`node dist/server.cjs probe '<Orca绝对路径>' '<当前项目真实绝对路径>'` 仅做本机发现。两次版本检查分别针对本机 CLI 可执行文件，Orca 返回中没有其自定义启动路径，不能据此断言 Orca 必然调用了同一份文件。

源码目录中的可选脚本 `node scripts/probe-acp.mjs kimi '<kimi绝对路径>'` 和 `node scripts/probe-acp.mjs dsh '<官方dsh绝对路径>'` 只在支持 sandbox-exec 的 macOS 上运行。使用临时 HOME、禁网、空客户端能力，仅发送 [ACP initialize](https://agentclientprotocol.com/protocol/v1/initialization)。没有 session/new 或 prompt，不能记作 L2。`npm test` 使用真实 SDK、stdio 子进程和 SQLite，以及虚构的 Orca 协议记录。要提升原生验收等级见[原生验收单](NATIVE-TEST.md)。
