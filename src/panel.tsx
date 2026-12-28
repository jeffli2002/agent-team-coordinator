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
    <Stack gap="sm">
      <Box direction="row" align="stretch" wrap gap="md">
        {columns.map((column, i) => (
          <Box key={i} width={470} grow gap="md" padding="lg" radius="lg" border>
            {column.map((group, j) => {
              index += 1
              const num = String(index).padStart(2, '0')
              return (
                <Stack key={group.title} gap="sm">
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
      <Text muted>
        Team setup tools work right away. Strict delivery dispatch still requires a bound
        coordinator session using Orca’s native <Code>dispatch</Code> command.
      </Text>
    </Stack>
  )
}

function WhatItAdds() {
  const expanded = read(toolsExpanded)
  return (
    <Stack gap="md">
      <Heading level={2}>What it adds</Heading>
      <Box direction="row" gap="md" align="stretch" wrap>
        <Box width={270} grow padding="md" gap="sm" background="muted" radius="lg">
          <Row wrap>
            <Badge tone="accent">Sidebar</Badge>
            <Text weight="semibold">4-step team wizard & task queries</Text>
          </Row>
          <Text>
            Pick a preset, preview shared workspace & handoff folders, and prepare verification
            queries offline.
          </Text>
        </Box>
        <Box width={270} grow padding="md" gap="sm" background="muted" radius="lg">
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
    </Stack>
  )
}

function Setup() {
  const presetId = read(selectedPreset)
  const lang = read(selectedLang)
  const preset = getPreset(presetId)
  const customPath = read(workspaceInput).trim()
  const examplePath = `/path/to/${preset.defaultWorkspaceName[lang]}`
  const targetPath = customPath || examplePath

  const recommendArgs = JSON.stringify({ preset: presetId, language: lang })
  const scaffoldArgs = JSON.stringify({
    preset: presetId,
    language: lang,
    workspacePath: targetPath,
    apply: false,
  })
  const proposeArgs = JSON.stringify({
    preset: presetId,
    language: lang,
    workspacePath: targetPath,
    mode: 'offer',
  })

  return (
    <Stack gap="md">
      <Row justify="between" wrap>
        <Heading level={2}>Build your AI team in 4 steps</Heading>
        <Button variant="outline" size="sm" icon="add" onPress={() => set(page, 'tools')}>
          View all 17 MCP tools
        </Button>
      </Row>

      <Box border radius="lg" padding="md" gap="md" background="card">
        <Box direction="row" gap="md" wrap align="end">
          <Box width={240} grow>
            <Select
              label="Team preset"
              options={presetOptions}
              value={presetId}
              onChange={(v) => set(selectedPreset, v as PresetId)}
            />
          </Box>
          <Box width={180} grow>
            <Select
              label="Workspace template language"
              options={langOptions}
              value={lang}
              onChange={(v) => set(selectedLang, v as TemplateLang)}
            />
          </Box>
          <Box width={280} grow>
            <Input
              label="Shared workspace folder (optional)"
              value={read(workspaceInput)}
              placeholder={examplePath}
              maxLength={240}
              onChange={(v) => set(workspaceInput, v)}
            />
          </Box>
        </Box>
        <Text muted>{preset.summary[lang]}</Text>
        <Box direction="row" gap="lg" wrap align="start">
          <Box width={340} grow gap="xs">
            <Text weight="semibold">{`Included roles (${preset.roles.length})`}</Text>
            <Row wrap>
              {preset.roles.map((r) => (
                <Badge key={r.id} tone="accent">
                  {r.name[lang]}
                </Badge>
              ))}
            </Row>
          </Box>
          <Box width={380} grow gap="xs">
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
          </Box>
        </Box>
      </Box>

      <Box direction="row" gap="md" align="stretch" wrap>
        <Box width={380} grow border radius="lg" padding="md" gap="sm" background="card">
          <Row wrap>
            <Badge tone="accent">Step 1</Badge>
            <Text weight="semibold">Scan installed agents & recommend roles</Text>
          </Row>
          <Text muted>
            Calls Orca’s local agent list and matches each role to agents installed on your machine.
          </Text>
          <Code>recommend_team</Code>
          <CodeView code={recommendArgs} language="json" wrap />
        </Box>

        <Box width={380} grow border radius="lg" padding="md" gap="sm" background="card">
          <Row wrap>
            <Badge tone="accent">Step 2</Badge>
            <Text weight="semibold">Preview & create shared workspace</Text>
          </Row>
          <Text muted>
            Dry-run by default (<Code>apply: false</Code>). Creates <Code>AGENTS.md</Code>,{' '}
            <Code>MEMORY.md</Code>, <Code>handoffs/</Code> and <Code>SOUL.md</Code> drafts without
            overwriting existing files.
          </Text>
          <Code>scaffold_team_workspace</Code>
          <CodeView code={scaffoldArgs} language="json" wrap />
        </Box>

        <Box width={380} grow border radius="lg" padding="md" gap="sm" background="card">
          <Row wrap>
            <Badge tone="accent">Step 3</Badge>
            <Text weight="semibold">Propose core bots with Orca cards</Text>
          </Row>
          <Text muted>
            Calls <Code>orca bot create --offer</Code> per role. Nothing is created until you click
            Create bot.
          </Text>
          <Code>propose_team_bots</Code>
          <CodeView code={proposeArgs} language="json" wrap />
        </Box>

        <Box width={380} grow border radius="lg" padding="md" gap="sm" background="card">
          <Row wrap>
            <Badge tone="accent">Step 4</Badge>
            <Text weight="semibold">Install local MCP & optional verification</Text>
          </Row>
          <Text muted>
            Run once from the plugin folder (Orca 1.4.322+ · Node.js 22.16+). Bind one coordinator
            session if you also want SHA-256 acceptance & timeout reconciliation.
          </Text>
          <Code block>node scripts/install.mjs</Code>
          <Row wrap justify="between">
            <Text muted size="xs">
              Verify via <Code>check_environment</Code> & <Code>discover_agents</Code>.
            </Text>
            <Link href={guide}>Setup guide</Link>
          </Row>
        </Box>
      </Box>

      <Callout tone="warning" title="Missing a native session?">
        <Text>
          Use <Code>prepare_handoff</Code> to prepare a verified request, or use{' '}
          <Code>mode: "plan"</Code> in <Code>propose_team_bots</Code> to inspect native commands.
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
    <Stack gap="md">
      <Stack gap="xs">
        <Row justify="between" wrap>
          <Heading>Agent Team Coordinator</Heading>
          <Badge>Local MCP · 17 tools</Badge>
        </Row>
        <Text muted>
          Set up a non-overlapping AI team on top of Orca’s native bots, then track deliveries with
          verifiable handoffs.
        </Text>
      </Stack>
      <Row gap="xs" wrap>
        <Button
          icon="rocket"
          variant={
            current !== 'tools' && current !== 'query' && current !== 'example' ? 'solid' : 'ghost'
          }
          onPress={() => set(page, 'setup')}
        >
          Team setup
        </Button>
        <Button
          icon="wrench"
          variant={current === 'tools' ? 'solid' : 'ghost'}
          onPress={() => set(page, 'tools')}
        >
          What it adds (17)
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
      {current === 'tools' ? (
        <WhatItAdds />
      ) : current === 'query' ? (
        <Query />
      ) : current === 'example' ? (
        <Walkthrough />
      ) : (
        <Setup />
      )}
      <Separator />
      <Text muted size="xs">
        This panel prepares team setup and query payloads offline. Your Orca session runs them.
      </Text>
    </Stack>
  )
}
