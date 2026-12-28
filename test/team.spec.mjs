import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { temp } from './world.mjs'
import { Coordinator } from '../service/core.ts'

test('recommend_team covers all 3 presets in EN and ZH-CN and matches available agents', () => {
  const c = new Coordinator()
  const personal = c.run('recommend_team', {
    preset: 'personal-ai-team',
    language: 'en',
    availableAgents: ['codex', 'gemini', 'antigravity'],
  })
  assert.equal(personal.preset, 'personal-ai-team')
  assert.equal(personal.roles.length, 5)
  assert.equal(personal.domains.length, 4)
  assert.equal(personal.roles.find((r) => r.id === 'coordinator').agent, 'antigravity')
  assert.equal(personal.roles.find((r) => r.id === 'developer').agent, 'codex')
  assert.equal(personal.roles.find((r) => r.id === 'researcher').agent, 'gemini')

  const soloZh = c.run('recommend_team', {
    preset: 'solo-dev-team',
    language: 'zh-CN',
    availableAgents: ['kimi'],
  })
  assert.equal(soloZh.roles.length, 4)
  assert.equal(soloZh.roles[0].name, '总助理')
  assert.equal(soloZh.roles[0].agent, 'kimi')
  assert.equal(soloZh.domains[0].dir, '10-需求与架构')

  const contentOffline = c.run('recommend_team', {
    preset: 'content-studio',
    language: 'en',
    offline: true,
  })
  assert.equal(contentOffline.live, false)
  assert.equal(contentOffline.roles.length, 4)
  assert.equal(contentOffline.availablePresets.length, 3)
})

test('scaffold_team_workspace previews by default, applies cleanly, and never overwrites existing files', (t) => {
  const c = new Coordinator()
  const root = temp(t)
  const ws = join(root, 'my-ai-team')

  const preview = c.run('scaffold_team_workspace', {
    workspacePath: ws,
    preset: 'personal-ai-team',
    language: 'en',
    availableAgents: ['claude', 'codex', 'gemini'],
  })
  assert.equal(preview.applied, false)
  assert.equal(preview.summary.created, 0)
  assert.ok(preview.summary.wouldCreate >= 15)
  assert.equal(existsSync(ws), false)

  const applied = c.run('scaffold_team_workspace', {
    workspacePath: ws,
    preset: 'personal-ai-team',
    language: 'en',
    availableAgents: ['claude', 'codex', 'gemini'],
    apply: true,
  })
  assert.equal(applied.applied, true)
  assert.equal(applied.summary.created, preview.summary.wouldCreate)
  assert.equal(applied.summary.skippedExisting, 0)
  assert.ok(existsSync(join(ws, 'AGENTS.md')))
  assert.ok(existsSync(join(ws, 'MEMORY.md')))
  assert.ok(existsSync(join(ws, 'tasks/index.md')))
  assert.ok(existsSync(join(ws, 'handoffs/TEMPLATE.md')))
  assert.ok(existsSync(join(ws, 'roles/coordinator/SOUL.md')))
  assert.ok(existsSync(join(ws, '10-projects/README.md')))

  // Mutate AGENTS.md and re-run apply=true: must preserve custom content.
  writeFileSync(join(ws, 'AGENTS.md'), '# Custom Owner Charter\n')
  const rerun = c.run('scaffold_team_workspace', {
    workspacePath: ws,
    preset: 'personal-ai-team',
    language: 'en',
    apply: true,
  })
  assert.equal(rerun.summary.created, 0)
  assert.equal(rerun.summary.skippedExisting, applied.summary.created)
  assert.equal(readFileSync(join(ws, 'AGENTS.md'), 'utf8'), '# Custom Owner Charter\n')
})

test('scaffold_team_workspace supports zh-CN templates and custom roles/domains', (t) => {
  const c = new Coordinator()
  const root = temp(t)
  const ws = join(root, 'zh-studio')
  const out = c.run('scaffold_team_workspace', {
    workspacePath: ws,
    preset: 'content-studio',
    language: 'zh-CN',
    teamName: '测试内容工作室',
    roles: [
      {
        id: 'lead',
        name: '主编总控',
        agent: 'claude',
        purpose: '统筹选题与定稿把关。',
        owns: '选题总表与最终审校。',
        never: '未经确认不直接发布。',
      },
    ],
    domains: [{ dir: '10-专题', title: '专题栏目', summary: '按主题归档选题与成稿。' }],
    apply: true,
  })
  assert.equal(out.summary.created, 9)
  assert.ok(readFileSync(join(ws, 'AGENTS.md'), 'utf8').includes('主编总控'))
  assert.ok(readFileSync(join(ws, 'roles/lead/SOUL.md'), 'utf8').includes('主编总控'))
  assert.ok(existsSync(join(ws, '10-专题/README.md')))
})

test('scaffold_team_workspace rejects dangerous paths, traversal, and symlink targets', (t) => {
  const c = new Coordinator()
  const root = temp(t)
  const realDir = join(root, 'real')
  const linkDir = join(root, 'linked')
  mkdirSync(realDir)
  symlinkSync(realDir, linkDir)

  for (const bad of [
    'relative/path',
    root + '/../escape',
    '/',
    homedir(),
    join(homedir(), '.orca', 'sub'),
    join(homedir(), '.ssh', 'sub'),
    join(homedir(), '.agent-team-coordinator', 'sub'),
    linkDir,
    join(linkDir, 'child'),
  ]) {
    assert.throws(
      () => c.run('scaffold_team_workspace', { workspacePath: bad, apply: false }),
      /absolute_workspace_path_required|unsafe_workspace_path/,
      'Expected rejection for ' + bad,
    )
  }
})

test('propose_team_bots builds exact native orca bot create --offer plans and guards offer mode', (t) => {
  const c = new Coordinator()
  const root = temp(t)
  const ws = join(root, 'team-folder')

  const plan = c.run('propose_team_bots', {
    preset: 'solo-dev-team',
    language: 'en',
    availableAgents: ['codex', 'claude'],
    roleIds: ['coordinator', 'developer'],
    workspacePath: ws,
    mode: 'plan',
  })
  assert.equal(plan.mode, 'plan')
  assert.equal(plan.offered, false)
  assert.equal(plan.proposals.length, 2)
  assert.deepEqual(plan.proposals[0].argv.slice(0, 4), ['bot', 'create', '--offer', '--name'])
  assert.ok(plan.proposals[0].argv.includes('--worktree'))
  assert.ok(plan.proposals[0].command.includes('orca bot create --offer'))
  assert.equal(plan.proposals[1].agent, 'codex')

  const savedSession = process.env.ORCA_AGENT_SESSION_ID
  const savedToken = process.env.ORCA_AGENT_SESSION_TOOL_TOKEN
  const savedSpawn = process.env.ORCA_AGENT_SESSION_SPAWN_TOKEN
  delete process.env.ORCA_AGENT_SESSION_ID
  delete process.env.ORCA_AGENT_SESSION_TOOL_TOKEN
  delete process.env.ORCA_AGENT_SESSION_SPAWN_TOKEN
  try {
    assert.throws(
      () =>
        c.run('propose_team_bots', {
          preset: 'solo-dev-team',
          mode: 'offer',
        }),
      /no_orca_context/,
    )
  } finally {
    if (savedSession !== undefined) process.env.ORCA_AGENT_SESSION_ID = savedSession
    if (savedToken !== undefined) process.env.ORCA_AGENT_SESSION_TOOL_TOKEN = savedToken
    if (savedSpawn !== undefined) process.env.ORCA_AGENT_SESSION_SPAWN_TOKEN = savedSpawn
  }
})
