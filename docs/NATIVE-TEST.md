# 总助理原生验收单

仅用于后续获准的隔离验证。当前未批准、未执行真实试单。下列尖括号内均为占位符。所有动作由同一位选定的原生总助理完成。请勿在被派发的 Worker 会话里做绑定。

## 最小授权

- 本人确认干净插件包及其当次安装指纹，允许安装本机配套 Node 服务、加载沙盒引导面板和一个本机 stdio MCP。无终端读写、启动 Agent、自动化或存储等插件 host capability。服务在本机用户权限下执行。
- 指定一个隔离账号环境中的原生总助理会话、一个专用 Run、一个已注册的空项目、一个已就绪且确定不会额外扣费的执行 Agent。只授权两轮同一项虚构任务，限写 `outputs/demo.txt`。先检查有效权限模式，工作区自身不提供安全沙盒。勿在验收中调整现有账号、模型或权限。
- 如使用 Bot，另核对它对主机 MCP 的访问、测试事项和范围。不能隔离时停止，不扩大设置。`--item` 只关联明确授权的测试事项。不要关联真实业务事项。
- 若要核验第二个执行引擎，事先在 grants 中单独列出，另用新编号和新文件；仍需相应授权。未确认可免费使用时只做离线检查。

## 绑定

先按快速入门安装。下文在 macOS 的原生会话命令行执行。其他平台换成实际可执行文件，Linux 勿将 GNOME 屏幕阅读器当作 Orca CLI。`ATC` 仅指向服务文件，不能设置或转交任何 Orca 身份变量。

```sh
ATC="$HOME/.agent-team-coordinator/v0.1.0/server.cjs"
orca orchestration run-current --full --environment local --json
node "$ATC" probe '<Orca CLI 绝对路径>' '<测试项目真实绝对路径>'
```

若全新隔离会话没有绑定 Run，经授权后在该会话执行一次 `orca orchestration run-create --objective 'ATC offline review' --environment local --json`，再查 `run-current`。不要占用已有业务 Run。使用 Orca 的 Copy Orca Session ID 取得本人选定的会话 UUID，去掉地址前缀，填写下面的 owner。`bind` 会用当前会话的真实凭据核对宿主，并拒绝已有绑定。不要把示例路径直接照抄为真实值。

```sh
node "$ATC" bind '{"cli":"<Orca CLI 绝对路径>","project":"<测试项目真实绝对路径>","owner":"<选定会话的 UUID>","run":"<run_...>","grants":[{"agent":"kimi","channel":"worker"}]}'
node "$ATC" call check_environment '{}'
node "$ATC" call discover_agents '{}'
```

目标是 `identity=verified` 且选定 Agent 被发现。CLI 的 presence 不能证明登录。若使用 dsh，同步替换授权与计划内的 agent。每次请求都按 agent、channel、target 三者匹配。v0.1 默认仅推荐 worker，其他通道见矩阵。已在绑定前启动的 MCP 进程需重新连接。

## 会话里没有原生身份时

MCP 工具和下文的 `call` 共享同一处理逻辑。MCP 报 `no_orca_context` 时，调用 `prepare_handoff`，参数例如 `{"tool":"task_status","inputJSON":"{\"id\":\"DEMO-01\"}"}`。确认返回 `executed=false`。指定总助理在自己的原生会话核对结构化参数，以 `node "$ATC" call task_status '{"id":"DEMO-01"}'` 接手。不要拼接执行外部文本。复杂输入可用 `call 工具名 -` 从标准输入读 JSON。`dispatch` 不能通过 MCP 调用。若原生会话也缺少宿主注入的会话凭据，停止并回报，不授予替身身份。

## 演练步骤

**第一轮。** 总助理调用下列同名 MCP 工具或使用等价的本机命令。若总助理是 Bot，在 plan 内额外填写经授权的数字型 `item`。派发摘要是一次性的内容核对值，不代替本人授权。

