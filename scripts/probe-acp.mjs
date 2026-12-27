// Optional macOS transport check. No login, session/new, prompt, terminal or file RPC.
import { spawn } from 'node:child_process'
import { realpathSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'

const [id, bin] = process.argv.slice(2)
if (process.platform !== 'darwin' || !['kimi', 'dsh'].includes(id) || !bin)
  throw Error('expected kimi|dsh and path')
mkdirSync('.local', { recursive: true })
const dir = realpathSync(mkdtempSync(resolve('.local', 'acp-')))
const exe = realpathSync(bin),
  node = realpathSync(process.execPath)
const allow = id === 'dsh' ? dirname(dirname(exe)) : exe
if (id === 'dsh' && !allow.endsWith('/@deepseek-ai/dsh'))
  throw Error('expected official dsh/lib/bin.js')
const q = JSON.stringify
const policy =
  '(version 1)(allow default)(deny network*)(deny file-write*)' +
  '(deny file-read-data (subpath "/Users"))(allow file-read-data (literal ' +
  q(node) +
  ') (subpath ' +
  q(allow) +
  '))' +
  '(allow file-read-data file-write* (subpath ' +
  q(dir) +
  '))(allow file-write* (literal "/dev/null"))'
const child = spawn(
  '/usr/bin/sandbox-exec',
  ['-p', policy, ...(id === 'dsh' ? [node, exe, '--profile', 'acp'] : [exe, 'acp'])],
  {
    cwd: dir,
    env: { HOME: dir, DSH_HOME: dir + '/.dsh', TMPDIR: dir, PATH: '/usr/bin:/bin' },
    stdio: 'pipe',
  },
)
let result,
  stderr = ''
child.stderr.on('data', (v) => {
  stderr += v.toString().slice(0, 300)
})
child.stdin.on('error', () => {})
const timer = setTimeout(() => child.kill('SIGKILL'), 12000)
createInterface({ input: child.stdout }).on('line', (line) => {
  let x
  try {
    x = JSON.parse(line)
  } catch {
    return
  }
  if (x.id !== 1) return
  result = {
    id,
    version: x.result?.agentInfo?.version,
    protocol: x.result?.protocolVersion,
    capabilities: Object.keys(x.result?.agentCapabilities ?? {}),
    error: x.error?.code,
  }
  child.stdin.end()
  child.kill('SIGTERM')
})
child.on('close', (code) => {
  clearTimeout(timer)
  console.log(JSON.stringify(result || { id, code, reason: stderr.slice(0, 300) }))
  if (result?.protocol !== 1) process.exitCode = 1
  rmSync(dir, { force: true, recursive: true })
})
child.stdin.write(
  JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: 1,
      clientCapabilities: {},
      clientInfo: { name: 'offline-probe', version: '0.1.0' },
    },
  }) + '\n',
)
