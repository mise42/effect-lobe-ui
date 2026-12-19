import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { groups } from '../components.mjs'

const selected = process.argv.slice(2)
for (const id of selected)
  assert(groups.some((g) => g.id === id && g.tests.length), `No component tests for ${id}`)
for (const { id, tests } of groups) {
  if (selected.length && !selected.includes(id)) continue
  for (const file of tests) {
    console.log(`Running ${file}`)
    execFileSync(process.execPath, [file], { stdio: 'inherit' })
  }
}
