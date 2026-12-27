import { existsSync, readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { Coordinator, type Name } from './core.ts'
import { binding, ensure, hash, safeError } from './types.ts'
import { Orca, cliCall, workspace } from './orca.ts'
import { Ledger } from './store.ts'
import { serve } from './mcp.ts'
import { catalog } from './catalog.ts'

const base = join(homedir(), '.agent-team-coordinator', 'v0.1.0')
const config = join(base, 'binding.json'),
  file = join(base, 'ledger.sqlite')
function input(s: string) {
  const raw = s === '-' ? readFileSync(0, 'utf8') : s
  ensure(raw && raw.length <= 16384, 'invalid_input')
  return JSON.parse(raw)
}
function profile() {
  if (!existsSync(config)) return new Coordinator()
  ensure(realpathSync(base) === base && !lstatSync(config).isSymbolicLink(), 'unsafe_binding')
  const b = binding.parse(JSON.parse(readFileSync(config, 'utf8')))
  let db: Ledger
  return new Coordinator({
    native: new Orca(b),
    project: b.project,
    open: () => {
      if (existsSync(file))
        ensure(realpathSync(file) === file && lstatSync(file).nlink === 1, 'unsafe_ledger')
      return (db ??= new Ledger(file, hash(JSON.stringify(b))))
    },
  })
}
async function main() {
  process.umask(0o077)
  const [op, ...args] = process.argv.slice(2)
  if (op === 'probe') {
    ensure(args.length === 2, 'usage_probe_cli_project')
    const [cli, project] = args,
      call = cliCall(cli, project)
    const worktree = workspace(call, project)
    const native = new Orca({ cli, project, worktree, owner: '', run: '', grants: [] }, call)
    return { catalog: catalog().length, host: 'local', agents: native.agents() }
  }
  if (op === 'bind') {
    ensure(args.length === 1 && existsSync(base) && realpathSync(base) === base, 'install_first')
    ensure(!existsSync(config) && !existsSync(file), 'already_bound')
    const x = input(args[0])
    const b = binding.parse({ ...x, worktree: 'pending' })
    const call = cliCall(b.cli, b.project)
    b.worktree = workspace(call, b.project)
    const native = new Orca(b, call)
    native.authorize()
    writeFileSync(config, JSON.stringify(b), { mode: 0o600, flag: 'wx' })
    return { bound: true, host: 'local', grants: b.grants.length }
  }
  const c = profile()
  if (!op) return serve(c)
  if (op === 'call' && args.length === 2) return c.run(args[0] as Name, input(args[1]))
  if (op === 'dispatch' && args.length === 1) return c.dispatch(input(args[0]))
  throw new Error('invalid_cli')
}
main()
  .then((result) => {
    if (result !== undefined) console.log(JSON.stringify(result))
  })
  .catch((e) => {
    console.error(JSON.stringify({ code: safeError(e) }))
    process.exitCode = 1
  })
