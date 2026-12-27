import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import { parseAgents } from './catalog.ts'
import {
  ensure,
  Fault,
  type Binding,
  type Task,
  type Plan,
  type Native,
  type Observation,
  type Proof,
} from './types.ts'

export type Call = (args: string[], stdin?: string) => any
export class Uncertain extends Fault {
  constructor(readonly request?: string) {
    super('outcome_unknown')
  }
}
export function cliCall(cli: string, project: string): Call {
  ensure(isAbsolute(cli) && isAbsolute(project), 'absolute_path_required')
  return (args, input) => {
    const env = { ...process.env }
    // Do not let a PATH wrapper redirect the pinned executable. Identity is inherited as-is.
    delete env.ORCA_CLI_COMMAND
    const out = spawnSync(cli, [...args, '--environment', 'local', '--json'], {
      env,
      cwd: project,
      input,
      encoding: 'utf8',
      shell: false,
      timeout: input ? 95000 : 15000,
      maxBuffer: 4 * 1024 * 1024,
    })
    let raw
    try {
      raw = JSON.parse(out.stdout)
    } catch {
      throw new Fault('orca_unavailable')
    }
    if (raw?.ok !== true || out.status !== 0 || !raw.result) {
      const request = raw?.error?.data?.orchestrationRequestId ?? raw?.result?.mutation?.requestId
      if (input)
        throw new Uncertain(
          typeof request === 'string' && /^[\w-]+$/.test(request) ? request : undefined,
        )
      throw new Fault(
        'orca_' + (/^[a-z_]+$/.test(raw?.error?.code) ? raw.error.code : 'invalid_result'),
      )
    }
    return raw.result
  }
}

export function workspace(call: Call, project: string) {
  const w = call(['worktree', 'show', '--worktree', 'path:' + project]).worktree
  ensure(
    w?.id &&
      w.hostId === 'local' &&
      w.path === project &&
      realpathSync(project) === project &&
      !w.isArchived,
    'wrong_workspace_or_host',
  )
  return w.id as string
}
const full = (verb: string, ...more: string[]) => ['orchestration', verb, ...more, '--full']
function nativeRef(v: unknown): string {
  ensure(typeof v === 'string' && /^[A-Za-z0-9][\w:.-]{0,180}$/.test(v), 'missing_native_id')
  return v
}
function parseObject(raw: unknown) {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  return raw
}
export function ack(t: Task) {
  return 'ATC-RECEIVED/' + t.id + '/' + t.round + '/' + t.key
}
export function label(t: Task) {
  return 'ATC/' + t.id + '/' + t.round + '/' + t.key
}

