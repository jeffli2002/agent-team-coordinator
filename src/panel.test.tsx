import { assert, mount, test } from 'orca/testing'
import * as panel from './panel'

test('引导包含离线安装和身份检查', async () => {
  const view = await mount(panel)
  assert.ok(view.find({ text: 'node scripts/install.mjs' }))
  assert.ok(view.find({ text: 'check_environment' }))
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})
test('查询参数可切换，清空后不保留上次任务', async () => {
  const view = await mount(panel)
  await view.press({ text: '查询助手' })
  await view.type({ label: '任务编号' }, 'DEMO-01')
  assert.ok(view.find({ text: 'task_status' }))
  await view.select({ label: '要查什么' }, 'task_history')
  assert.ok(view.find({ text: 'task_history' }))
  await view.press({ text: '清空编号' })
  assert.equal(view.find({ text: 'task_history' }), null)
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})
test('非法编号不能生成提示，面板不请求主机权限', async () => {
  const view = await mount(panel)
  await view.press({ text: '查询助手' })
  await view.type({ label: '任务编号' }, '../foo')
  assert.equal(view.find({ text: 'task_status' }), null)
  assert.deepEqual(view.refusals, [])
  await view.press({ text: '首次连接' })
  assert.ok(view.find({ text: 'check_environment' }))
  await view.unmount()
})
