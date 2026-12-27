import { assert, mount, test } from 'orca/testing'
import * as panel from './panel'
import { toolGroups } from './tool-guide'

test('English guide explains both contributions, installation and identity checks', async () => {
  const view = await mount(panel)
  assert.ok(view.find({ text: 'Agent Team Coordinator' }))
  assert.ok(view.find({ text: 'What it adds' }))
  assert.ok(view.find({ text: '14 tools' }))
  assert.ok(view.find({ text: 'node scripts/install.mjs' }))
  assert.ok(view.find({ text: 'check_environment' }))
  assert.ok(view.find({ text: 'discover_agents' }))
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})

test('the setup page expands all 14 MCP tools under What it adds by default and can toggle them offline', async () => {
  const view = await mount(panel)
  const names = new Set<string>()
  for (const group of toolGroups) {
    assert.ok(view.find({ text: group.title }))
    for (const [name, purpose] of group.entries) {
      assert.ok(view.find({ text: name }))
      assert.ok(view.find({ text: purpose }))
      names.add(name)
    }
  }
  assert.equal(names.size, 14)
  assert.equal(names.has('dispatch'), false)
  assert.ok(view.find({ text: 'Hide tool list' }))
  await view.press({ text: 'Hide tool list' })
  assert.equal(view.find({ text: 'register_receipt' }), null)
  assert.ok(view.find({ text: 'Show tool list' }))
  await view.press({ text: 'Show tool list' })
  assert.ok(view.find({ text: 'register_receipt' }))
  assert.deepEqual(view.refusals, [])
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})

test('a query can change tools and clears its arguments with the ID', async () => {
  const view = await mount(panel)
  await view.press({ text: 'Task query' })
  await view.type({ label: 'Task ID' }, 'REPORT-01')
  assert.ok(view.find({ text: 'task_status' }))
  await view.select({ label: 'Question' }, 'task_history')
  assert.ok(view.find({ text: 'task_history' }))
  await view.press({ text: 'Clear ID' })
  assert.equal(view.find({ text: 'task_history' }), null)
  assert.equal(view.valueOf({ label: 'Task ID' }), '')
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})

test('invalid IDs produce no request and switching tabs uses no host permission', async () => {
  const view = await mount(panel)
  await view.press({ text: 'Task query' })
  await view.type({ label: 'Task ID' }, '../foo')
  assert.equal(view.find({ text: 'task_status' }), null)
  assert.deepEqual(view.refusals, [])
  await view.press({ text: 'Setup' })
  assert.ok(view.find({ text: 'check_environment' }))
  await view.unmount()
})

test('the labeled example prepares a summary query without storing the user’s ID', async () => {
  const view = await mount(panel)
  await view.press({ text: 'Example' })
  assert.ok(view.find({ text: 'Illustrative data only' }))
  assert.ok(view.find({ text: 'Round 2' }))
  await view.press({ text: 'Prepare example query' })
  assert.equal(view.valueOf({ label: 'Task ID' }), 'DEMO-01')
  assert.ok(view.find({ text: 'task_summary' }))
  await view.press({ text: 'Clear ID' })
  await view.type({ label: 'Task ID' }, 'USER-ID')
  assert.equal(JSON.stringify(view.persisted).includes('USER-ID'), false)
  await view.press({ text: 'Use example ID' })
  assert.equal(view.valueOf({ label: 'Task ID' }), 'DEMO-01')
  assert.deepEqual(view.refusals, [])
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.warnings, [])
  await view.unmount()
})
