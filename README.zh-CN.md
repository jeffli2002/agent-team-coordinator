# Agent Team Coordinator · AI 团队总助理

[English](README.md) · [Orca 插件市场](https://orca.dev/plugins/jeffli2002/agent-team-coordinator)

插件 0.1.2 沿用本机 MCP 服务 0.1.0 和原有绑定。更新面板不会自动升级服务。面板默认显示英文。

把一件事交给你选定的 Orca 总助理。它用同一个任务编号管理计划、派单、收件、退回和验收。原文件只在指定项目里。本项目采用 MIT 协议开源。0.1.0 已完成 macOS / Orca 1.4.322 真实双轮端到端验收（`antigravity` Worker 派单、回执核验、退回同号补交与终态验收）。

## 插件提供什么

- **侧栏面板**提供本机接入步骤、任务查询参数和一个虚构的两轮交付示例。它只准备请求，实际操作由绑定的原生会话完成。
- **[14 个本机 MCP 工具](#14-个本机-mcp-工具)**支持发现执行端、制定计划、核实回执、退回补交和验收。
- **本地任务记录**把同一任务的各轮交付与验收结果串起来，查摘要时可以核对文件在验收后是否被改动。

如果点击市场的 **Open in Orca** 后提示找不到插件，打开 **Settings → Plugins → Refresh catalogs**，等刷新完成后再打开链接。也可直接搜索 **Agent Team Coordinator**。首次使用仍需安装配套本机服务。已从市场安装的用户跳过下方第 2 步，避免重复安装。

### 14 个本机 MCP 工具

打开侧栏 **Setup → What it adds → Show tool list** 查看全部工具名称和用途，点 **Hide tool list** 收起。查看清单无需连接服务。[查看展开截图](screenshots/tools.png)

只有绑定的总助理能在获批后调用原生 `dispatch` 命令发出任务。下面 14 个工具用于准备、核查和验收。

| 序号 | 工具 | 用途 |
| ---: | --- | --- |
| 1 | `check_environment` | 检查本机 Node.js 版本，核对当前会话是否为绑定的总助理。 |
| 2 | `discover_agents` | 列出 Orca 在当前工作区发现的 Agent，或离线查看内置目录。 |
| 3 | `create_task` | 设定任务编号、目标、验收标准和 `outputs/` 下的交付文件。 |
| 4 | `plan_task` | 为本轮选择责任角色、执行 Agent 和派单通道。 |
| 5 | `request_dispatch` | 锁定本轮计划，返回供审批核对的指纹。此时任务尚未发出。 |
| 6 | `reconcile` | 发送超时后查原生记录，确认原请求是否已经发出，不重复派单。 |
| 7 | `register_receipt` | 根据 Orca 的原生记录确认执行端已接收任务。 |
| 8 | `register_delivery` | 核对执行结果和交付路径，记录文件的 SHA-256 摘要。 |
| 9 | `return_task` | 写明退回原因，在同一任务编号下开启下一轮补交。 |
| 10 | `accept_task` | 核对文件与评审时的摘要一致后，保存总助理的验收意见。 |
| 11 | `task_status` | 查询当前轮次、任务状态及已记录的依据。 |
| 12 | `task_summary` | 查看待办步骤、验收结果，以及当前文件是否仍与验收版本一致。 |
| 13 | `task_history` | 按先后顺序查看各轮事件，每页最多 100 条。 |
| 14 | `prepare_handoff` | 校验工具名和参数，交给总助理复核，保留为未执行请求。 |

## 五分钟离线自检

用本机 Node.js 22.16+（实测 22.23.2）和 Orca 1.4.322+。当前验证平台为 macOS arm64。需要在 Orca 可用的 PATH 中找到 `node`。以下命令在已解包的干净插件目录执行，开发者使用 `release/agent-team-coordinator-0.1.2`。只有开发构建才需要 npm。

```sh
node scripts/smoke.mjs
orca plugin validate . --json
orca plugin inspect . --json
orca plugin test . --json
orca plugin check . --json
```

第一条只在当前目录下创建临时 HOME 和另一个工作目录，结束时清理临时内容。应看到 manifest、absolute 两行 `ok:true`，每次列出 14 个工具，未绑定的任务读取被拒。后四条命令分别验证清单、列明内容与授权、测试面板操作、检查明暗渲染。遇到 `node_modules/.bin` 符号链接错误请切换到干净插件目录。

## 安装与接入

1. 在安装前核对 `plugin inspect` 内容哈希和文件。仅在本人同意后运行 `node scripts/install.mjs`。它校验随包服务摘要，离线复制到 `~/.agent-team-coordinator/v0.1.0/`，生成绝对路径 `stdio.json`，不会改 Orca 设置。同文件可重复运行，不覆盖已有不同内容。
2. 在 Settings → Plugins 选本地文件夹，指向包含 `orca-plugin.json` 的干净插件目录。查看授权清单后由本人批准。也可先执行 `orca plugin install "$PWD" --environment local --json`，对本代码包预期返回 `approval_required`，此时尚未安装。只使用当前宿主针对当前文件给出的指纹。勿为测试擅自开启全局插件、修改已有 Bot 或扩大 MCP 权限。
3. 在 Settings → MCP servers 检查 From plugins 下的 `agent-team-coordinator`。仅为隔离工作区和指定会话启用。若插件来源不能按需限制范围，保持停用。已有授权且宿主支持独立的工作区配置时可使用安装器生成的 `stdio.json` 作为替代，避免两份同名服务并存。Bot 的主机 MCP 访问是另一项授权。
4. 在选定的原生总助理会话中完成[一次性绑定与双轮演练](docs/NATIVE-TEST.md)。重开该服务或让新会话读取绑定。会话 ID 必须与绑定一致。面板提供连接引导和查询参数，所有业务操作由总助理执行。
5. 调用 `check_environment` 检查 `identity`，再调用 `discover_agents`。看到 `verified` 表示当前会话和 Run 匹配。登录未知、订阅或额度未确认时先人工核对，不启动试单。`catalogOnly:true` 只显示资料目录。

**寻址与执行权限**　1.4.322 的 `McpServerContribution` 只声明 command、args、env 或 url。未发现可依赖的插件根目录变量。清单通过 `node -e` 仅加载当前用户主目录下固定版本的 `server.cjs`，与工作目录无关。服务包含官方 MCP TypeScript SDK、Zod 和第三方声明，无下载器、远程服务、定时作业、遥测或付费开关。面板采用 sandboxed-ui，零 host capabilities，无额外常驻插件 worker。MCP 是独立本机 Node 进程，具有当前用户的文件与执行权限。请只安装已审阅的代码，保护本机目录。底层 Agent 仍可能有独立账号成本和宽泛的工作区权限。

## 用法

按[工具清单](#14-个本机-mcp-工具)核对每一步。内置目录、工作区发现、账号可用性和实测结果分别记录。

工作流为 `draft → planned → requested → sent → received → delivered → accepted`。派发前先在 SQLite 提交 `unknown`，随后才调用宿主。超时、断线、双重匹配均停在待核状态。只能由 `reconcile` 核查，不能再次发送。真失败或交付缺陷进入 `failed`，允许退回。旧轮次回执不会覆盖新结果。服务不使用 `check` 取走通知，不轮询。

## 数据与撤回

- 每个本机用户、版本只绑定一个总助理会话、一个专用 Run 和一个已注册本地工作区。`binding.json` 保存选择和授权路由。`ledger.sqlite` 及 SQLite 临时日志保存必要的任务短句、职责、验收说明、时间、原生标识和 SHA-256。不会复制会话原文、凭据或文件正文。请勿把敏感原文写进任务。数据库未加密，依靠个人目录权限与磁盘保护。同一个系统用户下的恶意本机进程不在隔离保证内。
- 仅支持项目 `outputs/` 目录下一份 1 字节至 8 MiB 的 md、txt、json 或 csv 普通文件。限英文、数字、短横线和下划线的文件名。拒绝绝对路径、子目录、链接、初次已存在的成果和不变的补交。总助理需回项目实际核对内容，哈希仅验证文件一致性。
- 撤回时先查历史和未结派单，停止新任务。在隔离工作区取消 MCP 分配、移除手动配置，关闭对应服务，在插件设置停用该插件。卸载需另行确认，可能清理 Orca 侧数据。插件停用不会自动取消已发的原生任务，也不会移除独立安装目录或原成果。需留存时先关闭所有相关进程，整体封存 `~/.agent-team-coordinator/v0.1.0/`。更换会话或 Run 时不要直接改绑定或挪用身份，结清旧任务并经授权封存后重新安装和绑定。
- `not_bound` 需先绑定。`no_orca_context` 使用原生桥接。`wrong_native_run` 或 `not_coordinator` 回原会话核验。`unknown` 保留证据，禁用重试。详细步骤见[原生验收](docs/NATIVE-TEST.md)。

## 源码复现

源码根目录含 TypeScript、`package-lock.json`、预构建服务和分离的测试替身。不要在带 node_modules 的目录上执行安装。以下仅供开发者，`npm ci` 需要依赖缓存或联网。`plugin types` 生成当前版本本地类型。源码构建无需修改任何账号配置。

```sh
orca plugin types . --json
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run packlocal
cd release/agent-team-coordinator-0.1.2
node scripts/smoke.mjs
shasum -a 256 -c ../SHA256SUMS
```

## 社区市场发布说明

本仓库按 [Orca 社区插件收录说明](https://www.onorca.dev/plugins/add)在根目录提供 V2 清单（`orca-plugin.json`）、MIT `LICENSE`、预构建单文件服务（含源码与第三方声明），并通过 `orca-plugin` 主题与匹配清单版本的 Git 标签提供给社区目录索引。省略已废弃的 `publisher` 字段，由安装来源仓库自动推导。

参阅[兼容矩阵](docs/COMPATIBILITY.md)、[原生验收](docs/NATIVE-TEST.md)、[Orca 的 MCP 配置](https://orca.dev/docs/agents/mcp-servers)及 [Orca Agent 权限说明](https://orca.dev/docs/agents/supported)。
