# Agent Team Coordinator · AI 团队总助理

[English](README.md) | **简体中文** · [Orca 插件市场](https://orca.dev/plugins/jeffli2002/agent-team-coordinator) · [快速开始](#快速开始)

基于 Orca 原生 Agent 与 Bot 能力，**4 步搭好一套职责零重叠的本地 AI 团队**：自动扫描本机已安装的 Agent，一键预览并生成标准共享工作区（`AGENTS.md`、`MEMORY.md`、`tasks/index.md`、`handoffs/`、`outputs/` 与各角色 `SOUL.md` 草案），调用 Orca 官方建 Bot 审批卡片创建核心角色，并可按需开启单任务编号下的严格文件交付与 SHA-256 防篡改验收。

![产品总览：展示 4 步团队搭建向导、共享工作区骨架与 17 个本机 MCP 工具](screenshots/overview.jpg)

![团队搭建流程图：从扫描本机已安装 Agents，到生成共享工作区与交接目录，再到通过 Orca 官方审批卡片创建核心 Bots](screenshots/team-flow.jpg)

## 插件带来什么

| 在 Orca 中的入口 | 你能做什么 |
| --- | --- |
| **侧栏面板：AI 团队搭建与任务查询** | 选择团队预设（个人全能 AI 团队 / 独立开发小团队 / 内容创作工作室），切换中/英文模板，离线实时预览角色边界、目录骨架与 4 步 MCP 调用参数；同时保留任务查询生成器与两轮验收演练示例。面板运行在 `sandboxed-ui` 沙盒中，零额外宿主权限。 |
| **本机 MCP 服务（共 17 个工具）** | 装好即用的 **3 个应用层团队搭建工具**（扫描本机 Agent 并推荐分工、Dry-run 预览并初始化共享工作区、调用 Orca 官方建 Bot 审批卡片），外加 **14 个可选严格交付验收工具**（计划冻结、超时对账防重派、原生回执核验、同号多轮返工、SHA-256 验收防篡改）。 |
| **标准共享工作区与本地台账** | 将多 Bot 协作固化为清晰的 Markdown 文件柜（`AGENTS.md`、`MEMORY.md`、`tasks/index.md`、`handoffs/`、`outputs/` 与 `roles/*/SOUL.md`），遵循「先预览、只增不覆写」原则，绝不覆盖你的已有文件。 |

### 3 套内置零重叠团队预设（中 / 英双语，可自由增删改）

1. **个人全能 AI 团队**（`personal-ai-team`，5 角色）：总助理、工程开发、内容主笔、深度调研、视觉设计；默认配编号业务目录 `10-工作与项目/`、`20-调研与知识/`、`30-内容创作/`、`40-日常与运营/`（英文模式为 `10-projects/`、`20-research/`、`30-content/`、`40-operations/`）。
2. **独立开发小团队**（`solo-dev-team`，4 角色）：总助理、架构与调研、核心开发、测试与审查；默认配 `10-需求与架构/`、`20-工程开发/`、`30-测试与发布/`（英文模式为 `10-specs/`、`20-engineering/`、`30-qa-releases/`）。
3. **内容创作工作室**（`content-studio`，4 角色）：总助理、选题与调研、内容主笔、封面与配图；默认配 `10-选题调研/`、`20-文章与脚本/`、`30-视觉素材/`、`40-复盘与规范/`（英文模式为 `10-topics/`、`20-drafts/`、`30-assets/`、`40-reviews/`）。

写入磁盘前，每套预设均支持增删角色、重命名职责范围以及自定义业务目录。

### 17 个本机 MCP 工具

在 Orca 侧栏打开 **What it adds (17)** 标签页，无需先连接服务即可展开查看全部 5 组共 17 个工具名称与用途；点击 **Hide tool list** 可收起为紧凑视图。

![Team setup 标签页实景：展示 4 步 AI 团队搭建向导、预设切换、角色徽章、共享目录骨架与可直接复制的调用参数](screenshots/setup.png)

![What it adds 标签页实景：暗色模式下完整展开 5 组共 17 个本机 MCP 工具](screenshots/tools.png)

前 **3 个团队搭建工具**无需绑定台账即可直接使用；后 **14 个严格交付验收工具**需绑定到一个专用 Orca 总助理会话，保证多轮返工与 SHA-256 核验可追踪（真正派单由总助理调用 Orca 原生 `dispatch` 命令完成）。

| 序号 | MCP 工具 | 所属分组 | 用途说明 |
| ---: | --- | --- | --- |
| 1 | `recommend_team` | 搭建你的 AI 团队 | 调用 Orca 原生 `orca agent installed` 扫描本机已安装的 Agent，按所选预设推荐零重叠角色分工。 |
| 2 | `scaffold_team_workspace` | 搭建你的 AI 团队 | 默认 Dry-run 预览（`apply: false`），确认后生成 `AGENTS.md`、`MEMORY.md`、`tasks/index.md`、`handoffs/`、`outputs/`、编号业务目录与各角色 `SOUL.md` 草案；已有文件自动跳过，绝不覆盖。 |
| 3 | `propose_team_bots` | 搭建你的 AI 团队 | 生成 CLI 建 Bot 清单（`mode: "plan"`），或在原生 Orca 会话中逐个调用 `orca bot create --offer` 弹出官方 **Create bot** 审批卡片（`mode: "offer"`）。 |
| 4 | `check_environment` | 核验会话与计划 | 检查本机 Node.js 版本，并核对当前会话是否为绑定的总助理会话。 |
| 5 | `discover_agents` | 核验会话与计划 | 列出 Orca 在绑定工作区发现的 Agent，或离线浏览内置目录。 |
| 6 | `create_task` | 核验会话与计划 | 设定任务编号、目标、验收标准，以及位于 `outputs/` 下的交付文件路径。 |
| 7 | `plan_task` | 核验会话与计划 | 为当前轮次选择责任角色、执行 Agent 和派单通道。 |
| 8 | `request_dispatch` | 确认派单与回执 | 冻结本轮计划并返回审批核对指纹；此时任务尚未发出。 |
| 9 | `reconcile` | 确认派单与回执 | 发送超时后查询 Orca 原生记录，确认原请求是否已经发出，避免重复派单浪费额度。 |
| 10 | `register_receipt` | 确认派单与回执 | 根据 Orca 原生记录核验执行端确实收到了任务。 |
| 11 | `register_delivery` | 核验交付与验收 | 核对执行完成记录与交付文件路径，并记录交付文件的 SHA-256 数字摘要。 |
| 12 | `return_task` | 核验交付与验收 | 记录退回修改原因，在**同一个任务编号**下开启下一轮补交，并自动拦截旧轮次迟到回执。 |
| 13 | `accept_task` | 核验交付与验收 | 再次核对文件 SHA-256 与评审摘要完全一致后，保存总助理的验收结论。 |
| 14 | `task_status` | 追踪进度与交接 | 查询任务当前轮次、所处阶段及已登记的原生证据。 |
| 15 | `task_summary` | 追踪进度与交接 | 一览待办事项、验收结果，以及磁盘上当前文件是否仍与验收版本一致。 |
| 16 | `task_history` | 追踪进度与交接 | 按时间先后查看跨轮次事件时间线，每页最多 100 条。 |
| 17 | `prepare_handoff` | 追踪进度与交接 | 校验工具名称与参数，生成待总助理复核的交接请求（保持未执行状态）。 |

### 单任务两轮评审与验收演示

| 1 · 派单并确认回执 | 2 · 同号退回返工与二轮验收 |
| --- | --- |
| ![总助理将示例任务 DEMO-01 分派给开发角色并核对接收回执](screenshots/assign.jpg) | ![第 1 轮退回补交后，在同一任务编号下进入第 2 轮并按 SHA-256 验收通过](screenshots/revise.jpg) |

![Example 标签页实景：展示一份发布说明因缺少步骤被退回，经第 2 轮修订后通过文件摘要核验并验收](screenshots/review.png)

*以上示例均使用虚构数据，打开 Example 页面不会联系任何 Agent。*

## 快速开始

环境要求：**Orca 1.4.322+** 与 **Node.js 22.16+**，且 Orca 运行环境可以调用 `node`。

### 1. 安装侧栏面板与本机 MCP 服务

1. 打开 [Orca 社区插件市场页面](https://orca.dev/plugins/jeffli2002/agent-team-coordinator)，点击 **Open in Orca**。安装前请核对发布者 `jeffli2002`、源码仓库及权限说明。如果 Orca 暂时未检索到新版本，请前往 **Settings → Plugins → Refresh catalogs** 等待刷新完成后重新打开链接或搜索 **Agent Team Coordinator**。
2. 下载并解压[对应版本源码包（v0.2.1.zip）](https://github.com/jeffli2002/agent-team-coordinator/archive/refs/tags/v0.2.1.zip)（或使用已校验的本地发布包），在根目录运行离线自检与安装脚本：

```sh
node scripts/smoke.mjs
node scripts/install.mjs
```

3. 在 Orca 中打开 **Settings → MCP servers → From plugins**，找到 `agent-team-coordinator` 并为目标工作区启用（请勿重复手动注册第二份同名服务）。

> 侧栏运行在 Orca 沙盒内，不申请额外宿主权限；本机 MCP 服务独立安装至 `~/.agent-team-coordinator/v0.2.0/`（保留已有的 `v0.1.0` 绑定与台账不受影响），以你当前系统用户权限在本地运行。

### 2. 4 步搭建你的 AI 团队（无需先绑定台账）

1. **扫描本机 Agent 并推荐分工**：在 Orca 对话中调用 `recommend_team`，例如：
   ```json
   { "preset": "personal-ai-team", "language": "zh-CN" }
   ```
   工具会调用 `orca agent installed` 扫描你电脑上已安装的全部 Agent，并自动为每个角色推荐合适模型。
2. **预览并初始化共享工作区与交接目录**：先以 `apply: false` 执行 Dry-run 预览目录树：
   ```json
   {
     "workspacePath": "/abs/path/to/my-ai-team",
     "preset": "personal-ai-team",
     "language": "zh-CN",
     "apply": false
   }
   ```
   确认无误后，将 `"apply"` 改为 `true` 再次执行。已存在的同名文件会自动跳过，绝不覆盖。
3. **通过 Orca 官方审批卡片创建核心 Bots**：在 Orca 中添加并打开刚才初始化的共享工作区目录，然后调用 `propose_team_bots`：
   - `"mode": "plan"`：先查看完整的 `orca bot create --offer` 命令清单；
   - `"mode": "offer"`：在原生 Orca 会话中直接逐个弹出官方 **Create bot** 审批卡片，每一张卡片都需要你点击确认才会真正创建。
4. **（可选）绑定严格文件交付与防篡改验收**：如果你还希望针对关键交付物启用 SHA-256 指纹锁、同号多轮返工与超时对账，请将服务绑定到一个专用总助理会话：

```sh
ATC="$HOME/.agent-team-coordinator/v0.2.0/server.cjs"
orca orchestration run-current --full --environment local --json
node "$ATC" probe '<Orca CLI 绝对路径>' '<绑定项目绝对路径>'
node "$ATC" bind '{"cli":"<Orca CLI 绝对路径>","project":"<绑定项目绝对路径>","owner":"<总助理会话 UUID>","run":"<Run ID>","grants":[{"agent":"antigravity","channel":"worker"}]}'
node "$ATC" call check_environment '{}'
node "$ATC" call discover_agents '{}'
```

详细绑定与验收流程可参阅 [原生验收单](docs/NATIVE-TEST.md)。

## 本地数据、安全边界与卸载清理

- **工作区写入边界**：`scaffold_team_workspace` 仅向用户显式指定的绝对路径写入文件，自动拒绝相对路径、`..` 路径穿越、`/`、`$HOME`、系统目录、`~/.orca`、`~/.ssh`、`~/.agent-team-coordinator` 及符号链接逃逸，且永不覆盖已有文件。
- **零直改 Bot 数据库**：`propose_team_bots` 绝不直接读写 `~/.orca/bots/` 内部目录，仅调用 Orca 官方 `orca bot create --offer` 审批卡片。
- **纯本地存储**：无云端同步、无遥测上报；可选的严格验收状态（`binding.json` 与 `ledger.sqlite`）仅保存在 `~/.agent-team-coordinator/v0.2.0/`。请勿将明文密码、API Key、验证码或敏感私人原件写入共享 Markdown 文件或任务描述中。
- **卸载方式**：在 Orca 插件设置中禁用或卸载 **Agent Team Coordinator**，按需删除本地运行目录 `~/.agent-team-coordinator/v0.2.0/` 即可（你初始化的共享工作区 Markdown 文档会完整保留）。

## 版本说明

- **v0.2.1**：更新插件市场主封面图，新增「扫描本机 Agents → 共享工作区 → 原生建 Bot」功能流程图，并重拍 4 步团队搭建向导与 17 个 MCP 工具实景截图；侧栏调整为 4 标签布局。
- **v0.2.0**：升级为「应用层 4 步 AI 团队搭建器 + 14 个可选严格验收工具（共 17 个 MCP 工具）」，内置 3 套中/英双语零重叠团队预设，支持 `recommend_team`、`scaffold_team_workspace` 与 `propose_team_bots`。
- **v0.1.3**：侧栏 **What it adds** 默认展开全部 14 个本机 MCP 工具清单。
- **v0.1.0 – v0.1.2**：发布底层多 Agent 严格派单、超时对账、回执核验、同号多轮返工与 SHA-256 交付验收引擎及 Orca 市场画廊。

## 贡献者与源码复现自检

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

延伸中文技术文档：[兼容矩阵（docs/COMPATIBILITY.md）](docs/COMPATIBILITY.md) · [原生验收单（docs/NATIVE-TEST.md）](docs/NATIVE-TEST.md)
