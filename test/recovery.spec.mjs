import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renameSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { temp, world, ref, create } from './world.mjs'

function setup(t) {
  const w = world(temp(t))
  t.after(w.close)
  return w
}
for (const [why, prepare] of [
  [
    'report_path_mismatch',
    (w) => {
      w.finish()
      const m = w.state.mail[0]
      m.payload = m.payload.replace('demo.txt', 'else.txt')
    },
  ],
  ['missing_artifact', (w) => w.finish(null)],
])
  test(why + ' 可退回但不能验收', (t) => {
    const w = setup(t)
    w.send()
    prepare(w)
    const a = w.run('register_delivery', ref)
    assert.equal(a.stage, 'failed')
    assert.equal(a.deficiency, why)
    assert.throws(
      () => w.run('accept_task', { ...ref, digest: '0'.repeat(64), review: 'test' }),
      /not_delivered/,
    )
    assert.equal(w.run('return_task', { ...ref, reason: why }).round, 2)
  })
test('补交沿用原文件不会静默通过', (t) => {
  const w = setup(t)
  w.send()
  w.finish()
  w.run('register_delivery', ref)
  w.run('return_task', { ...ref, reason: '追加第三行' })
  const second = { ...ref, round: 2 }
  const { approval } = w.run('request_dispatch', second)
  w.c.dispatch({ ...second, approval })
  w.finish(null)
  assert.equal(w.run('register_delivery', second).deficiency, 'unchanged_resubmission')
})
test('发送前检查输出目录替换', (t) => {
  const w = setup(t),
    approval = w.request(),
    root = w.b.project
  renameSync(join(root, 'outputs'), join(root, 'other'))
  symlinkSync(join(root, 'other'), join(root, 'outputs'), 'dir')
  assert.throws(() => w.c.dispatch({ ...ref, approval }), /unsafe_output_folder/)
  assert.equal(w.state.sends.length, 0)
})
test('发送前检查同名文件抢占', (t) => {
  const w = setup(t),
    approval = w.request()
  writeFileSync(join(w.b.project, create.artifact), 'existing')
  assert.throws(() => w.c.dispatch({ ...ref, approval }), /artifact_exists/)
  assert.equal(w.state.sends.length, 0)
})
test('不同连接只能派发一次', (t) => {
  const w = setup(t),
    approval = w.request(),
    other = world(w.b.project)
  t.after(other.close)
  other.open()
  w.c.dispatch({ ...ref, approval })
  assert.throws(() => other.c.dispatch({ ...ref, approval }), /dispatch_locked/)
  assert.equal(other.state.sends.length, 0)
})
test('无 messageId 时仍需唯一且匹配的具名回执', (t) => {
  const w = setup(t)
  w.send()
  w.finish()
  w.current().result = JSON.stringify({
    provenance: 'worker_report',
    reportedBy: 'dispatch:ctx_1',
    outcome: 'succeeded',
  })
  w.state.mail.push({ ...w.state.mail[0], id: 'dup' })
  assert.throws(() => w.run('register_delivery', ref), /ambiguous/)
  w.state.mail.pop()
  assert.equal(w.run('register_delivery', ref).stage, 'delivered')
})
test('已完结任务缺少 task-list 的 dispatch_id 时回退 dispatch-show 核验', (t) => {
  const w = setup(t)
  w.send()
  w.finish()
  delete w.current().dispatch_id
  delete w.current().assignee_handle
  assert.equal(w.run('register_receipt', ref).stage, 'received')
  assert.equal(w.run('register_delivery', ref).stage, 'delivered')
})
test('重连后丢失身份不得读写', (t) => {
  const w = setup(t)
  w.request()
  w.close()
  w.native.authorize = () => {
    throw Error('denied')
  }
  for (const name of ['task_status', 'task_history', 'task_summary'])
    assert.throws(() => w.run(name, { id: ref.id }), /denied/)
  assert.throws(() => w.run('request_dispatch', ref), /denied/)
})