export class Orca implements Native {
  constructor(
    readonly b: Binding,
    private call: Call = cliCall(b.cli, b.project),
  ) {}
  authorize() {
    const e = process.env
    ensure(
      e.ORCA_AGENT_SESSION_ID &&
        (e.ORCA_AGENT_SESSION_SPAWN_TOKEN || e.ORCA_AGENT_SESSION_TOOL_TOKEN),
      'no_orca_context',
    )
    ensure(e.ORCA_AGENT_SESSION_ID === this.b.owner, 'not_coordinator')
    // No caller flags. Orca must authenticate its own current Run, even after reconnect.
    const r = this.call(full('run-current')).run
    ensure(r?.id === this.b.run && !r.legacy, 'wrong_native_run')
    ensure(workspace(this.call, this.b.project) === this.b.worktree, 'workspace_changed')
  }
  agents() {
    return parseAgents(this.call(['agent', 'installed', '--worktree', 'id:' + this.b.worktree]))
  }
  preflight(p: Plan) {
    ensure(
      this.b.grants.some(
        (g) => g.agent === p.agent && g.channel === p.channel && g.target === p.target,
      ),
      'route_not_authorized',
    )
    const candidate = this.agents().find((a) => a.id === p.agent)
    ensure(candidate?.installed, 'not_installed_or_disabled')
    ensure(candidate.login !== 'required', 'login_required')
    ensure(
      candidate.available === 'candidate' &&
        (!candidate.channels || candidate.channels.includes(p.channel)),
      'channel_unavailable',
    )
    if (p.channel === 'terminal') {
      const places = this.call(['agent', 'list', '--worktree', 'id:' + this.b.worktree]).agents
      ensure(
        places?.some(
          (a: any) =>
            a.agent === p.agent &&
            a.kind === 'terminal' &&
            a.hostId === 'local' &&
            a.worktreeId === this.b.worktree &&
            a.terminalHandle === p.target &&
            a.state === 'done' &&
            !a.sleeping,
        ),
        'terminal_not_verified_idle',
      )
    }
  }
  send(t: Task, brief: string): Proof {
    const p = t.plan!
    const run = ['--run', this.b.run]
    let result
    if (p.channel === 'bot') {
      result = this.call(
        full(
          'send',
          ...run,
          '--to',
          p.target!,
          '--type',
          'handoff',
          '--subject',
          label(t),
          '--body-file',
          '-',
        ),
        brief,
      )
      const m = result.message
      ensure(
        m?.to_handle === p.target && m.subject === label(t) && m.run_id === this.b.run,
        'bot_message_mismatch',
      )
      return { run: this.b.run, message: nativeRef(m.id), reporter: p.target, mode: 'bot' }
    }
    const item = p.item ? ['--item', String(p.item)] : []
    if (t.previous) {
      result = this.call(
        full(
          'send',
          '--to',
          'dispatch:' + t.previous,
          '--type',
          'dispatch',
          '--subject',
          label(t),
          '--body-file',
          '-',
          ...item,
        ),
        brief,
      )
      ensure(result.followUpOf === t.previous, 'wrong_follow_up')
    } else {
      const route =
        p.channel === 'terminal'
          ? ['--terminal', p.target!]
          : ['--agent', p.agent, '--worktree', 'id:' + this.b.worktree]
      result = this.call(
        full(
          'worker-start',
          ...run,
          ...route,
          ...item,
          '--task-title',
          label(t),
          '--spec-file',
          '-',
        ),
        brief,
      )
    }
    const task = nativeRef(result.taskId),
      dispatch = nativeRef(result.dispatchId)
    const proof = { run: this.b.run, task, dispatch, request: result.mutation?.requestId }
    // Even a ready receipt is checked against durable state. A lost response never schedules a retry.
    try {
      return this.observe({ ...t, proof }, brief).proof
    } catch (error) {
      if (proof.request) throw new Uncertain(nativeRef(proof.request))
      throw error
    }
  }
  observe(t: Task, brief: string): Observation {
    if (t.plan!.channel === 'bot') return this.botObservation(t, brief)
    const prior = t.proof
    if (prior?.request && !prior.dispatch)
      this.call(full('request-show', '--request', prior.request))
    const tasks = this.call(full('task-list', '--run', this.b.run)).tasks
    const matches = tasks.filter(
      (x: any) =>
        x.run_id === this.b.run && (prior?.task ? x.id === prior.task : x.spec?.includes(label(t))),
    )
    ensure(matches.length === 1, 'reconcile_exact_task_required')
    const task = matches[0]
    ensure(
      typeof task.spec === 'string' && task.spec.includes(brief) && task.spec.includes(label(t)),
      'native_brief_mismatch',
    )
    const taskId = nativeRef(task.id)
    let taskDispatch = task.dispatch_id
    let taskAssignee = task.assignee_handle
    if (!taskDispatch || !taskAssignee) {
      const ds = this.call(full('dispatch-show', '--task', taskId)).dispatch
      ensure(ds?.task_id === taskId && ds?.run_id === this.b.run, 'unverified_dispatch')
      taskDispatch ??= ds.id
      taskAssignee ??= ds.assignee_handle
    }
    const dispatch = nativeRef(taskDispatch)
    ensure(!prior?.dispatch || prior.dispatch === dispatch, 'dispatch_changed')
    const {
      worker: w,
      dispatch: d,
      projection: v,
    } = this.call(full('worker-show', '--dispatch', dispatch))
    ensure(
      d?.runId === this.b.run &&
        d.id === dispatch &&
        d.taskId === taskId &&
        w?.dispatchId === dispatch &&
        w.worktreeId === this.b.worktree &&
        d.hostScope?.kind === 'local' &&
        (!t.previous || d.followUpOf === t.previous) &&
        !d.creatorDispatchId,
      'unverified_dispatch',
    )
    const reporter = nativeRef(d.assigneeHandle)
    ensure(
      reporter === taskAssignee &&
        (!prior?.reporter || prior.reporter === reporter) &&
        (v?.provider?.id ?? w.startOptions?.agent) === t.plan!.agent,
      'wrong_executor',
    )
    const proof: Proof = {
      ...prior,
      run: this.b.run,
      task: taskId,
      dispatch,
      reporter,
      mode: w.startOptions?.mode?.mode,
      model: v?.provider?.model ?? undefined,
    }
    const sent =
      w.state === 'ready' ||
      w.effects?.some((e: any) => e.kind === 'dispatch_input' && e.state === 'accepted')
    const received = d.progressNote === ack(t)
    if (task.status !== 'completed' && task.status !== 'failed') {
      ensure(sent, 'await_native_evidence')
      return { sent: true, received, proof }
    }
    const report = parseObject(task.result)
    const outcome = task.status === 'completed' ? 'succeeded' : 'failed'
    ensure(
      d.status === task.status &&
        report?.provenance === 'worker_report' &&
        report.outcome === outcome,
      'unsettled_worker_report',
    )
    const legal = [reporter, 'dispatch:' + dispatch, dispatch]
    if (typeof d.processIncarnation === 'string' && d.processIncarnation.startsWith('structured:'))
      legal.push('orca_session_id:' + d.processIncarnation.slice(11))
    const reports = this.inbox().filter((m: any) => {
      if (report.messageId) return m.id === report.messageId
      const payload = parseObject(m.payload)
      return (
        m.type === 'worker_done' &&
        report.reportedBy === m.from_handle &&
        payload?.dispatchId === dispatch &&
        payload?.taskId === taskId
      )
    })
    ensure(reports.length === 1, 'ambiguous_or_missing_worker_mail')
    const mail = reports[0],
      message = nativeRef(mail.id)
    ensure(!prior?.message || prior.message === message, 'receipt_changed')
    const payload = parseObject(mail?.payload)
    ensure(
      mail?.type === 'worker_done' &&
        legal.includes(mail.from_handle) &&
        mail.run_id === this.b.run &&
        payload?.dispatchId === dispatch &&
        payload.taskId === taskId &&
        payload.outcome === outcome,
      'unverified_worker_mail',
    )
    return {
      sent: true,
      received: true,
      settlement: outcome,
      reportPath: payload.reportPath,
      proof: { ...proof, message, provenance: 'worker_report' },
    }
  }
  private inbox() {
    return this.call(full('inbox', '--terminal', 'run:' + this.b.run, '--limit', '100')).messages
  }
  private botObservation(t: Task, brief: string): Observation {
    const target = t.plan!.target
    const messages = this.call(full('inbox', '--run', this.b.run, '--limit', '100')).messages
    const outbound = messages.filter(
      (m: any) =>
        m.type === 'handoff' &&
        m.to_handle === target &&
        m.run_id === this.b.run &&
        m.subject === label(t) &&
        m.body === brief &&
        (m.from_handle === 'run:' + this.b.run ||
          m.from_handle === 'orca_session_id:' + this.b.owner),
    )
    ensure(outbound.length === 1, 'bot_receipt_required')
    const message = nativeRef(outbound[0].id)
    ensure(!t.proof?.message || t.proof.message === message, 'bot_thread_changed')
    const replies = messages.filter(
      (m: any) =>
        m.run_id === this.b.run &&
        m.thread_id === message &&
        m.from_handle === target &&
        m.to_handle === outbound[0].from_handle &&
        m.type === 'reply',
    )
    const done = replies.filter((m: any) => m.body === 'ATC-DELIVERED/' + t.key + ' ' + t.artifact)
    ensure(done.length <= 1, 'ambiguous_reply')
    const received = replies.some((m: any) => m.body === ack(t))
    return {
      sent: true,
      received,
      proof: {
        run: this.b.run,
        message,
        mode: 'bot',
        reporter: target,
        reply: done.length ? nativeRef(done[0].id) : undefined,
        provenance: done.length ? 'bot_reply' : undefined,
      },
      settlement: received && done.length ? 'succeeded' : undefined,
      reportPath: t.artifact,
    }
  }
}
