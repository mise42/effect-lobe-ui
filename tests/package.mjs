import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import ts from 'typescript'
import { audit } from './boundary.mjs'

import { groups, types, values } from '../components.mjs'
import { esmDeclaration } from '../declarations.mjs'

const declarations = [
  'lib/types/src/index.d.ts',
  'lib/types/lib/entry.d.ts',
  ...groups.map(({ dir }) => `lib/types/${dir}/index.d.ts`),
]
const peers = { effect: '4.2.1', 'effect-table': '0.3.0' }
const install = ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--strict-peer-deps']
const json = async (path) => JSON.parse(await readFile(path, 'utf8'))

const scratch = resolve('test-results/tmp')
await mkdir(scratch, { recursive: true })
const workspace = await mkdtemp(`${scratch}/package-`)
const cwd = `${workspace}/app`
const compiler = `${workspace}/compiler`
const options = { cwd, stdio: 'inherit' }
const ui = `${cwd}/node_modules/effect-lobe-ui`
try {
  await mkdir(cwd)
  if (process.argv[2]) await copyFile(process.argv[2], `${cwd}/package.tgz`)
  else execFileSync('npm', ['pack', '--pack-destination', cwd, '--silent'], { stdio: 'inherit' })
  const [archive] = await readdir(cwd)
  const files = execFileSync('tar', ['-tzf', archive], { cwd, encoding: 'utf8' }).trim().split('\n')
  assert.deepEqual(
    files.sort(),
    [
      'package.json',
      'README.md',
      'LICENSE',
      'LICENSE.lobe-ui',
      'THIRD_PARTY_NOTICES.md',
      'lib/index.js',
      'lib/style.css',
      ...declarations,
    ]
      .map((path) => `package/${path}`)
      .sort(),
  )
  await writeFile(
    `${cwd}/package.json`,
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: { ...peers, 'effect-lobe-ui': `file:./${archive}` },
    }),
  )
  execFileSync('npm', [...install, '--prefix', cwd, '--omit=dev'], options)
  const lock = await json(`${cwd}/package-lock.json`)
  assert.deepEqual(Object.keys(lock.packages).sort(), [
    '',
    'node_modules/effect',
    'node_modules/effect-lobe-ui',
    'node_modules/effect-table',
  ])

  const manifest = await json(`${ui}/package.json`)
  const source = await json("package.json")
  if (process.argv[2]) {
    const { name, version, license, repository, publishConfig, type, exports, peerDependencies } = source
    assert.deepEqual(manifest, { name, version, license, repository, publishConfig, type, exports, peerDependencies })
  } else assert.deepEqual(manifest.devDependencies, source.devDependencies)
  assert.equal(manifest.license, 'MIT')
  for (const file of ['LICENSE', 'LICENSE.lobe-ui', 'THIRD_PARTY_NOTICES.md']) {
    assert.deepEqual(await readFile(ui + '/' + file), await readFile(file))
  }
  for (const path of files) audit(`${ui}/${path.slice('package/'.length)}`)
  assert.deepEqual(manifest.exports, {
    '.': { types: './lib/types/src/index.d.ts', import: './lib/index.js' },
    './style.css': './lib/style.css',
  })
  assert.deepEqual(manifest.dependencies ?? {}, {})
  assert.deepEqual(manifest.optionalDependencies ?? {}, {})
  assert.deepEqual(manifest.peerDependencies, { effect: '~4.2.1', 'effect-table': '0.3.0' })
  for (const [name, version] of Object.entries(peers)) {
    assert.equal(source.devDependencies[name], version)
    assert(!manifest.peerDependenciesMeta?.[name]?.optional)
    const installed = await json(`${cwd}/node_modules/${name}/package.json`)
    assert.equal(installed.version, version)
    if (name === 'effect-table') assert.equal(installed.peerDependencies.effect, '~4.2.1')
  }

  // Scratch is inside the checkout. Forbid reading the repository's node_modules, even on misses.
  execFileSync(
    process.execPath,
    [
      '--permission',
      '--allow-fs-read=.',
      '--experimental-import-meta-resolve',
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict'
      import * as ui from 'effect-lobe-ui'
      assert.deepEqual(Object.keys(ui).sort(), ${JSON.stringify(values)})
      const entry = import.meta.resolve('effect-lobe-ui')
      const table = import.meta.resolve('effect-table/effect-ui')
      for (const name of ['effect', 'effect/ui/html', 'effect-table', 'effect-table/effect-ui']) {
        assert.equal(import.meta.resolve(name, entry), import.meta.resolve(name))
      }
      assert.equal(import.meta.resolve('effect', table), import.meta.resolve('effect'))
    `,
    ],
    options,
  )

  const consumer = `${cwd}/consumer.ts`
  await copyFile('tests/consumer.ts', consumer)
  // Keep the native compiler outside the production install and its ancestor directories.
  execFileSync('npm', [...install, '--prefix', compiler, 'typescript@7.1.2'], options)
  const tsgo = `${compiler}/node_modules/.bin/tsc`
  assert.equal(execFileSync(tsgo, ['--version'], { cwd, encoding: 'utf8' }).trim(), 'Version 7.1.2')
  // Check the sources independently, then compare what consumers actually installed.
  execFileSync(tsgo, ['--noEmit', '-p', 'tsconfig.json'], { stdio: 'inherit' })
  const reference = `${workspace}/reference`
  execFileSync(tsgo, ['-p', 'tsconfig.lib.json', '--outDir', `${reference}/lib/types`], { stdio: 'inherit' })
  for (const path of declarations) {
    const expected = esmDeclaration(await readFile(`${reference}/${path}`, 'utf8'))
    assert.equal(await readFile(`${ui}/${path}`, 'utf8'), expected, `TS 7.1.2 declaration mismatch: ${path}`)
  }

  const sources = execFileSync(
    tsgo,
    [
      '--ignoreConfig',
      '--noEmit',
      '--module',
      'ESNext',
      '--moduleResolution',
      'Bundler',
      '--strict',
      '--exactOptionalPropertyTypes',
      '--noUncheckedIndexedAccess',
      '--verbatimModuleSyntax',
      '--target',
      'ES2022',
      '--listFiles',
      'consumer.ts',
    ],
    { cwd, encoding: 'utf8' },
  )
  for (const path of sources.trim().split('\n')) {
    assert(path.startsWith(`${cwd}/`) || path.startsWith(`${compiler}/`), `TS 7 escaped: ${path}`)
  }

  assert.equal(ts.versionMajorMinor, '5.9')
  // Check our declarations too. A blanket skipLibCheck would hide broken ESM re-exports;
  // checking Effect 4.2.1 itself hits TS2589 in its Component.d.ts on TypeScript 5.9.
  for (const [module, moduleResolution] of [
    [ts.ModuleKind.NodeNext, ts.ModuleResolutionKind.NodeNext],
    [ts.ModuleKind.ESNext, ts.ModuleResolutionKind.Bundler],
  ]) {
    const program = ts.createProgram([consumer], {
      module,
      moduleResolution,
      target: ts.ScriptTarget.ES2022,
      strict: true,
      types: [],
      noEmit: true,
    })
    for (const file of program.getSourceFiles()) {
      assert(
        program.isSourceFileDefaultLibrary(file) || file.fileName.startsWith(`${cwd}/`),
        `TS 5 escaped: ${file.fileName}`,
      )
    }
    const checked = [consumer, ...declarations.map((path) => `${ui}/${path}`)].map((path) => {
      const file = program.getSourceFile(path)
      assert(file, `Missing declaration or consumer: ${path}`)
      return file
    })
    const diagnostics = checked.flatMap((file) => ts.getPreEmitDiagnostics(program, file))
    assert.equal(
      diagnostics.length,
      0,
      ts.formatDiagnostics(diagnostics, ts.createCompilerHost(program.getCompilerOptions())),
    )
    const checker = program.getTypeChecker()
    const entry = checker.getSymbolAtLocation(program.getSourceFile(`${ui}/lib/types/src/index.d.ts`))
    const names = checker.getExportsOfModule(entry).map((symbol) => symbol.name)
    assert.deepEqual(names.sort(), [...values, ...types].sort())
  }
  const result = await build({
    absWorkingDir: cwd,
    stdin: { contents: `import 'effect-lobe-ui/style.css'; export * from './consumer.ts'`, resolveDir: cwd },
    bundle: true,
    write: false,
    metafile: true,
    outdir: 'out',
  })
  for (const path of Object.keys(result.metafile.inputs)) {
    assert.match(path, /^(<stdin>$|consumer\.ts$|node_modules\/(effect|effect-table|effect-lobe-ui)\/)/)
  }
  assert(result.metafile.inputs['node_modules/effect-lobe-ui/lib/style.css'])
  assert(result.outputFiles.some((file) => file.path.endsWith('.css') && file.contents.length > 0))
  console.log('Tarball passed TS 5.9 NodeNext/Bundler, TS 7.1.2 strict Bundler, peer, ESM and CSS checks')
} finally {
  await rm(workspace, { recursive: true, force: true })
}
