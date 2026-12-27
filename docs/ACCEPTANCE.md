# AI 团队总助理 V0.1.0 · 本地隔离验收报告

2026-12-27 · macOS arm64 / Darwin 25.5.0 · Orca 1.4.322 · Node 22.23.2 · npm 10.9.8

**本地候选包与真实原生双轮闭环均已通过验收（MIT 开源，面向 Orca 社区插件目录发布）。** 成功项为 46 项服务测试、3 项原生面板交互测试、真实 `antigravity` Worker 双轮端到端闭环（首轮派单、交付核验、退回同号补交、`followUpOf` 校验、终态验收与旧轮次 `late_round` 拦截）、两种离线启动方式、两种主题渲染、9 个 Agent 本机发现和两款 CLI 的禁网 ACP 握手。渲染、发现和握手不计入上述 49 项。

## 交付物与授权边界

安装来源采用 `release/agent-team-coordinator-0.1.0/` 或仓库根目录。发布包共 13 个文件（含 MIT `LICENSE`），1,444,076 字节。包含根清单、开源许可、TSX 面板和测试、可直接运行的服务、依赖声明、安装与自检脚本及中文说明。源码根目录另含 `service/`、`src/`、`test/`、`scripts/` 和锁文件。

| 核对项 | 本次值 |
| --- | --- |
| 插件及动作 | `agent-team-coordinator` 0.1.0（MIT） |
| 发布包内容哈希 | `d2c8aa132046e463f7d771ab6b5cba5797bec7caa895f3f4c0fed2301a6ca077` |
| 服务 SHA-256 | `2639631ecf335dc400be174e98b38e505bbed66dec61503d00c3ad5d8a4e31ff` |
| 逐文件校验 | [SHA256SUMS](../release/SHA256SUMS) 共 13 项通过 |
| 宿主授权 | `sandboxed-ui`，`capabilities=[]`，面板「AI 团队总助理」，stdio MCP `agent-team-coordinator` |

Orca 的真实安装预检在授权门槛退出，退出码 3，`approval_required`，明确返回 Nothing was installed。没有使用批准参数。指纹仅对上述文件与该安装动作有效。文件、宿主给出的指纹或权限变化时必须复核，不能照用旧值。

面板没有访问项目、终端、会话或账户的额外授权。MCP 声明执行 `node -e` 加载主目录下本版本的固定服务文件。独立 Node 进程以本机用户权限运行，清单沙盒无法隔离该进程。先核实代码和服务哈希，再由本人决定是否允许安装、启用与绑定。具体最小动作和权限清单见[原生验收单](NATIVE-TEST.md)。已有总助理没有被改配，未更改账户、模型、Bot、自动化或权限，未发起模型试单或外部发布。

## 实测记录

| 测试 | 结果与证据 |
| --- | --- |
| 源码与依赖 | `npm ci --ignore-scripts --no-audit --no-fund --offline` 从已有缓存按锁重装成功。两套 tsc 检查通过。esbuild 重建的 CJS 和交付物用 cmp 比较完全相同。SDK 1.32.3、Zod 4.6.7、TypeScript 5.9.3 |
| 服务测试 | `npm test` 46/46，无跳过。41 项逻辑和恢复测试（含完结任务在 `task-list` 缺 `dispatch_id` 时回退 `dispatch-show` 的真实兼容修复回归测试），5 项真实 stdio 集成测试 |
| 真实双轮 E2E | 在隔离空文件夹项目中以本机原生总助理会话绑定独立 Run，使用 `antigravity` Worker 完成真实双轮闭环：第 1 轮写入单行后登记接收与交付并退回，第 2 轮经 `followUpOf` 同号补交双行、核验 SHA-256 并验收（`accepted=true`、`currentVerified=true`），第 1 轮迟到回执正确返回 `late_round`，历史共 15 条有序事件（2 次 `sent`、1 次 `returned`、1 次 `accepted`） |
| 安装包 | `plugin validate`、`plugin inspect` 成功。`plugin test` 3/3。`plugin check` 的 day、night 两个树均为零问题、零警告。没有隐藏现有窗口，故 `shot --scenario` 被宿主拒绝，未取得真实截图或实际界面加载证据 |
| 工作区发现 | 直接调用和打包服务 probe 一致。`agent installed` 分别检查本机、当前工作区及其绝对路径，识别 9 个候选。登录与实际模型可用性未知。当前真实开发 Worker 无绑定的总助理 Run，服务拒绝其协调操作并返回 `wrong_native_run` |
| Kimi 与 DeepSeek | Kimi Code 0.41.0、官方 dsh 0.1.5-rc.2 禁网、空 HOME，两次独立核对均完成 ACP v1 initialize。dsh 的 ACP 自报版本为 0.0.1。无登录、session/new、prompt 或模型任务 |
| 离线运行 | 打包目录不含 node_modules。独立临时 HOME 中安装，换工作目录，以清单原命令和生成配置分别完成 initialize、tools/list、tools/call，均发现 14 个工具，未绑定读取被拒绝。清理开发依赖后复跑同样通过 |
| 真实协议与模拟派单 | 给 SDK Client 接真实 stdio 进程。无绑定、无原生上下文、非法参数走打包服务。两条虚构业务流程使用真实 SDK、SQLite、独立多次进程重启和测试专用的 Orca 替身。分别用 kimi、dsh 作为模拟 id，首轮退回、第二轮同号补交、迟到回执、验收、重连、验收后文件变化均通过。每个案例两次派发记录、一次退回、一次验收。没有给这两款模型发任务 |
| 异常与权限 | 额外身份或 shell 参数、未授权路由、未安装或已禁用、未登录、部分能力、重复编号冲突、派发并发防重、未知结果重启对账、跨项目和错位回执、链接、缺文件、不变补交及验收前篡改均有测试。两连接防重测试按次序操作，不含并发压力测试 |

[脱敏逐项结果](verification.json)列出 46+3 个测试名、两种渲染与启动结果、宿主授权摘要、发现 ID 及真实双轮 E2E 状态。[兼容矩阵](COMPATIBILITY.md)逐级标明实测与未测项。复跑入口见[快速入门](../README.md)。离线自检无需依赖安装。

## 交付边界

1. 本版本只允许一个本地项目、一个专用 Run、一个选定会话。优先使用原生受管 worker。Bot 和指定终端路由仅做协议模拟，不保证真实宿主的地址、线程、启动偏好及回执字段。没有自动降级、巡检、云端服务或完整可视化。
2. 对账读取该 Run 的任务和最近 100 条对应邮箱记录，不消费消息。证据超窗、缺失、不唯一、接口字段有变化或无法确认活跃身份时会保留待核，不能自动重发。没有在真实 Orca 进程中注入网络故障或断电。没有测试跨系统迁移和多主机执行。
3. 本仓库采用 MIT 协议开源，已移除测试替身与本机运行状态之外的隐私内容，按 Orca 社区插件目录规则（公开 GitHub 仓库 + `orca-plugin` 主题 + `v0.1.0` 标签）发布。
