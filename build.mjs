import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, glob, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { groups, values } from './components.mjs'
import { esmDeclaration } from './declarations.mjs'

await rm('lib/types', { recursive: true, force: true })
const tsrs = fileURLToPath(new URL('bin/tsrs', import.meta.resolve('tsrs/package.json')))
execFileSync(process.execPath, [tsrs, '-p', 'tsconfig.lib.json'], { stdio: 'inherit' })
for await (const file of glob('lib/types/**/*.d.ts')) {
  const source = await readFile(file, 'utf8')
  const esm = esmDeclaration(source)
  if (esm !== source) await writeFile(file, esm)
}

const options = { entryPoints: ['src/index.ts'], bundle: true, format: 'esm', metafile: true }
const audit = await build({ ...options, write: false })
const modules = Object.keys(audit.metafile.inputs)
const sources = new Set(['src/index.ts', 'lib/entry.ts'])
for (const { id, dir, stylex } of groups) {
  sources.add(`${dir}/index.ts`)
  if (stylex) sources.add(`lib/styles/${id}.ts`)
}
const unexpected = modules.filter(
  (path) => !sources.has(path) && !/^node_modules\/effect(-table)?\//.test(path),
)
assert.deepEqual(unexpected, [], 'Unexpected library runtime dependencies')
assert.deepEqual(Object.values(audit.metafile.outputs)[0].exports.sort(), values, 'Public JS exports')
console.log(`Checked ${modules.length} modules: library + Effect + effect-table only`)
await build({ ...options, external: ['effect', 'effect-table'], outfile: 'lib/index.js' })
for (const file of ['LICENSE', 'LICENSE.lobe-ui', 'THIRD_PARTY_NOTICES.md']) await copyFile(file, `lib/${file}`)
