import {
  atom,
  read,
  set,
  Stack,
  Row,
  Text,
  Heading,
  Badge,
  Button,
  Card,
  Callout,
  Code,
  CodeView,
  Input,
  Select,
  Separator,
} from 'orca'

const page = atom('setup')
const task = atom('')
const operation = atom('task_status')
const actions = [
  { value: 'task_status', label: '看当前轮次' },
  { value: 'task_summary', label: '查验收结论' },
  { value: 'task_history', label: '看交接记录' },
]

export default function Panel() {
  const setup = read(page) === 'setup'
  const id = read(task).trim()
  const valid = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(id)
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>AI 团队总助理</Heading>
        <Badge tone="accent">本机 · 0.1</Badge>
      </Row>
      <Row gap="xs">
        <Button variant={setup ? 'solid' : 'ghost'} onPress={() => set(page, 'setup')}>
          首次连接
        </Button>
        <Button variant={setup ? 'ghost' : 'solid'} onPress={() => set(page, 'query')}>
          查询助手
        </Button>
      </Row>
      {setup ? (
        <Stack gap="md">
          <Card title="1  安装本地服务">
            <Text>在插件包目录运行一次。需要 Node.js 22.16 或以上版本。</Text>
            <Code block>node scripts/install.mjs</Code>
          </Card>
          <Card title="2  选定一个总助理">
            <Text>
              在原生会话确认项目、Run 和执行权限，按快速入门完成 bind。只给该工作区启用 MCP。
            </Text>
          </Card>
          <Card title="3  确认身份">
            <Text>
              在总助理会话调用 <Code>check_environment</Code>，看到 verified 后用{' '}
              <Code>discover_agents</Code> 检查候选人。
            </Text>
          </Card>
          <Callout tone="warning" title="没有原生身份">
            <Text>
              用 prepare_handoff 生成参数，由总助理会话核对后接手。请勿复制令牌或设置身份变量。
            </Text>
          </Callout>
        </Stack>
      ) : (
        <Stack gap="md">
          <Input
            label="任务编号"
            value={read(task)}
            placeholder="示例 DEMO-01"
            maxLength={64}
            invalid={!!id && !valid}
            onChange={(v) => set(task, v)}
          />
          <Select
            label="要查什么"
            options={actions}
            value={read(operation)}
            onChange={(v) => set(operation, v)}
          />
          {valid ? (
            <Card title="交给总助理的查询">
              <Text>
                调用 <Code>{read(operation)}</Code>
              </Text>
              <CodeView code={JSON.stringify({ id }, null, 2)} language="json" wrap />
            </Card>
          ) : (
            <Text muted>编号用字母或数字开头，可含点、横线和下划线。</Text>
          )}
          <Separator />
          <Heading level={3}>如何判断进度</Heading>
          <Text>已发送等接收，已交付等验收。退回补交沿用任务编号，轮次加一。</Text>
          <Callout title="发送结果不明" tone="warning">
            <Text>只用 reconcile 核对本轮记录，勿重复派发。</Text>
          </Callout>
          <Button variant="outline" onPress={() => set(task, '')}>
            清空编号
          </Button>
        </Stack>
      )}
      <Text muted size="xs">
        此面板只生成操作提示，不读取任务或代为派发。
      </Text>
    </Stack>
  )
}