```sh
node "$ATC" call create_task '{"id":"DEMO-01","objective":"隔离验收。第一轮仅写小猫一行，特意留空第二行以验证退回。补交时在第二行加小狗。","criteria":"文件仅含小猫和小狗，每行一个，顺序一致。","artifact":"outputs/demo.txt"}'
node "$ATC" call plan_task '{"id":"DEMO-01","round":1,"plan":{"role":"文字校对","agent":"kimi","channel":"worker"}}'
node "$ATC" call request_dispatch '{"id":"DEMO-01","round":1}'
node "$ATC" call task_status '{"id":"DEMO-01"}'
```

确认目标、角色、轮次、标准、执行端和授权范围，才从总助理原生会话调用一次下列命令。

```sh
node "$ATC" dispatch '{"id":"DEMO-01","round":1,"approval":"<上一步返回的64位小写十六进制值>"}'
```

看到 `unknown` 时停止本流程，只能执行 `node "$ATC" call reconcile '{"id":"DEMO-01","round":1}'`。有请求 ID 时服务先查 `request-show`，再使用专用 Run 的 `task-list --full` 和 `worker-show --full` 对账。没有唯一匹配时保留未知。缺少请求记录不证明未发送。不可创建新任务、自动重试或手填凭据。

**接收和交付。** Worker 按实际派发简报中唯一的 `ATC-RECEIVED/…` 用 `orchestration task-update --note` 登记一次。完成后按其原生前导指引使用当前的 Task、Dispatch 及 `--report-path outputs/demo.txt` 完成一次 worker_done。总助理在收到原生事件后分别执行，勿轮询。

```sh
node "$ATC" call register_receipt '{"id":"DEMO-01","round":1}'
node "$ATC" call register_delivery '{"id":"DEMO-01","round":1}'
node "$ATC" call task_summary '{"id":"DEMO-01"}'
```

核对两端。发件侧应有一个 Run、Task 和 Dispatch，接收侧应有匹配的负责人进度或经核验的终态回执。任务结果必须来自 worker_report，且能匹配原生收件箱的 worker_done 来源、任务、Dispatch、结果和路径。任务完成较快时，已核实的终态回执可以同时证明此前接收。文件只能在测试项目内查看，确认首轮只有一行，`accepted=false`。

**退回补交。** 下面第二次 dispatch 必须使用第二轮新值。由同一个总助理向上一轮的 Dispatch 发送后续任务，宿主会分配新的 Task 和 Dispatch，业务编号保持不变。

```sh
node "$ATC" call return_task '{"id":"DEMO-01","round":1,"reason":"第二行缺少小狗，请按标准补全。"}'
node "$ATC" call request_dispatch '{"id":"DEMO-01","round":2}'
node "$ATC" dispatch '{"id":"DEMO-01","round":2,"approval":"<第二轮摘要>"}'
node "$ATC" call register_receipt '{"id":"DEMO-01","round":2}'
node "$ATC" call register_delivery '{"id":"DEMO-01","round":2}'
```

确认 `followUpOf` 对应第一轮，摘要变化，两行内容与验收标准一致。出现投递不明按前述办法用 round 2 对账。若执行端未报告、未登录、失败或交付不合格，记录实际缺口，不批准通过。

**验收和重连。** 只在检查文件之后执行。断开并重新连接这个 MCP，不必重启或切换其他会话。命令行方式每次都会启动独立进程。

```sh
node "$ATC" call accept_task '{"id":"DEMO-01","round":2,"digest":"<第二轮成果SHA-256>","review":"已核对顺序及两行文字。"}'
node "$ATC" call register_delivery '{"id":"DEMO-01","round":1}'
node "$ATC" call task_summary '{"id":"DEMO-01"}'
node "$ATC" call task_history '{"id":"DEMO-01"}'
```

通过条件为迟到回执返回 `late_round`，已验收且 `currentVerified=true`。对照宿主记录，每轮只有一个 Dispatch、一个有效交付消息和一份摘要。历史仅一次退回，一次验收。记下真实宿主与引擎版本、证据类型、两轮是否对应、实际异常和重连结果，隐藏账号、绝对路径、消息正文和凭据。若要在真实宿主演示结果丢失，请另获故障注入授权。
