import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import ts from 'typescript'

// Check unexported modules and type imports before tree shaking.
function runtime(file, text) {
  assert.doesNotMatch(text, /(?:\.\.\/|\b)demo\/|example\.com|['"](?:@lobehub\/ui|react)|\bfetch\s*\(|XMLHttpRequest|lobe-form-(?:submit|success|field)/, `${file}: sample or non-native runtime`)
  if (file.endsWith('.css')) return
  for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
    assert.match(fileName, /^(?:effect(?:-table)?(?:\/|$)|\.\.?\/)/, `${file}: unexpected dependency ${fileName}`)
    if (file.startsWith('src/') && fileName.startsWith('.')) {
      assert.match(join(dirname(file), fileName), /^(?:src\/|lib\/(?:entry$|styles\/))/, `${file}: outside library`)
    }
  }
}

function demo(file, text) {
  assert.doesNotMatch(text, /\.\.\/(?:src|lib)\/|['"]\.\.\/index(?:\.ts)?['"]|['"]effect-lobe-ui\/(?!style\.css['"])/i, `${file}: private import`)
  if (!/\.tsx?$/.test(file)) return
  for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
    assert(!fileName.startsWith('/'), `${file}: outside demo`)
    if (fileName.startsWith('.')) {
      assert.match(join(dirname(file), fileName), /^(?:demo|src\/[^/]+\/demo)\//, `${file}: outside demo`)
    }
  }
}

export function audit(file) {
  if (/\.(?:tsx?|css|js)$/.test(file)) runtime(file, readFileSync(file, 'utf8'))
}

for (const file of globSync(['src/**/*.*', 'lib/types/**/*.ts', 'lib/index.js', 'lib/style.css'])) {
  if (!file.includes('/demo/')) audit(file)
}
for (const file of globSync(['demo/**/*.*', 'src/*/demo/**/*.*', 'src/*/demo.html', '*.html', 'vite.config.mjs'])) {
  if (!file.endsWith('.webm')) demo(file, readFileSync(file, 'utf8'))
}

runtime('fixture.ts', "import { Effect } from 'effect'")
demo('fixture.ts', "import 'effect-lobe-ui/style.css'")
demo('src/example/demo/main.ts', "import '../../../demo/launch'")
assert.throws(() => runtime('src/example/index.ts', "import '../../app/store'"), /outside library/)
assert.throws(() => demo('src/example/demo/main.ts', "import '../helper'"), /outside demo/)
assert.throws(() => demo('demo/main.ts', "import '/src/example'"), /outside demo/)
assert.throws(() => runtime('fixture.ts', "import type { X } from 'unlisted-package'"), /unexpected dependency/)
assert.throws(() => runtime('fixture.ts', "import '../demo/example'"), /sample or non-native/)
assert.throws(() => runtime('fixture.ts', "fetch('/example')"), /sample or non-native/)
for (const path of ['../src/example', '../lib/entry', '../index.ts', 'effect-lobe-ui/internal']) {
  assert.throws(() => demo('fixture.ts', `import '${path}'`), /private import/)
}
