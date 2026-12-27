import { readFileSync, writeFileSync, mkdirSync, lstatSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const target = resolve('release', 'agent-team-coordinator-0.1.0')
const files = [
  'orca-plugin.json',
  'LICENSE',
  'README.md',
  'src/panel.tsx',
  'src/panel.check.ts',
  'src/panel.test.tsx',
  'dist/server.cjs',
  'dist/server.sha256',
  'dist/THIRD-PARTY.txt',
  'scripts/install.mjs',
  'scripts/smoke.mjs',
  'docs/COMPATIBILITY.md',
  'docs/NATIVE-TEST.md',
]
if (sha(readFileSync('dist/server.cjs')) !== readFileSync('dist/server.sha256', 'utf8').trim())
  throw Error('rebuild first')
for (const folder of [
  dirname(target),
  target,
  ...['dist', 'src', 'scripts', 'docs'].map((d) => join(target, d)),
]) {
  if (!existsSync(folder)) mkdirSync(folder)
  if (!lstatSync(folder).isDirectory()) throw Error('expected real directory')
}
const hashes = []
for (const file of files) {
  const data = readFileSync(file)
  if (
    !lstatSync(file).isFile() ||
    data.includes(0) ||
    /\/Users\/[^/\s]+\/|orca_session_id:[a-f0-9-]{36}|ctx_[0-9a-f]{12}|task_[0-9a-f]{12}/i.test(
      data.toString(),
    )
  )
    throw Error('review file before packaging ' + file)
  const output = join(target, file)
  if (existsSync(output) && (!lstatSync(output).isFile() || lstatSync(output).nlink !== 1))
    throw Error('unsafe output')
  writeFileSync(output, data)
  hashes.push(sha(data) + '  ' + file)
}
for (const f of readdirSync(target, { recursive: true })) {
  if (!lstatSync(join(target, f)).isDirectory() && !files.includes(f.replaceAll('\\', '/')))
    throw Error('unexpected file ' + f)
}
writeFileSync('release/SHA256SUMS', hashes.join('\n') + '\n')
console.log('release/agent-team-coordinator-0.1.0', files.length, 'files')
