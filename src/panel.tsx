import {
  atom,
  read,
  set,
  Stack,
  Row,
  Box,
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
  Link,
} from 'orca'
import { toolGroups } from './tool-guide'

// Remember the selected guide view and tool-list state. Task IDs stay in memory.
const page = atom('page', 'setup', { persist: 'plugin' })
const toolsExpanded = atom('toolsExpanded', true, { persist: 'plugin' })
const task = atom('')
const operation = atom('task_status')
const actions = [
  { value: 'task_status', label: 'Status and current round' },
  { value: 'task_summary', label: 'Acceptance and file verification' },
  { value: 'task_history', label: 'Handoff history' },
]
const guide = 'https://github.com/jeffli2002/agent-team-coordinator#quick-start'

function ToolGuide() {
  return (
    <Stack gap="md">
      <Box direction="row" align="stretch" wrap gap="md">
        {[toolGroups.slice(0, 2), toolGroups.slice(2)].map((column, i) => (
          <Box key={i} width={470} grow gap="lg" padding="lg" radius="lg" border>
            {column.map((group, j) => (
              <Stack key={group.title} gap="lg">
                {j === 1 ? <Separator /> : null}
                <Row>
                  <Badge tone="accent">{String(i * 2 + j + 1).padStart(2, '0')}</Badge>
                  <Heading level={3}>{group.title}</Heading>
                </Row>
                {group.entries.map(([name, purpose]) => (
                  <Box key={name} direction="row" wrap align="start" gap="md">
                    <Box width={160}>
                      <Code>{name}</Code>
                    </Box>
                    <Box width={230} grow>
                      <Text>{purpose}</Text>
                    </Box>
                  </Box>
                ))}
              </Stack>
            ))}
          </Box>
        ))}
      </Box>
      <Box paddingY="sm">
        <Text muted>
          Only the bound coordinator can send approved work using Orca’s native{' '}
          <Code>dispatch</Code> command.
        </Text>
      </Box>
    </Stack>
  )
}

function Setup() {
  const expanded = read(toolsExpanded)
  return (
    <Stack gap="md">
      <Heading level={2}>What it adds</Heading>
      <Box direction="row" gap="md" align="stretch" wrap>
        <Box width={270} grow padding="lg" gap="sm" background="muted" radius="lg">
          <Row wrap>
            <Badge tone="accent">Sidebar</Badge>
            <Text weight="semibold">Setup and task queries</Text>
          </Row>
          <Text>
            Set up a session and prepare queries about task status, history, or file verification.
          </Text>
        </Box>
        <Box width={270} grow padding="lg" gap="sm" background="muted" radius="lg">
          <Row wrap justify="between">
            <Row wrap>
              <Badge tone="accent">Local MCP</Badge>
              <Text weight="semibold">14 tools</Text>
            </Row>
            <Button
              variant="outline"
              size="sm"
              icon={expanded ? 'remove' : 'add'}
              onPress={() => set(toolsExpanded, !expanded)}
            >
              {expanded ? 'Hide tool list' : 'Show tool list'}
            </Button>
          </Row>
          <Text>
            Find agents, plan a handoff, check receipts, and return work for revision under one task
            ID.
          </Text>
        </Box>
      </Box>
      {expanded ? <ToolGuide /> : null}
      <Heading level={2}>Connect your coordinator</Heading>
      <Card
        title="1   Install the local service"
        description="Orca 1.4.322 or later   ·   Node.js 22.16 or later"
      >
        <Text>
          Review the package, then run this once from the plugin folder. The service uses your local
          account.
        </Text>
        <Code block>node scripts/install.mjs</Code>
      </Card>
      <Card title="2   Bind one Orca session">
        <Row wrap gap="md">
          <Text>
            Choose a project and a dedicated run. Limit agent access, then run <Code>bind</Code> in
            the selected session.
          </Text>
          <Link href={guide}>Open the setup guide</Link>
        </Row>
      </Card>
      <Card title="3   Verify before assigning work">
        <Text>
          In the coordinator session, run <Code>check_environment</Code>. When the identity reads{' '}
          <Code>verified</Code>, use <Code>discover_agents</Code>.
        </Text>
        <Text muted>Check the agent’s sign-in and usage limits before you send a task.</Text>
      </Card>
      <Callout tone="warning" title="Missing a native session?">
        <Text>
          Use <Code>prepare_handoff</Code> to prepare a request for the coordinator. Keep
          credentials and session tokens private.
        </Text>
      </Callout>
    </Stack>
  )
}

