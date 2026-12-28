// Offline, opt-in, per-user. Never writes to Orca settings or grants access.
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import {
  readFileSync,
  mkdirSync,
  existsSync,
  realpathSync,
  writeFileSync,
  lstatSync,
} from 'node:fs'
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 16)) throw Error('Node 22.16+ required')
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dir = join(homedir(), '.agent-team-coordinator', 'v0.2.0')
const read = (name) => readFileSync(join(root, 'dist', name))
const bytes = read('server.cjs')
const sha = createHash('sha256').update(bytes).digest('hex')
if (sha !== read('server.sha256').toString().trim()) throw Error('bundle checksum mismatch')
for (const d of [dirname(dir), dir]) {
  if (!existsSync(d)) mkdirSync(d, { mode: 0o700 })
  if (
    realpathSync(d) !== d ||
    !lstatSync(d).isDirectory() ||
    (process.platform !== 'win32' && lstatSync(d).mode & 0o077)
  )
    throw Error('private directory required')
}
const put = (name, content) => {
  const path = join(dir, name)
  if (existsSync(path)) {
    if (lstatSync(path).isSymbolicLink() || !readFileSync(path).equals(content))
      throw Error('will not replace ' + name)
  } else writeFileSync(path, content, { mode: 0o600, flag: 'wx' })
}
put('server.cjs', bytes)
put('THIRD-PARTY.txt', read('THIRD-PARTY.txt'))
const command = process.execPath,
  args = [join(dir, 'server.cjs')]
put(
  'stdio.json',
  Buffer.from(
    JSON.stringify({ mcpServers: { 'agent-team-coordinator': { command, args } } }, null, 2) + '\n',
  ),
)
console.log(JSON.stringify({ sha, dir, command, args, config: join(dir, 'stdio.json') }))
