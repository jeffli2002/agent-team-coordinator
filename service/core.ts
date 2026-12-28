import { randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
} from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { Ledger } from './store.ts'
import { ack, label, Uncertain } from './orca.ts'
import {
  artifact,
  assignment,
  ensure,
  Fault,
  hash,
  id,
  line,
  marker,
  safeError,
  type Native,
  type Task,
} from './types.ts'
import { catalog } from './catalog.ts'
import {
  runProposeTeamBots,
  runRecommendTeam,
  runScaffoldTeamWorkspace,
  teamSchemas,
} from './team.ts'

const round = z.number().int().min(1).max(999)
const ref = { id, round }
export const tools = {
  recommend_team: [
    'Scan installed Orca agents and recommend a non-overlapping multi-bot team blueprint (3 presets, EN/ZH)',
    teamSchemas.recommend_team,
  ],
  scaffold_team_workspace: [
    'Preview (default) or create shared AGENTS.md, MEMORY.md, tasks/index.md, handoffs/, outputs/ and SOUL.md drafts without overwriting existing files',
    teamSchemas.scaffold_team_workspace,
  ],
  propose_team_bots: [
    'Build or launch native Orca bot-creation approval cards (orca bot create --offer) for your core roles',
    teamSchemas.propose_team_bots,
  ],
  check_environment: ['检查身份与本机环境，不返回凭据', z.strictObject({})],
  discover_agents: [
    '查询官方目录和授权工作区的动态发现结果',
    z.strictObject({ catalogOnly: z.boolean().default(false) }),
  ],
  create_task: [
    '在已绑定的项目里创建同号任务，成果路径限 outputs/ 下单个文件',
    z.strictObject({ id, objective: line, criteria: line, artifact }),
  ],
  plan_task: [
    '指定责任角色和执行通道，使用执行端默认模型',
    z.strictObject({ ...ref, plan: assignment }),
  ],
  request_dispatch: ['冻结派单请求，返回供总助理核验的摘要，不发送', z.strictObject(ref)],
  task_status: ['查询当前轮次与原生证据索引', z.strictObject({ id })],
  reconcile: ['只读核对原生派发证据，不重发', z.strictObject(ref)],
  register_receipt: ['从原生记录核实接收，不接受自述', z.strictObject(ref)],
  register_delivery: ['核对原生交付与项目成果摘要', z.strictObject(ref)],
  return_task: ['退回补交，同一任务进入下一轮', z.strictObject({ ...ref, reason: line })],
  accept_task: [
    '总助理按验收标准复核后确认，必须匹配成果摘要',
    z.strictObject({ ...ref, digest: marker, review: line }),
  ],
  task_summary: ['生成包含验收结论与缺口的摘要', z.strictObject({ id })],
  task_history: [
    '按序号取最多 100 条事件，after 为上次末条序号',
    z.strictObject({ id, after: z.number().int().nonnegative().default(0) }),
  ],
} as const
export type Name = keyof typeof tools
const dispatchSchema = z.strictObject({ ...ref, approval: marker })
export function brief(t: Task) {
  const p = t.plan!
  return [
    label(t),
    '仅限授权项目和以下任务，不得外发、改配置、另派或额外付费。',
    '负责人角色 ' + p.role,
    '任务 ' + t.objective,
    '标准 ' + t.criteria,
    '仅交付 ' + t.artifact,
    ...(t.feedback ? ['补交原因 ' + t.feedback] : []),
    p.channel === 'bot'
      ? '请通过原消息的 orchestration reply 两次回复，接收正文为 ' +
        ack(t) +
        '，交付正文为 ATC-DELIVERED/' +
        t.key +
        ' ' +
        t.artifact
      : '先用 orca orchestration task-update --note ' +
        ack(t) +
        ' 登记接收。完成时按本轮原生指引发送一次 worker_done，成功时附 --report-path ' +
        t.artifact +
        ' 。',
  ].join('\n')
}
export function approval(t: Task) {
  return hash(JSON.stringify([t.plan, brief(t), t.previous]))
}
function view(t: Task) {
  const { key, ...rest } = t
  return {
    ...rest,
    ...(t.stage === 'requested'
      ? { approval: approval(t), handoff: 'native_dispatch_required' }
      : {}),
  }
}
function outputLocation(project: string, relative: string, exclusive = false) {
  const parent = join(project, 'outputs')
  const folder = lstatSync(parent, { throwIfNoEntry: false })
  if (folder)
    ensure(folder.isDirectory() && realpathSync(parent) === parent, 'unsafe_output_folder')
  const path = join(project, artifact.parse(relative))
  const st = lstatSync(path, { throwIfNoEntry: false })
  ensure(!exclusive || !st, 'artifact_exists')
  if (st) ensure(st.isFile() && st.nlink === 1 && realpathSync(path) === path, 'unsafe_artifact')
  return path
}
function artifactDigest(project: string, t: Task): string {
  const path = outputLocation(project, t.artifact)
  ensure(existsSync(path), 'missing_artifact')
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const st = fstatSync(fd)
    ensure(
      st.isFile() && st.nlink === 1 && st.size > 0 && st.size <= 8 * 1024 * 1024,
      'unsafe_artifact',
    )
    const digest = hash(readFileSync(fd))
    const end = fstatSync(fd)
    ensure(
      st.mtimeMs === end.mtimeMs && st.size === end.size && realpathSync(path) === path,
      'artifact_changed',
    )
    return digest
  } finally {
    closeSync(fd)
  }
}
type Context = { native: Native; project: string; open: () => Ledger }
export class Coordinator {
  constructor(readonly context?: Context) {}
  private owner() {
    ensure(this.context, 'not_bound')
    this.context.native.authorize()
    return this.context
  }
  run(name: Name, input: unknown): unknown {
    ensure(Object.hasOwn(tools, name), 'unknown_tool')
    const x: any = tools[name][1].parse(input)
    if (name === 'recommend_team') return runRecommendTeam(x)
    if (name === 'scaffold_team_workspace') return runScaffoldTeamWorkspace(x)
    if (name === 'propose_team_bots') return runProposeTeamBots(x)
    if (name === 'check_environment') {
      let identity = 'verified'
      try {
        this.owner()
      } catch (e) {
        identity = safeError(e)
      }
      return {
        version: '0.2.0',
        node: process.version,
        identity,
        send: 'native_bridge_only',
        host: 'local',
        fallback:
          'Use native bridge call with the same tool and input. Never supply identity flags.',
      }
    }
    if (name === 'discover_agents' && x.catalogOnly) return { catalog: catalog(), live: false }
    const { native, project, open } = this.owner()
    if (name === 'discover_agents')
      return { catalog: catalog(), host: 'local', live: true, agents: native.agents() }
    const db = open()
    if (name === 'task_history') return db.events(x.id, x.after)
    if (name === 'task_status') return view(db.get(x.id))
    if (name === 'task_summary') {
      const t = db.get(x.id)
      let artifactStatus = 'not_checked'
      if (t.digest) {
        try {
          artifactStatus = artifactDigest(project, t) === t.digest ? 'matches' : 'changed'
        } catch (e) {
          artifactStatus = safeError(e)
        }
      }
      return {
        ...view(t),
        artifactStatus,
        accepted: t.stage === 'accepted',
        currentVerified: t.stage === 'accepted' && artifactStatus === 'matches',
        waitingFor: {
          draft: 'plan',
          planned: 'dispatch_request',
          requested: 'native_dispatch',
          unknown: 'reconciliation_only',
          sent: 'receipt',
          received: 'delivery',
          delivered: 'coordinator_review',
          failed: 'correction',
          accepted: 'none',
        }[t.stage],
      }
    }
    if (name === 'create_task')
      return db.transaction(() => {
        const old = db.load(x.id)
        if (old) {
          ensure(
            old.objective === x.objective &&
              old.criteria === x.criteria &&
              old.artifact === x.artifact,
            'id_conflict',
          )
          return view(old)
        }
        outputLocation(project, x.artifact, true)
        const t: Task = { ...x, stage: 'draft', round: 1, key: randomUUID() }
        return view(db.save(t, 'created'))
      })
    if (name === 'reconcile' || name === 'register_receipt' || name === 'register_delivery') {
      const t = db.get(x.id)
      if (x.round < t.round) return { ignored: 'late_round', round: t.round }
      ensure(x.round === t.round, 'round_mismatch')
      if (
        ['accepted', 'failed', 'delivered'].includes(t.stage) ||
        (t.stage === 'received' && name !== 'register_delivery')
      )
        return view(t)
      ensure(['unknown', 'sent', 'received'].includes(t.stage), 'not_sent')
      const obs = native.observe(t, brief(t))
      return db.transaction(() => {
        const now = db.get(t.id)
        if (now.key !== t.key || now.stage !== t.stage) return view(now)
        if (now.stage === 'unknown') {
          ensure(obs.sent, 'outcome_unknown')
          now.proof = obs.proof
          now.stage = 'sent'
          db.save(now, 'reconciled', obs.proof)
        }
        if (name === 'reconcile') return view(now)
        ensure(obs.received, 'receipt_pending')
        if (now.stage === 'sent') {
          now.stage = 'received'
          now.proof = obs.proof
          db.save(now, 'received', obs.proof)
        }
        if (name === 'register_receipt') return view(now)
        ensure(obs.settlement, 'delivery_pending')
        now.proof = obs.proof
        if (obs.settlement === 'failed') {
          now.stage = 'failed'
          return view(db.save(now, 'worker_failed', obs.proof))
        }
        try {
          ensure(obs.reportPath === now.artifact, 'report_path_mismatch')
          const digest = artifactDigest(project, now)
          ensure(digest !== now.priorDigest, 'unchanged_resubmission')
          now.digest = digest
        } catch (error) {
          // A settled worker with an unusable artifact needs correction, never acceptance.
          now.stage = 'failed'
          now.deficiency = safeError(error)
          return view(db.save(now, 'incomplete_delivery', { ...obs.proof, reason: now.deficiency }))
        }
        now.stage = 'delivered'
        return view(
          db.save(now, 'delivered', { ...obs.proof, digest: now.digest, artifact: now.artifact }),
        )
      })
    }
    return db.transaction(() => {
      const t = db.get(x.id)
      if (name === 'return_task' && t.round === x.round + 1 && t.feedback === x.reason)
        return view(t)
      ensure(t.round === x.round, 'round_mismatch')
      switch (name) {
        case 'plan_task':
          if (t.plan && JSON.stringify(t.plan) === JSON.stringify(x.plan)) return view(t)
          ensure(t.stage === 'draft' || (t.stage === 'planned' && t.round === 1), 'plan_locked')
          native.preflight(x.plan)
          t.plan = x.plan
          t.stage = 'planned'
          return view(db.save(t, 'planned', x.plan))
        case 'request_dispatch':
          if (t.stage === 'requested') return view(t)
          ensure(t.stage === 'planned', 'dispatch_locked')
          t.stage = 'requested'
          return view(db.save(t, 'requested', { approval: approval(t) }))
        case 'return_task':
          ensure(
            (t.stage === 'delivered' || t.stage === 'failed') && t.round < 999,
            'not_reviewable',
          )
          db.save(t, 'returned', { reason: x.reason, digest: t.digest, proof: t.proof })
          t.previous = t.proof?.dispatch
          t.priorDigest = t.digest ?? t.priorDigest
          t.round++
          t.key = randomUUID()
          t.feedback = x.reason
          t.stage = 'planned'
          delete t.proof
          delete t.digest
          delete t.deficiency
          return view(db.save(t, 'resubmission_planned', { previous: t.previous }))
        case 'accept_task':
          if (t.stage === 'accepted' && x.digest === t.digest && x.review === t.review)
            return view(t)
          ensure(t.stage === 'delivered', 'not_delivered')
          ensure(
            t.digest === x.digest && artifactDigest(project, t) === x.digest,
            'artifact_changed',
          )
          t.review = x.review
          t.stage = 'accepted'
          return view(db.save(t, 'accepted', { review: t.review, digest: t.digest }))
        default:
          throw new Fault('unknown_tool')
      }
    })
  }

