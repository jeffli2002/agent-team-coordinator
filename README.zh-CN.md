# Agent Team Coordinator · AI 团队总助理

[English](README.md) · [Orca 插件市场](https://orca.dev/plugins/jeffli2002/agent-team-coordinator)

**v0.2.0 升级为「应用层 4 步 AI 团队搭建器 + 可选严格交付验收」**：直接调用 Orca 原生 Agent 扫描与官方建 Bot 审批卡片，5 分钟把你在本机跑通的多 Agent 零重叠分工经验落地成一套标准团队工作区（`AGENTS.md`、`MEMORY.md`、`tasks/index.md`、`handoffs/`、`outputs/` 与各角色 `SOUL.md` 草案），同时完整保留 v0.1 的 14 个严格验收 MCP 工具。

- 侧栏面板采用 `sandboxed-ui`，零额外宿主权限。
- 本机 MCP 服务独立安装至 `~/.agent-team-coordinator/v0.2.0/`（不覆盖已有 `v0.1.0` 绑定与历史台账）。
- MIT 协议开源，无个人隐私数据、无远程云服务、绝不直接改写 `~/.orca/bots/` 内部数据库。

## 插件提供什么

1. **侧栏 4 步团队搭建向导（Team setup）**：选择团队预设与英文/简体中文模板，离线实时预览核心角色分工、目录骨架与每一步的 MCP 参数，并附带任务查询（`Task query`）和两轮交付示例（`Example`）。
2. **3 套内置零重叠团队预设（支持自由增删改）**：
   - **个人全能 AI 团队**（`personal-ai-team`，5 角色）：总助理、工程开发、内容主笔、深度调研、视觉设计；配 `10-工作与项目/`、`20-调研与知识/`、`30-内容创作/`、`40-日常与运营/`。
   - **独立开发小团队**（`solo-dev-team`，4 角色）：总助理、架构与调研、核心开发、测试与审查；配 `10-需求与架构/`、`20-工程开发/`、`30-测试与发布/`。
   - **内容创作工作室**（`content-studio`，4 角色）：总助理、选题与调研、内容主笔、封面与配图；配 `10-选题调研/`、`20-文章与脚本/`、`30-视觉素材/`、`40-复盘与规范/`。
3. **17 个本机 MCP 工具**（3 个即开即用的应用层团队搭建工具 + 14 个可选的严格交付验收工具）。

### 17 个本机 MCP 工具

侧栏 **What it adds (17)** 默认展开列出全部 17 个工具名称和用途，无需先连接服务；点 **Hide tool list** 可收起。[查看总览封面](screenshots/overview.jpg) · [查看团队搭建流程图](screenshots/team-flow.jpg) · [查看 4 步向导截图](screenshots/setup.png) · [查看 17 工具截图](screenshots/tools.png) 前 3 个团队搭建工具**无需绑定台账即可直接使用**；后 14 个严格验收工具需在绑定的总助理会话中使用（真正派单由总助理调用原生 `dispatch`）。

| 序号 | 工具 | 分组 | 用途 |
| ---: | --- | --- | --- |
| 1 | `recommend_team` | 搭建你的 AI 团队 | 调用 Orca 扫描本机已安装 Agent，按预设推荐零重叠角色分工。 |
| 2 | `scaffold_team_workspace` | 搭建你的 AI 团队 | 默认 Dry-run 预览（`apply: false`），确认后生成 `AGENTS.md`、`MEMORY.md`、`tasks/index.md`、`handoffs/`、`outputs/`、编号业务目录与各角色 `SOUL.md` 草案；绝不覆盖已有文件。 |
| 3 | `propose_team_bots` | 搭建你的 AI 团队 | 生成 CLI 计划（`mode: "plan"`）或在原生会话中调用 `orca bot create --offer` 弹出官方建 Bot 审批卡片（`mode: "offer"`）。 |
| 4 | `check_environment` | 核验会话与计划 | 检查本机 Node.js 版本，核对当前会话是否为绑定的总助理。 |
| 5 | `discover_agents` | 核验会话与计划 | 列出 Orca 在绑定工作区发现的 Agent，或离线查看内置目录。 |
| 6 | `create_task` | 核验会话与计划 | 设定任务编号、目标、验收标准和 `outputs/` 下的交付文件。 |
| 7 | `plan_task` | 核验会话与计划 | 为本轮选择责任角色、执行 Agent 和派单通道。 |
| 8 | `request_dispatch` | 确认派单与回执 | 锁定本轮计划，返回供审批核对的指纹。此时任务尚未发出。 |
| 9 | `reconcile` | 确认派单与回执 | 发送超时后查原生记录，确认原请求是否已经发出，不重复派单。 |
| 10 | `register_receipt` | 确认派单与回执 | 根据 Orca 的原生记录确认执行端已接收任务。 |
| 11 | `register_delivery` | 核验交付与验收 | 核对执行结果和交付路径，记录文件的 SHA-256 摘要。 |
| 12 | `return_task` | 核验交付与验收 | 写明退回原因，在同一任务编号下开启下一轮补交。 |
| 13 | `accept_task` | 核验交付与验收 | 核对文件与评审时的摘要一致后，保存总助理的验收意见。 |
| 14 | `task_status` | 追踪进度与交接 | 查询当前轮次、任务状态及已记录的依据。 |
| 15 | `task_summary` | 追踪进度与交接 | 查看待办步骤、验收结果，以及当前文件是否仍与验收版本一致。 |
| 16 | `task_history` | 追踪进度与交接 | 按先后顺序查看各轮事件，每页最多 100 条。 |
| 17 | `prepare_handoff` | 追踪进度与交接 | 校验工具名和参数，交给总助理复核，保留为未执行请求。 |

## 快速开始（4 步搭建你的 AI 团队）

需要 **Orca 1.4.322+** 与 **Node.js 22.16+**。

1. **安装本机 MCP 服务**：在插件目录运行离线自检与安装（安装至 `~/.agent-team-coordinator/v0.2.0/`），并在 Orca **Settings → MCP servers → From plugins** 为目标工作区启用 `agent-team-coordinator`：
   ```sh
   node scripts/smoke.mjs
   node scripts/install.mjs
   ```
2. **扫描本机 Agent 并生成分工建议**：在 Orca 对话中调用 `recommend_team`（参数 `{"preset":"personal-ai-team","language":"zh-CN"}`），自动匹配你电脑上已装好的 Agent。
3. **预览并初始化共享工作区与交接目录**：先调用 `scaffold_team_workspace`（`apply: false`）核对文件树，再以 `apply: true` 创建共享目录（已有文件自动跳过，绝不覆盖）。
4. **通过 Orca 官方审批卡片创建核心 Bots**：在 Orca 中添加/打开该共享目录后，调用 `propose_team_bots`（`mode: "plan"` 查看命令，或原生会话中 `mode: "offer"` 逐个弹出 Orca 原生建 Bot 审批卡片，点确认后才创建）。

如需进一步开启**严格单文件 SHA-256 验收与防重派台账**，按 [原生验收单](docs/NATIVE-TEST.md) 绑定一个专用总助理会话即可（服务路径使用 `$HOME/.agent-team-coordinator/v0.2.0/server.cjs`）。

## 源码复现与自检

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

参阅 [兼容矩阵](docs/COMPATIBILITY.md) 与 [原生验收单](docs/NATIVE-TEST.md)。
