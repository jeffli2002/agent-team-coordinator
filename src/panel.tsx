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
import {
  CORE_WORKSPACE_FILES,
  getPreset,
  TEAM_PRESETS,
  type PresetId,
  type TemplateLang,
} from './team-presets'

// Remember UI selections only. Workspace paths and task IDs stay in memory and are never persisted.
const page = atom('page', 'setup', { persist: 'plugin' })
const toolsExpanded = atom('toolsExpanded', true, { persist: 'plugin' })
const selectedPreset = atom<PresetId>('preset', 'personal-ai-team', { persist: 'plugin' })
const selectedLang = atom<TemplateLang>('lang', 'en', { persist: 'plugin' })
const workspaceInput = atom('')
const task = atom('')
const operation = atom('task_status')

const presetOptions = TEAM_PRESETS.map((p) => ({
  value: p.id,
  label: `${p.name.en} (${p.roles.length} roles)`,
}))
const langOptions = [
  { value: 'en', label: 'English (en)' },
  { value: 'zh-CN', label: '简体中文 (zh-CN)' },
]
const actions = [
  { value: 'task_status', label: 'Status and current round' },
  { value: 'task_summary', label: 'Acceptance and file verification' },
  { value: 'task_history', label: 'Handoff history' },
]
const guide = 'https://github.com/jeffli2002/agent-team-coordinator#quick-start'