  // This operation is intentionally absent from the MCP registry.
  dispatch(input: unknown) {
    const { native, open, project } = this.owner()
    const x = dispatchSchema.parse(input),
      db = open()
    const t = db.transaction(() => {
      const t = db.get(x.id)
      ensure(t.round === x.round && t.stage === 'requested', 'dispatch_locked')
      ensure(x.approval === approval(t), 'approval_mismatch')
      outputLocation(project, t.artifact, t.round === 1)
      native.preflight(t.plan!)
      t.stage = 'unknown'
      return db.save(t, 'sending', { approval: x.approval })
    })
    // Commit the fence before I/O. A crash from here on is recoverable only by observation.
    try {
      const proof = native.send(t, brief(t))
      return db.transaction(() => {
        const now = db.get(t.id)
        if (now.key !== t.key || now.stage !== 'unknown') return view(now)
        now.proof = proof
        now.stage = 'sent'
        return view(db.save(now, 'sent', proof))
      })
    } catch (e) {
      return db.transaction(() => {
        const now = db.get(t.id)
        if (now.key !== t.key || now.stage !== 'unknown') return view(now)
        if (e instanceof Uncertain && e.request) now.proof = { request: e.request }
        db.save(now, 'uncertain', { code: safeError(e), request: now.proof?.request })
        return { ...view(now), warning: 'reconcile_only', reason: safeError(e) }
      })
    }
  }
}
