import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'

// An unregistered entry must not silently disappear from the build.
for (const path of globSync('src/*/index.ts')) {
  assert(existsSync(path.replace(/index.ts$/, 'component.json')), `${path}: missing component.json`)
}
const names = new Set()
export const groups = globSync('src/*/component.json').sort().map((file) => {
  const id = file.split('/')[1]
  assert.match(id, /^[a-z][a-z0-9-]*$/)
  assert.notEqual(id, 'index', 'Reserved for the lab homepage')
  const dir = `src/${id}`
  const { title, exports: values, types = [], order = 1000, upstream = {}, ...unknown } =
    JSON.parse(readFileSync(file, 'utf8'))
  assert.deepEqual(Object.keys(unknown), [], file)
  assert(typeof title === 'string' && title.trim() && !/[<>&|\r\n]/.test(title), file)
  assert(Number.isSafeInteger(order) && Array.isArray(values) && values.length && Array.isArray(types), file)
  for (const name of [...values, ...types]) {
    assert.match(name, /^[A-Za-z][A-Za-z0-9]*$/)
    assert(!names.has(name), `${file}: duplicate public name ${name}`)
    names.add(name)
  }
  for (const name of Object.keys(upstream)) assert(values.includes(name), `${file}: unknown ${name}`)
  const has = (path) => existsSync(`${dir}/${path}`)
  assert(has('index.ts'), `${dir}: missing index.ts`)
  const demo = has('demo.html') ? `${dir}/demo.html` : null
  const tests = globSync([`${dir}/test.mjs`, `${dir}/*.test.mjs`]).sort()
  if (demo) assert(tests.length, `${dir}: demo without tests`)
  return {
    id, dir, title, values, types, order, upstream, demo, tests,
    style: has('style.css'), stylex: has('stylex.mjs'), docs: has('README.md'),
  }
}).sort((a, b) => a.order - b.order)

export const values = groups.flatMap((g) => g.values).sort()
export const types = groups.flatMap((g) => g.types).sort()
export const demos = groups.filter((g) => g.demo)
