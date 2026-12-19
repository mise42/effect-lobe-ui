import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { groups } from './components.mjs'

const { name, version, license, repository, publishConfig, type, exports, peerDependencies } = JSON.parse(
  await readFile('package.json', 'utf8'),
)
const output = resolve('release', version)
const cwd = resolve(output, 'package')
await mkdir(output, { recursive: true })
// Refuse to mix an earlier build or unrelated files into the distribution.
await mkdir(cwd)
for (const file of [
  'README.md', 'LICENSE', 'LICENSE.lobe-ui', 'THIRD_PARTY_NOTICES.md',
  'lib/index.js', 'lib/style.css', 'lib/types/lib/entry.d.ts', 'lib/types/src/index.d.ts',
  ...groups.map(({ dir }) => `lib/types/${dir}/index.d.ts`),
]) {
  const target = resolve(cwd, file)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(file, target)
}
const manifest = { name, version, license, repository, publishConfig, type, exports, peerDependencies }
await writeFile(resolve(cwd, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
execFileSync('npm', ['pack', '--ignore-scripts', '--pack-destination', output, '--silent'], { cwd, stdio: 'inherit' })
