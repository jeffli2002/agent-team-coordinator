import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { world, temp, create, ref, plan } from './world.mjs'
import { toolGroups } from '../src/tool-guide.ts'

const manifest = JSON.parse(readFileSync('orca-plugin.json', 'utf8'))
const entry = manifest.contributes.mcpServers[0]
function environment(home) {
  return { HOME: home, USERPROFILE: home, PATH: process.env.PATH }
}
function install(root) {
  const raw = execFileSync(process.execPath, [resolve('scripts/install.mjs')], {
    env: environment(root),
    cwd: join(root, 'outputs'),
  })
  return JSON.parse(raw)
}
async function connect(t, root, params) {
  const transport = new StdioClientTransport({
    ...params,
    cwd: params.cwd ?? join(root, 'outputs'),
    env: environment(root),
    stderr: 'pipe',
  })
  const client = new Client({ name: 'atc-isolated-test', version: '0.1.0' })
  t.after(() => client.close())
  await client.connect(transport)
  return {
    list: async () => (await client.listTools()).tools.map((a) => a.name),
    close: () => client.close(),
    raw: (name, args) => client.callTool({ name, arguments: args }),
    async call(name, args = {}) {
      const reply = await client.callTool({ name, arguments: args })
      assert.ok(!reply.isError, reply.content[0].text)
      return JSON.parse(reply.content[0].text)
    },
  }
}
test('离线安装幂等、清单原命令异目录直连、未绑定默认拒绝', async (t) => {
  const root = temp(t),
    out = install(root)
  assert.deepEqual(install(root), out)
  const m = await connect(t, root, entry)
  const names = await m.list()
  assert.equal(names.length, 17)
  const listed = toolGroups.flatMap((group) => group.entries.map(([name]) => name))
  assert.deepEqual(listed.sort(), [...names].sort(), 'Sidebar must match the installed MCP server')
  assert.ok(!names.includes('dispatch') && !names.includes('shell'))
  assert.equal((await m.call('check_environment')).identity, 'not_bound')
  assert.equal((await m.call('discover_agents', { catalogOnly: true })).catalog.length, 47)
  const rec = await m.call('recommend_team', { preset: 'personal-ai-team', offline: true })
  assert.equal(rec.roles.length, 5)
  const preview = await m.call('scaffold_team_workspace', {
    workspacePath: join(root, 'preview-team'),
    preset: 'solo-dev-team',
    apply: false,
  })
  assert.equal(preview.applied, false)
  assert.ok(preview.summary.wouldCreate >= 12)
  const botPlan = await m.call('propose_team_bots', {
    preset: 'content-studio',
    availableAgents: ['claude'],
    mode: 'plan',
  })
  assert.equal(botPlan.proposals.length, 4)
  assert.equal((await m.raw('create_task', create)).isError, true)
  assert.equal((await m.raw('dispatch', {})).isError, true)
  const fallback = await m.call('prepare_handoff', {
    tool: 'create_task',
    inputJSON: JSON.stringify(create),
  })
  assert.deepEqual(fallback.input, create)
  assert.equal(fallback.executed, false)
  assert.ok(!existsSync(join(out.dir, 'ledger.sqlite')))
})
test('离线绝对路径配置跨 cwd，缺少原生会话不使用其他身份', async (t) => {
  const root = temp(t),
    out = install(root)
  writeFileSync(
    join(out.dir, 'binding.json'),
    JSON.stringify({
      owner: '00000000-0000-4000-8000-000000000001',
      project: root,
      worktree: 'fake',
      run: 'run_fake',
      cli: join(root, 'nonexistent'),
      grants: [],
    }),
  )
  const config = JSON.parse(readFileSync(out.config, 'utf8'))
  const m = await connect(t, root, config.mcpServers[entry.name])
  assert.equal((await m.call('check_environment')).identity, 'no_orca_context')
  for (const [name, args] of [
    ['discover_agents', {}],
    ['create_task', create],
    ['request_dispatch', ref],
    ['register_delivery', ref],
    ['task_status', { id: ref.id }],
    ['accept_task', { ...ref, digest: 'a'.repeat(64), review: 'ok' }],
  ]) {
    const result = await m.raw(name, args)
    assert.equal(result.isError, true)
    assert.equal(JSON.parse(result.content[0].text).code, 'no_orca_context')
  }
  assert.ok(!existsSync(join(out.dir, 'ledger.sqlite')))
})
test('stdio 端拒绝额外身份、路径及伪造回执字段', async (t) => {
  const root = temp(t)
  install(root)
  const m = await connect(t, root, entry)
  for (const [tool, args] of [
    ['create_task', { ...create, artifact: '../file' }],
    ['register_receipt', { ...ref, from: 'fake' }],
    ['register_delivery', { ...ref, proof: 'fake' }],
    ['plan_task', { ...ref, plan: { ...plan, effort: 'high' } }],
    ['request_dispatch', { ...ref, command: 'ls' }],
    ['constructor', {}],
    ['dispatch', {}],
  ]) {
    assert.ok((await m.raw('prepare_handoff', { tool, inputJSON: JSON.stringify(args) })).isError)
  }
})
for (const agent of ['kimi', 'dsh'])
  test(agent + ' 真实 SDK stdio + 模拟 Orca，退回同号补交、重连验收', async (t) => {
    const root = temp(t),
      task = { id: create.id }
    const start = () =>
      connect(t, root, {
        command: process.execPath,
        args: ['--experimental-transform-types', resolve('test/fixture.mjs')],
        cwd: root,
      })
    let m = await start()
    await m.call('create_task', create)
    await m.call('plan_task', { ...ref, plan: { ...plan, agent } })
    for (let round = 1; round <= 2; round++) {
      const current = { ...task, round }
      const { approval } = await m.call('request_dispatch', current)
      assert.equal((await m.call('request_dispatch', current)).approval, approval)
      await m.close()
      const w = world(root)
      assert.equal(w.c.dispatch({ ...current, approval }).stage, 'sent')
      assert.throws(() => w.c.dispatch({ ...current, approval }), /dispatch_locked/)
      w.receive()
      w.close()
      m = await start()
      assert.equal((await m.call('register_receipt', current)).stage, 'received')
      await m.close()
      w.finish(round === 1 ? '小猫' : '小猫\n小狗')
      m = await start()
      const delivery = await m.call('register_delivery', current)
      assert.equal(delivery.stage, 'delivered')
      assert.equal((await m.call('task_summary', task)).accepted, false)
      if (round === 1) {
        const args = { ...ref, reason: '缺一行' }
        assert.equal((await m.call('return_task', args)).round, 2)
        assert.equal((await m.call('return_task', args)).round, 2)
        assert.equal((await m.call('register_delivery', ref)).ignored, 'late_round')
        assert.ok(
          (await m.raw('accept_task', { ...ref, digest: delivery.digest, review: 'stale' }))
            .isError,
        )
      } else {
        const args = { ...current, digest: delivery.digest, review: '已逐行核对两行' }
        assert.equal((await m.call('accept_task', args)).stage, 'accepted')
        await m.close()
        m = await start()
        const summary = await m.call('task_summary', task)
        assert.equal(summary.currentVerified, true)
        assert.equal(summary.proof.dispatch, 'ctx_2')
        assert.equal(summary.previous, 'ctx_1')
        assert.equal((await m.call('accept_task', args)).stage, 'accepted')
        const events = await m.call('task_history', task)
        assert.equal(events.filter((x) => x.event === 'sent').length, 2)
        assert.equal(events.filter((x) => x.event === 'accepted').length, 1)
        assert.equal(events.filter((x) => x.event === 'returned').length, 1)
        assert.equal(w.state.sends.length, 2)
        assert.ok(w.state.sends[1].includes('dispatch:ctx_1'))
        writeFileSync(join(root, create.artifact), 'changed')
        assert.equal((await m.call('task_summary', task)).currentVerified, false)
      }
    }
  })
