import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/tree/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const tree = (id) => page.locator(`#${id} .${side} [role=tree]`)
  const group = tree('multiple')
  const row = (key, root = group) => root.locator(`[data-id="${key}"]`)
  const selected = async (keys, root = group) => {
    assert.deepEqual(
      await root.locator('[aria-selected=true]').evaluateAll((els) => els.map((el) => el.dataset.id)),
      keys,
    )
  }
  const press = async (key, target) => {
    await page.keyboard.press(key)
    await group.locator(`[data-id="${target}"][tabindex="0"]:focus`).waitFor()
    assert.equal(await group.locator('[role=treeitem][tabindex="0"]').count(), 1)
  }
  await row('notes').waitFor()
  await selected(['notes'])
  await row('notes').focus()
  await press('ArrowDown', 'locked')
  await press('Enter', 'locked')
  await press('Space', 'locked')
  await press('j', 'group')
  await press('Enter', 'group')
  await selected(['notes'])
  await press('ArrowRight', 'group')
  await row('one').waitFor()
  assert.equal(await row('one').getAttribute('aria-level'), '3')
  await press('ArrowRight', 'one')
  await press('Enter', 'one')
  await selected(['one'])
  await press('ArrowLeft', 'group')
  await press('ArrowLeft', 'group')
  await row('one').waitFor({ state: 'hidden' })
  await press('ArrowLeft', 'a')
  await press('ArrowUp', 'end')
  await press('ArrowDown', 'a')
  await press('End', 'end')
  await press('k', 'b')
  await press('ArrowRight', 'b')
  await row('past').waitFor()
  await press('Home', 'a')
  await press('Space', 'a')
  await selected(['a'])
  await row('notes').click()
  await row('two').click({ modifiers: ['Control'] })
  await selected(['notes', 'two'])
  await row('two').click({ modifiers: ['Control'] })
  await selected(['notes'])
  await row('a').click({ modifiers: ['Shift'] })
  await selected(['a', 'notes', 'two'])
  // Exercise actual pointer input despite aria-disabled on the row.
  await row('locked').click({ force: true })
  await row('group').click()
  await selected(['a', 'notes', 'two'])
  await row('notes').click()
  await row('a').locator('.lobe-tree-switcher').click()
  await row('notes').waitFor({ state: 'hidden' })
  await row('b').press('ArrowLeft')
  await row('past').waitFor({ state: 'hidden' })
  await row('end').press('*')
  await row('notes').waitFor()
  await row('past').waitFor()
  assert.equal(await row('group').getAttribute('aria-expanded'), 'false')
  await selected(['notes'])

  const boxes = tree('checks')
  const check = (key, state) => boxes.locator(`[data-id="${key}"][aria-checked="${state}"]`).waitFor()
  await check('a', 'mixed')
  await row('locked', boxes).press('Space')
  await check('locked', 'false')
  await row('a', boxes).press('Space')
  await check('one', 'true')
  await check('locked', 'false')
  await row('one', boxes).getByRole('checkbox').click()
  await check('a', 'mixed')
  await check('group', 'false')
  await selected([], boxes)
  await row('two', boxes).getByText('Summary').click()
  await selected(['two'], boxes)
  await row('end', boxes).press('Space')
  await selected(['end'], boxes)

  const disabled = tree('disabled')
  await row('a', disabled).locator('.lobe-tree-switcher').click({ force: true })
  await row('notes', disabled).getByText('Notes').click({ force: true })
  await row('notes', disabled).press('Enter')
  await selected([], disabled)
  assert.equal(await row('notes', disabled).getAttribute('aria-disabled'), 'true')
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(4000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert.equal(await page.locator('.reference > *').count(), 0)
      await page.goto(url)
      await exercise(page, 'reference')
      assert.deepEqual(errors, [])
      console.log(`Tree ${name} OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
