// In-memory Orca protocol double. Never shipped and never executes or invokes an agent.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { Coordinator } from '../service/core.ts'
import { Ledger } from '../service/store.ts'
import { Orca, Uncertain } from '../service/orca.ts'

export function temp(t) {
  mkdirSync('.local', { recursive: true })
  const dir = mkdtempSync(resolve('.local', 'isolated home '))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  mkdirSync(join(dir, 'outputs'))
  return dir
}
export const create = {
  id: 'DEMO-01',
  objective: '写两行虚构动物名',
  criteria: '每行一个，恰好两行',
  artifact: 'outputs/demo.txt',
}
export const ref = { id: create.id, round: 1 }
export const plan = { role: '校对', agent: 'kimi' }
export function world(root) {
  const snapshot = join(root, 'fixture.json')
  const state = existsSync(snapshot)
    ? JSON.parse(readFileSync(snapshot, 'utf8'))
    : {
        sends: [],
        tasks: [],
        records: {},
        mail: [],
        agents: [{ id: 'kimi' }, { id: 'dsh' }, { id: 'new-engine' }],
      }
  const flush = () => writeFileSync(snapshot, JSON.stringify(state))
  const b = {
    project: root,
    worktree: 'W',
    run: 'run_demo',
    grants: state.agents.map(({ id: agent }) => ({ agent, channel: 'worker' })),
  }
  const call = (args, input) => {
    const value = (k) => args[args.indexOf(k) + 1]
    const is = (k) => args.includes(k)
    switch (args[1]) {
      case 'installed':
        return { agents: state.agents }
      case 'list':
        return { agents: state.places }
      case 'worker-start':
      case 'send': {
        state.sends.push(args)
        const n = state.sends.length,
          taskId = 'task_' + n,
          dispatchId = 'ctx_' + n
        const assignee = 'term_' + n
        const followUpOf = is('--to') ? value('--to').slice(9) : null
        if (is('--to') && value('--to').startsWith('bot:')) {
          const message = {
            id: 'msg_' + n,
            type: 'handoff',
            from_handle: 'run:' + b.run,
            to_handle: value('--to'),
            run_id: b.run,
            subject: value('--subject'),
            body: input,
          }
          state.mail.push(message)
          return { message }
        }
        const provider = is('--agent')
          ? value('--agent')
          : is('--terminal')
            ? 'kimi'
            : state.records[followUpOf].projection.provider.id
        state.tasks.push({
          id: taskId,
          dispatch_id: dispatchId,
          run_id: b.run,
          status: 'dispatched',
          spec: input,
          assignee_handle: assignee,
        })
        state.records[dispatchId] = {
          dispatch: {
            id: dispatchId,
            taskId,
            runId: b.run,
            hostScope: { kind: 'local' },
            assigneeHandle: assignee,
            status: 'dispatched',
            followUpOf,
          },
          worker: {
            dispatchId,
            state: 'ready',
            stage: 'input_accepted',
            worktreeId: b.worktree,
            startOptions: { agent: provider, mode: { mode: 'structured' } },
          },
          projection: { provider: { id: provider, model: 'fixture-model' } },
        }
        flush()
        if (state.lost) throw new Uncertain('req_01')
        return { taskId, dispatchId, followUpOf }
      }
      case 'task-list':
        return { tasks: state.tasks }
      case 'dispatch-show': {
        const rec = Object.values(state.records).find((r) => r.dispatch.taskId === value('--task'))
        return {
          dispatch: rec
            ? {
                id: rec.dispatch.id,
                run_id: rec.dispatch.runId,
                task_id: rec.dispatch.taskId,
                assignee_handle: rec.dispatch.assigneeHandle,
              }
            : null,
        }
      }
      case 'worker-show':
        return state.records[value('--dispatch')]
      case 'inbox':
        return { messages: state.mail }
      case 'request-show':
        return { status: 'completed' }
      default:
        throw Error('Unexpected operation ' + args.join(' '))
    }
  }
  const native = new Orca(b, call)
  // Isolated adapter only. No session tokens or ORCA_* impersonation.
  native.authorize = () => {}
  let db
  const open = () => (db ??= new Ledger(join(root, 'fixture.sqlite'), 'demo'))
  function close() {
    db?.close()
    db = undefined
  }
  const c = new Coordinator({ project: root, native, open })
  const run = (name, arg) => c.run(name, arg)
  const current = () => state.tasks.at(-1)
  const record = () => state.records[current().dispatch_id]
  function request(p = plan) {
    run('create_task', create)
    run('plan_task', { ...ref, plan: p })
    return run('request_dispatch', ref).approval
  }
  function send(p = plan) {
    return c.dispatch({ ...ref, approval: request(p) })
  }
  function receive() {
    record().dispatch.progressNote = current().spec.match(/ATC-RECEIVED\/[\w./-]+/)[0]
    flush()
  }
  function finish(text = '猫\n狗', outcome = 'succeeded') {
    const task = current(),
      d = record().dispatch,
      messageId = 'msg_' + d.id
    d.status = task.status = outcome === 'succeeded' ? 'completed' : 'failed'
    task.result = JSON.stringify({ provenance: 'worker_report', messageId, outcome })
    state.mail.push({
      id: messageId,
      type: 'worker_done',
      run_id: b.run,
      from_handle: 'dispatch:' + d.id,
      payload: JSON.stringify({
        outcome,
        taskId: task.id,
        dispatchId: d.id,
        reportPath: create.artifact,
      }),
    })
    if (text) writeFileSync(join(root, create.artifact), text)
    flush()
  }
  return {
    c,
    b,
    state,
    native,
    run,
    request,
    send,
    receive,
    finish,
    close,
    flush,
    current,
    record,
    open,
  }
}
