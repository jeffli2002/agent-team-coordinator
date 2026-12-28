// No npm install required. Use only the packaged files, isolated HOME and another cwd.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, mkdirSync, realpathSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const root = dirname(dirname(fileURLToPath(import.meta.url)))
mkdirSync('.local', { recursive: true })
const home = realpathSync(mkdtempSync(resolve('.local', 'smoke home ')))
const cwd = join(home, 'separate workspace')
mkdirSync(cwd)
const opts = {
  env: { HOME: home, USERPROFILE: home, PATH: process.env.PATH },
  encoding: 'utf8',
  timeout: 15000,
  stdio: ['pipe', 'pipe', 'pipe'],
  cwd,
}
const inputs =
  [
    {
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'offline-smoke', version: '1' },
      },
    },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list', params: {} },
    { id: 3, method: 'tools/call', params: { name: 'check_environment', arguments: {} } },
    {
      id: 4,
      method: 'tools/call',
      params: { name: 'discover_agents', arguments: { catalogOnly: true } },
    },
    { id: 5, method: 'tools/call', params: { name: 'task_status', arguments: { id: 'demo' } } },
    {
      id: 6,
      method: 'tools/call',
      params: { name: 'recommend_team', arguments: { preset: 'personal-ai-team', offline: true } },
    },
  ]
    .map((row) => JSON.stringify({ jsonrpc: '2.0', ...row }))
    .join('\n') + '\n'
try {
  const install = JSON.parse(
    execFileSync(process.execPath, [join(root, 'scripts/install.mjs')], opts),
  )
  const manifest = JSON.parse(readFileSync(join(root, 'orca-plugin.json'), 'utf8'))
  const entry = manifest.contributes.mcpServers[0]
  const config = JSON.parse(readFileSync(install.config, 'utf8')).mcpServers[entry.name]
  for (const [source, s] of [
    ['manifest', entry],
    ['absolute', config],
  ]) {
    const out = execFileSync(s.command, s.args, { ...opts, input: inputs })
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
    const reply = (id) => out.find((x) => x.id === id).result
    assert.equal(reply(1).serverInfo.name, entry.name)
    assert.equal(reply(2).tools.length, 17)
    assert.equal(JSON.parse(reply(3).content[0].text).identity, 'not_bound')
    assert.equal(JSON.parse(reply(4).content[0].text).catalog.length, 47)
    assert.equal(reply(5).isError, true)
    assert.equal(JSON.parse(reply(6).content[0].text).roles.length, 5)
    console.log(JSON.stringify({ source, tools: 17, denied: true, sha: install.sha, ok: true }))
  }
} finally {
  rmSync(home, { recursive: true, force: true })
}