function ToolGuide() {
  const columns = [toolGroups.slice(0, 3), toolGroups.slice(3)]
  let index = 0
  return (
    <Stack gap="md">
      <Box direction="row" align="stretch" wrap gap="md">
        {columns.map((column, i) => (
          <Box key={i} width={470} grow gap="lg" padding="lg" radius="lg" border>
            {column.map((group, j) => {
              index += 1
              const num = String(index).padStart(2, '0')
              return (
                <Stack key={group.title} gap="md">
                  {j > 0 ? <Separator /> : null}
                  <Row>
                    <Badge tone="accent">{num}</Badge>
                    <Heading level={3}>{group.title}</Heading>
                  </Row>
                  {group.entries.map(([name, purpose]) => (
                    <Box key={name} direction="row" wrap align="start" gap="md">
                      <Box width={185}>
                        <Code>{name}</Code>
                      </Box>
                      <Box width={210} grow>
                        <Text>{purpose}</Text>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )
            })}
          </Box>
        ))}
      </Box>
      <Box paddingY="sm">
        <Text muted>
          Team setup tools work right away. Strict delivery dispatch still requires a bound
          coordinator session using Orca’s native <Code>dispatch</Code> command.
        </Text>
      </Box>
    </Stack>
  )
}

function Setup() {
  const expanded = read(toolsExpanded)
  const presetId = read(selectedPreset)
  const lang = read(selectedLang)
  const preset = getPreset(presetId)
  const customPath = read(workspaceInput).trim()
  const examplePath = `/path/to/${preset.defaultWorkspaceName[lang]}`
  const targetPath = customPath || examplePath

  const recommendArgs = JSON.stringify({ preset: presetId, language: lang }, null, 2)
  const scaffoldArgs = JSON.stringify(
    { preset: presetId, language: lang, workspacePath: targetPath, apply: false },
    null,
    2,
  )
  const proposeArgs = JSON.stringify(
    { preset: presetId, language: lang, workspacePath: targetPath, mode: 'offer' },
    null,
    2,
  )

  return (
    <Stack gap="lg">
      <Heading level={2}>Build your AI team in 4 steps</Heading>
      <Card
        title="Choose a team preset & workspace template"
        description="Customize roles, shared folders, and language before creating anything. Uses Orca’s native agent scan and bot-creation cards."
      >
        <Select
          label="Team preset"
          options={presetOptions}
          value={presetId}
          onChange={(v) => set(selectedPreset, v as PresetId)}
        />
        <Select
          label="Workspace template language"
          options={langOptions}
          value={lang}
          onChange={(v) => set(selectedLang, v as TemplateLang)}
        />
        <Input
          label="Shared workspace folder (optional)"
          value={read(workspaceInput)}
          placeholder={examplePath}
          maxLength={240}
          onChange={(v) => set(workspaceInput, v)}
        />
        <Text muted>{preset.summary[lang]}</Text>
        <Separator />
        <Stack gap="sm">
          <Text weight="semibold">{`Included roles (${preset.roles.length})`}</Text>
          {preset.roles.map((r) => (
            <Row key={r.id} wrap>
              <Badge tone="accent">{r.name[lang]}</Badge>
              <Text>{r.owns[lang]}</Text>
            </Row>
          ))}
        </Stack>
        <Separator />
        <Stack gap="sm">
          <Text weight="semibold">Shared workspace & handoff folders</Text>
          <Row wrap>
            {CORE_WORKSPACE_FILES.map((f) => (
              <Code key={f}>{f}</Code>
            ))}
            {preset.domains.map((d) => (
              <Code key={d.dir.en}>{`${d.dir[lang]}/`}</Code>
            ))}
            <Code>roles/*/SOUL.md</Code>
          </Row>
        </Stack>
      </Card>

      <Card
        title="1   Scan installed agents & recommend roles"
        description="Calls Orca’s local agent list and matches each role to the agents installed on your computer."
      >
        <Text>
          Ask your Orca chat to call <Code>recommend_team</Code> with these arguments:
        </Text>
        <CodeView code={recommendArgs} language="json" wrap />
      </Card>

      <Card
        title="2   Preview & create your shared workspace"
        description="Dry-run by default (apply: false). Never overwrites existing files."
      >
        <Text>
          Call <Code>scaffold_team_workspace</Code> to preview <Code>AGENTS.md</Code>,{' '}
          <Code>MEMORY.md</Code>, <Code>handoffs/</Code>, and per-role <Code>SOUL.md</Code> drafts,
          then set <Code>apply: true</Code> once confirmed:
        </Text>
        <CodeView code={scaffoldArgs} language="json" wrap />
      </Card>

      <Card
        title="3   Propose core bots with Orca’s native approval cards"
        description="Calls orca bot create --offer for each role. Nothing is created until you click Create bot."
      >
        <Text>
          Open or add the shared folder in Orca, then call <Code>propose_team_bots</Code> (use{' '}
          <Code>mode: "plan"</Code> to inspect CLI commands first):
        </Text>
        <CodeView code={proposeArgs} language="json" wrap />
      </Card>

      <Card
        title="4   Install the local MCP service (and optional strict verification)"
        description="Orca 1.4.322 or later   ·   Node.js 22.16 or later"
      >
        <Text>
          Run this once from the plugin folder to install the local service for your account, then
          enable <Code>agent-team-coordinator</Code> under Settings → MCP servers.
        </Text>
        <Code block>node scripts/install.mjs</Code>
        <Row wrap gap="md">
          <Text muted>
            Want SHA-256 deliverable verification and timeout reconciliation? Bind one coordinator
            session and verify with <Code>check_environment</Code> and <Code>discover_agents</Code>.
          </Text>
          <Link href={guide}>Open the setup guide</Link>
        </Row>
      </Card>

      <Heading level={2}>What it adds</Heading>
      <Box direction="row" gap="md" align="stretch" wrap>
        <Box width={270} grow padding="lg" gap="sm" background="muted" radius="lg">
          <Row wrap>
            <Badge tone="accent">Sidebar</Badge>
            <Text weight="semibold">Team setup & task queries</Text>
          </Row>
          <Text>
            Configure a multi-agent team blueprint, preview shared workspace folders, and prepare
            verification queries.
          </Text>
        </Box>
        <Box width={270} grow padding="lg" gap="sm" background="muted" radius="lg">
          <Row wrap justify="between">
            <Row wrap>
              <Badge tone="accent">Local MCP</Badge>
              <Text weight="semibold">17 tools</Text>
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
            3 team-starter tools (agent scan, shared workspace & handoffs, native bot cards) plus 14
            strict delivery verification tools.
          </Text>
        </Box>
      </Box>
      {expanded ? <ToolGuide /> : null}

      <Callout tone="warning" title="Missing a native session?">
        <Text>
          Use <Code>prepare_handoff</Code> to prepare a verified request for your coordinator, or
          use <Code>mode: "plan"</Code> in <Code>propose_team_bots</Code> to copy native commands.
          Keep credentials and session tokens private.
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
          Set up a non-overlapping AI team on top of Orca’s native bots, then track deliveries with
          verifiable handoffs.
        </Text>
      </Stack>
      <Row gap="xs" wrap>
        <Button
          icon="plug"
          variant={current !== 'query' && current !== 'example' ? 'solid' : 'ghost'}
          onPress={() => set(page, 'setup')}
        >
          Team setup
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
        This panel prepares team setup and query payloads offline. Your Orca session runs them.
      </Text>
    </Stack>
  )
}
