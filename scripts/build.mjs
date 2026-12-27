import { build } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const { metafile } = await build({
  entryPoints: ['service/main.ts'],
  platform: 'node',
  target: 'node22.16',
  format: 'cjs',
  bundle: true,
  outfile: 'dist/server.cjs',
  legalComments: 'inline',
  metafile: true,
})
const roots = new Set()
for (const file of Object.keys(metafile.inputs)) {
  const m = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)
  if (m) roots.add(m[1])
}
const notices = []
for (const root of [...roots].sort()) {
  const pkg = JSON.parse(readFileSync(root + '/package.json', 'utf8'))
  const license = readdirSync(root).find((f) => /^licen[sc]e(\.(md|txt))?$/i.test(f))
  if (!license) throw Error('missing notice ' + root)
  notices.push(
    pkg.name +
      ' ' +
      pkg.version +
      ' (' +
      pkg.license +
      ')\n' +
      readFileSync(root + '/' + license, 'utf8'),
  )
}
writeFileSync('dist/THIRD-PARTY.txt', notices.join('\n\n'))
writeFileSync(
  'dist/server.sha256',
  createHash('sha256').update(readFileSync('dist/server.cjs')).digest('hex') + '\n',
)
