import { z } from 'zod'
import { createHash } from 'node:crypto'

export class Fault extends Error {}
export function ensure(value: unknown, code: string): asserts value {
  if (!value) throw new Fault(code)
}
export function safeError(e: unknown) {
  return e instanceof Fault
    ? e.message
    : e instanceof z.ZodError
      ? 'invalid_input'
      : 'local_io_or_protocol_error'
}
export const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
export const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/)
export const agentId = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.:+/-]{0,95}$/)
export const marker = z.string().regex(/^[0-9a-f]{64}$/)
export const line = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .regex(/^[^\p{Cc}\p{Cf}]+$/u)
export const artifact = z
  .string()
  .regex(/^outputs\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,90}\.(md|txt|json|csv)$/)
export const assignment = z
  .strictObject({
    agent: agentId,
    role: line.max(64),
    channel: z.enum(['worker', 'bot', 'terminal']).default('worker'),
    target: z
      .string()
      .regex(/^(bot:[\w-]{1,80}|term_[\w-]{1,120})$/)
      .optional(),
    item: z.number().int().positive().optional(),
  })
  .superRefine((v, c) => {
    if (
      v.channel === 'worker'
        ? v.target !== undefined
        : !v.target?.startsWith(v.channel === 'bot' ? 'bot:' : 'term_')
    ) {
      c.addIssue({ code: 'custom', message: 'channel_target_mismatch' })
    }
    if (v.item && v.channel === 'bot') c.addIssue({ code: 'custom', message: 'invalid_item' })
  })
export type Plan = z.infer<typeof assignment>
export const binding = z.strictObject({
  project: line,
  worktree: line,
  cli: line,
  owner: z.string().uuid(),
  run: z.string().regex(/^run_[a-zA-Z0-9_-]{1,100}$/),
  grants: z
    .array(
      z.strictObject({
        agent: agentId,
        channel: z.enum(['worker', 'bot', 'terminal']),
        target: assignment.shape.target,
      }),
    )
    .max(100),
})
export type Binding = z.infer<typeof binding>
export type Stage =
  | 'draft'
  | 'planned'
  | 'requested'
  | 'unknown'
  | 'sent'
  | 'received'
  | 'delivered'
  | 'failed'
  | 'accepted'
export type Proof = {
  run?: string
  task?: string
  dispatch?: string
  reporter?: string
  message?: string
  reply?: string
  mode?: string
  model?: string
  provenance?: string
  request?: string
}
export type Task = {
  id: string
  objective: string
  criteria: string
  artifact: string
  round: number
  stage: Stage
  plan?: Plan
  feedback?: string
  key: string
  previous?: string
  proof?: Proof
  digest?: string
  review?: string
  priorDigest?: string
  deficiency?: string
}
export interface Native {
  authorize(): void
  agents(): Agent[]
  preflight(plan: Plan): void
  send(t: Task, brief: string): Proof
  observe(t: Task, brief: string): Observation
}
export type Observation = {
  proof: Proof
  sent: boolean
  received: boolean
  settlement?: 'succeeded' | 'failed'
  reportPath?: string
}
export type Agent = {
  id: string
  name: string
  default: boolean
  installed: boolean
  login: 'unknown' | 'required' | 'authenticated'
  available: 'candidate' | 'blocked'
  channels?: string[]
}
// No CLI, ACP or HTTP execution registered by default.
export interface ExternalAdapter {
  readonly kind: 'cli' | 'acp' | 'api'
  discover(): Promise<Agent[]>
  dispatch(task: Readonly<Task>): Promise<Proof>
  reconcile(proof: Readonly<Proof>): Promise<Observation>
}