function Query() {
  const id = read(task).trim()
  const valid = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(id)
  return (
    <Stack gap="lg">
      <Heading level={2}>Prepare a task query</Heading>
      <Card title="Choose a task and a question">
        <Input
          label="Task ID"
          value={read(task)}
          placeholder="DEMO-01"
          maxLength={64}
          invalid={!!id && !valid}
          onChange={(v) => set(task, v)}
        />
        <Select
          label="Question"
          options={actions}
          value={read(operation)}
          onChange={(v) => set(operation, v)}
        />
        <Row wrap>
          <Button variant="outline" onPress={() => set(task, 'DEMO-01')}>
            Use example ID
          </Button>
          <Button variant="ghost" disabled={!read(task)} onPress={() => set(task, '')}>
            Clear ID
          </Button>
        </Row>
      </Card>
      {valid ? (
        <Card title="Send this query to your coordinator">
          <Text>
            Ask the bound session to call <Code>{read(operation)}</Code> with these arguments.
          </Text>
          <CodeView code={JSON.stringify({ id }, null, 2)} language="json" wrap />
        </Card>
      ) : (
        <Callout
          title={id ? 'Check the ID' : 'Find the ID in your original request'}
          tone={id ? 'warning' : 'neutral'}
        >
          <Text>
            Start with a letter or number. Use up to 64 letters, numbers, dots, hyphens, or
            underscores.
          </Text>
        </Callout>
      )}
      <Heading level={2}>Read the response</Heading>
      <Box border radius="lg" padding="lg" gap="md">
        <Row wrap>
          <Badge>Sent</Badge>
          <Text>Wait for a receipt from the assigned agent.</Text>
        </Row>
        <Separator />
        <Row wrap>
          <Badge tone="warning">Delivered</Badge>
          <Text>Review the file against the criteria. Return it if anything is missing.</Text>
        </Row>
        <Separator />
        <Row wrap>
          <Badge tone="success">Accepted</Badge>
          <Text>
            Check that <Code>currentVerified</Code> is true before you use the file.
          </Text>
        </Row>
      </Box>
      <Callout title="Unsure whether the task was sent?" tone="warning">
        <Text>
          Use <Code>reconcile</Code> for the same round. Sending it again could start a duplicate
          job.
        </Text>
      </Callout>
    </Stack>
  )
}

function Walkthrough() {
  return (
    <Stack gap="lg">
      <Box gap="sm" padding="lg" background="muted" radius="lg">
        <Row wrap>
          <Badge tone="accent">Example</Badge>
          <Code>DEMO-01</Code>
          <Text muted>Illustrative data only</Text>
        </Row>
        <Heading level={2}>Review a release note</Heading>
        <Text>
          Ask a developer to explain what changed and how to install the update. Keep both rounds
          under the same ID.
        </Text>
        <Row wrap>
          <Text weight="medium">Deliverable</Text>
          <Code>outputs/release.md</Code>
        </Row>
      </Box>
      <Heading level={2}>One assignment, two rounds</Heading>
      <Box direction="row" gap="md" align="stretch" wrap>
        <Box width={280} grow padding="lg" gap="md" border radius="lg" background="card">
          <Row justify="between" wrap>
            <Heading level={3}>Round 1</Heading>
            <Badge tone="warning">Returned</Badge>
          </Row>
          <Text weight="semibold">The installation step is missing</Text>
          <Text>
            The developer describes the sidebar. The coordinator checks the receipt and file.
          </Text>
          <Separator />
          <Callout title="Request a revision" tone="warning">
            <Text>Add the local service command and the minimum Node.js version.</Text>
          </Callout>
          <Code>return_task</Code>
        </Box>
        <Box width={280} grow padding="lg" gap="md" border radius="lg" background="card">
          <Row justify="between" wrap>
            <Heading level={3}>Round 2</Heading>
            <Badge tone="success">Accepted</Badge>
          </Row>
          <Text weight="semibold">The revised note covers both requirements</Text>
          <Text>
            The developer adds setup instructions. The coordinator reviews the updated file.
          </Text>
          <Separator />
          <Callout title="Record acceptance" tone="success">
            <Text>Save the review with the digest of the exact file that passed.</Text>
          </Callout>
          <Code>accept_task</Code>
        </Box>
      </Box>
      <Card
        title="Can I still use this file?"
        description="A task summary checks whether the file still matches the version accepted in round 2."
      >
        <CodeView
          code={'{\n  "id": "DEMO-01", "round": 2,\n  "accepted": true, "currentVerified": true\n}'}
          language="json"
          wrap
        />
        <Row wrap>
          <Button
            icon="search"
            onPress={() => {
              set(task, 'DEMO-01')
              set(operation, 'task_summary')
              set(page, 'query')
            }}
          >
            Prepare example query
          </Button>
          <Text muted size="xs">
            Uses sample data. No task is sent.
          </Text>
        </Row>
      </Card>
    </Stack>
  )
}

export default function Panel() {
  const current = read(page)
  return (
    <Stack gap="lg">
      <Stack gap="sm">
        <Row justify="between" wrap>
          <Heading>Agent Team Coordinator</Heading>
          <Badge>Local MCP</Badge>
        </Row>
        <Text muted>
          Assign work from one Orca session and follow each delivery through review.
        </Text>
      </Stack>
      <Row gap="xs" wrap>
        <Button
          icon="plug"
          variant={current !== 'query' && current !== 'example' ? 'solid' : 'ghost'}
          onPress={() => set(page, 'setup')}
        >
          Setup
        </Button>
        <Button
          icon="search"
          variant={current === 'query' ? 'solid' : 'ghost'}
          onPress={() => set(page, 'query')}
        >
          Task query
        </Button>
        <Button
          icon="book"
          variant={current === 'example' ? 'solid' : 'ghost'}
          onPress={() => set(page, 'example')}
        >
          Example
        </Button>
      </Row>
      {current === 'query' ? <Query /> : current === 'example' ? <Walkthrough /> : <Setup />}
      <Separator />
      <Text muted size="xs">
        This panel prepares requests. Your coordinator runs them in the bound Orca session.
      </Text>
    </Stack>
  )
}
