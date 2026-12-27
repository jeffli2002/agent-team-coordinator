import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { writeFileSync, symlinkSync, linkSync } from 'node:fs'
import { parseAgents, catalog } from '../service/catalog.ts'
import { Ledger } from '../service/store.ts'
import { temp, world, ref, plan, create } from './world.mjs'

const demo = (t) => {
  const w = world(temp(t))
  t.after(w.close)
  return w
}
test('官方目录与本版本扩展分开', () => {
  assert.equal(catalog().filter((a) => a.source === 'docs').length, 42)
  assert.equal(catalog().length, 47)
})
test('result 信封与未知 id', () => {
  const a = [{ id: 'future-011', name: 'Agent 011', default: true }]
  assert.deepEqual(parseAgents({ ok: true, result: { agents: a } }), parseAgents(a))
  assert.equal(parseAgents({ result: a })[0].login, 'unknown')
})
test('发现错误和重复记录不等于空目录', () => {
  for (const x of [{ ok: false, result: [] }, {}, [{ id: 'a' }, { id: 'a' }], [{ id: '--help' }]])
    assert.throws(() => parseAgents(x))
})
for (const agent of ['kimi', 'dsh', 'new-engine'])
  test(agent + ' 采用宿主默认模型，不注入发送身份', (t) => {
    const w = demo(t)
    assert.equal(w.send({ ...plan, agent }).stage, 'sent')
    const argv = w.state.sends[0]
    for (const flag of ['--model', '--effort', '--from', '--dispatch-capability'])
      assert.ok(!argv.includes(flag))
    assert.ok(argv.includes(agent))
    assert.equal(w.run('task_status', { id: ref.id }).proof.model, 'fixture-model')
  })
for (const [name, change, reason] of [
  ['未安装', { installed: false }, /not_installed/],
  ['未登录', { authenticated: false }, /login_required/],
  ['禁用', { enabled: false }, /not_installed/],
  ['部分能力', { channels: ['bot'] }, /channel_unavailable/],
])
  test(name + ' 阻止派单', (t) => {
    const w = demo(t)
    Object.assign(w.state.agents[0], change)
    assert.throws(() => w.send(), reason)
    assert.equal(w.state.sends.length, 0)
  })
test('未授权路由和自选模型被拒绝', (t) => {
  const w = demo(t)
  assert.throws(() => w.request({ ...plan, agent: 'other' }), /route_not_authorized/)
  assert.throws(() => w.request({ ...plan, model: 'joke' }))
  assert.throws(
    () => w.request({ ...plan, channel: 'bot', target: 'bot:foo' }),
    /route_not_authorized/,
  )
})
test('同号重复创建幂等，内容冲突和重复文件被拒绝', (t) => {
  const w = demo(t)
  w.request()
  w.request()
  assert.equal(w.run('task_history', { id: ref.id }).length, 3)
  assert.throws(() => w.run('create_task', { ...create, criteria: '另外一条' }), /id_conflict/)
  assert.throws(() => w.run('create_task', { ...create, id: 'other' }), /artifact_in_use/)
})
test('派单时再次核对授权与安装和摘要', (t) => {
  const w = demo(t)
  const approval = w.request()
  assert.throws(() => w.c.dispatch({ ...ref, approval: '0'.repeat(64) }), /approval_mismatch/)
  w.state.agents.shift()
  assert.throws(() => w.c.dispatch({ ...ref, approval }), /not_installed/)
  assert.equal(w.state.sends.length, 0)
})
test('接收必须来自本轮进度，已发不等于接收', (t) => {
  const w = demo(t)
  w.send()
  w.record().dispatch.progressNote = 'received'
  assert.throws(() => w.run('register_receipt', ref), /receipt_pending/)
  w.receive()
  assert.equal(w.run('register_receipt', ref).stage, 'received')
  assert.throws(() => w.run('register_delivery', ref), /delivery_pending/)
  assert.equal(w.run('task_summary', { id: ref.id }).accepted, false)
})
test('发送超时与进程重启后只对账一次', (t) => {
  const w = demo(t)
  w.state.lost = true
  const approval = w.request()
  assert.equal(w.c.dispatch({ ...ref, approval }).stage, 'unknown')
  w.close()
  assert.throws(() => w.c.dispatch({ ...ref, approval }), /dispatch_locked/)
  assert.equal(w.run('reconcile', ref).stage, 'sent')
  assert.equal(w.run('reconcile', ref).stage, 'sent')
  assert.equal(w.state.sends.length, 1)
})
test('无证据或同标记多次命中保留未知', (t) => {
  const w = demo(t)
  w.state.lost = true
  w.send()
  const task = w.state.tasks.pop()
  assert.throws(() => w.run('reconcile', ref), /exact_task/)
  w.state.tasks.push(task, task)
  assert.throws(() => w.run('reconcile', ref), /exact_task/)
  assert.equal(w.run('task_status', { id: ref.id }).stage, 'unknown')
})
for (const [name, mutate] of [
  ['任务错位', (w) => (w.current().spec = 'fake')],
  ['负责人错位', (w) => (w.record().dispatch.assigneeHandle = 'elsewhere')],
  ['执行引擎不符', (w) => (w.record().projection.provider.id = 'other')],
  ['项目错位', (w) => (w.record().worker.worktreeId = 'elsewhere')],
  ['过期派单', (w) => (w.current().dispatch_id = 'ctx_old')],
  ['伪造报告', (w) => (w.current().result = '{}')],
  ['错误信箱来源', (w) => (w.state.mail[0].from_handle = 'nobody')],
  ['不同轮次', (w) => (w.state.mail[0].payload = '{}')],
])
  test(name + ' 不登记交付', (t) => {
    const w = demo(t)
    w.send()
    w.finish()
    mutate(w)
    assert.throws(() => w.run('register_delivery', ref))
    assert.equal(w.run('task_status', { id: ref.id }).stage, 'sent')
  })
