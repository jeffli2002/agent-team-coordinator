import { readFileSync, writeFileSync, mkdirSync, lstatSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const manifest = JSON.parse(readFileSync('orca-plugin.json', 'utf8'))
const name = 'agent-team-coordinator'
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
if (
  manifest.id !== name ||
  manifest.version !== pkg.version ||
  !/^\d+\.\d+\.\d+$/.test(manifest.version)
)
  throw Error('check plugin ID and release version')
const target = resolve('release', name + '-' + manifest.version)
const images = [manifest.cover, ...manifest.screenshots].map(({ path, alt, caption }, i) => {
  if (!/^screenshots\/[a-z0-9-]+\.(png|jpg)$/.test(path) || !alt?.trim() || (i && !caption?.trim()))
    throw Error('check image name, alt text and caption')
  return path
})
if (images.length < 2 || images.length > 7 || new Set(images).size !== images.length)
  throw Error('expected a cover and 1–6 unique screenshots')
if (!lstatSync('screenshots').isDirectory()) throw Error('expected a real screenshots directory')
const files = [
  'orca-plugin.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  ...images,
  'src/panel.tsx',
  'src/tool-guide.ts',
  'src/team-presets.ts',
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
  ...['dist', 'src', 'scripts', 'docs', 'screenshots'].map((d) => join(target, d)),
]) {
  if (!existsSync(folder)) mkdirSync(folder)
  if (!lstatSync(folder).isDirectory()) throw Error('expected real directory')
}
const hashes = []
let totalBytes = 0
for (const file of files) {
  if (!lstatSync(file).isFile()) throw Error('expected a regular file ' + file)
  const data = readFileSync(file)
  if (images.includes(file)) {
    // Only the manifest's declared images may contain binary data. Orca validates dimensions.
    const isPng = file.endsWith('.png')
    const signature = isPng ? '89504e470d0a1a0a' : 'ffd8ff'
    const maxKB = file === manifest.cover.path ? 1024 : 1536
    totalBytes += data.length
    if (
      data.toString('hex', 0, signature.length / 2) !== signature ||
      data.length > maxKB * 1024 ||
      totalBytes > 8 * 1024 * 1024
    )
      throw Error('check image format and size ' + file)
  } else if (data.includes(0)) throw Error('unexpected binary ' + file)
  if (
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
console.log('release/' + name + '-' + manifest.version, files.length, 'files')