test('拒绝任意路径及 shell 参数', (t) => {
  const w = demo(t)
  for (const artifact of [
    '../foo',
    '/local',
    'outputs/../config',
    'outputs/.env',
    'outputs/sub/a.txt',
    'outputs/x;ls.txt',
  ])
    assert.throws(() => w.run('create_task', { ...create, artifact }))
  assert.throws(() => w.run('task_status', { id: 'a', command: 'ls' }))
  assert.throws(() => w.run('exec', { cmd: 'id' }))
})
for (const [name, link] of [
  ['符号链接', symlinkSync],
  ['硬链接', linkSync],
])
  test(name + ' 不能作为成果', (t) => {
    const w = demo(t)
    w.send()
    w.finish(null)
    const local = join(w.b.project, 'local.txt')
    writeFileSync(local, 'test')
    link(local, join(w.b.project, create.artifact))
    assert.equal(w.run('register_delivery', ref).deficiency, 'unsafe_artifact')
  })
test('成果变更阻断验收', (t) => {
  const w = demo(t)
  w.send()
  w.finish()
  const { digest } = w.run('register_delivery', ref)
  writeFileSync(join(w.b.project, create.artifact), 'different')
  assert.throws(
    () => w.run('accept_task', { ...ref, digest, review: '核对过' }),
    /artifact_changed/,
  )
})
test('失败回执禁止通过，允许同号退回', (t) => {
  const w = demo(t)
  w.send()
  w.finish(null, 'failed')
  assert.equal(w.run('register_delivery', ref).stage, 'failed')
  assert.throws(
    () => w.run('accept_task', { ...ref, digest: '1'.repeat(64), review: 'bad' }),
    /not_delivered/,
  )
  assert.equal(w.run('return_task', { ...ref, reason: '补证据' }).round, 2)
})
test('数据库不得跨绑定复用', (t) => {
  const w = demo(t)
  w.request()
  w.close()
  assert.throws(
    () => new Ledger(join(w.b.project, 'fixture.sqlite'), 'different'),
    /binding_changed/,
  )
})
test('已授权空闲原生终端复用，禁用向终端注入命令', (t) => {
  const w = demo(t),
    p = { ...plan, channel: 'terminal', target: 'term_fake' }
  w.b.grants.push(p)
  w.state.places = []
  assert.throws(() => w.request(p), /terminal_not_verified/)
  w.state.places = [
    {
      kind: 'terminal',
      agent: 'kimi',
      hostId: 'local',
      worktreeId: 'W',
      terminalHandle: 'term_fake',
      state: 'done',
    },
  ]
  w.send(p)
  assert.ok(w.state.sends[0].includes('--terminal'))
  assert.ok(!w.state.sends[0].includes('--agent'))
})
test('Bot 只接受授权目标原线回复，不能仅靠已发', (t) => {
  const w = demo(t),
    p = { ...plan, channel: 'bot', target: 'bot:sample' }
  w.b.grants.push(p)
  w.send(p)
  const m = w.state.mail[0]
  const reply = {
    run_id: w.b.run,
    thread_id: m.id,
    type: 'reply',
    from_handle: p.target,
    to_handle: m.from_handle,
  }
  const body = m.body.match(/ATC-RECEIVED\/[\w./-]+/)[0]
  w.state.mail.push({ ...reply, from_handle: 'bot:other', body })
  assert.throws(() => w.run('register_receipt', ref), /receipt_pending/)
  w.state.mail.push({ ...reply, body })
  assert.equal(w.run('register_receipt', ref).stage, 'received')
  w.state.mail.push({
    ...reply,
    id: 'msg_done',
    body: 'ATC-DELIVERED/' + body.split('/').at(-1) + ' ' + create.artifact,
  })
  writeFileSync(join(w.b.project, create.artifact), 'demo')
  assert.equal(w.run('register_delivery', ref).stage, 'delivered')
})
