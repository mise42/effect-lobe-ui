import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/emoji-picker/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
      page.setDefaultTimeout(5000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      const trigger = page.locator('#EmojiPicker .el-emoji-trigger'),
        controlled = page.locator('#Controlled .el-emoji-trigger')
      const search = page.getByRole('combobox'),
        active = page.getByRole('option', { selected: true })
      const press = (key) => page.keyboard.press(key)
      const focused = (loc) => loc.evaluate((el) => el === document.activeElement)
      await trigger.press('Enter')
      await search.waitFor()
      await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'combobox')
      await search.fill('  :ROCKET: ')
      assert.equal(await active.textContent(), '🚀')
      await press('Enter')
      await search.waitFor({ state: 'hidden' })
      assert.equal(await trigger.textContent(), '🚀')
      assert.ok(await focused(trigger))
      await trigger.press('Space')
      assert.equal(await search.inputValue(), '')
      assert.equal(await active.textContent(), '🚀')
      await search.fill('heart')
      const options = page.getByRole('option')
      const target = await options.nth(10).textContent()
      await press('ArrowRight')
      await press('ArrowDown')
      assert.equal(await active.textContent(), target)
      await press('ArrowUp')
      await press('ArrowLeft')
      assert.equal(await active.textContent(), '❤️')
      await search.selectText()
      await search.pressSequentially('zzzz')
      await page.getByRole('status').filter({ hasText: 'found' }).waitFor()
      assert.equal(await options.count(), 0)
      await press('Enter')
      assert.equal(await search.inputValue(), 'zzzz')
      await page.getByRole('button', { name: 'Clear' }).click()
      assert.ok(await focused(search))
      assert.equal(await search.inputValue(), '')
      await press('Escape')
      await search.waitFor({ state: 'hidden' })
      assert.ok(await focused(trigger))
      await trigger.click()
      await page.getByRole('button', { name: 'Animals & Nature' }).click()
      assert.ok(await focused(search))
      await page.getByRole('option', { name: 'Dog Face', exact: true }).click()
      assert.equal(await trigger.textContent(), '🐶')
      await controlled.click()
      await page.getByRole('combobox', { name: '搜索' }).fill('violet')
      await page.getByRole('option', { name: 'Dot' }).click()
      await controlled.locator('img').waitFor()
      assert.equal(await page.locator('output').textContent(), '1')
      await controlled.click()
      await page.getByRole('button', { name: '删除' }).click()
      assert.equal(await controlled.textContent(), '🤖')
      assert.equal(await page.locator('output').textContent(), '2 · Deleted')
      await page.locator('#Loading .effect button').press('Enter')
      assert.equal(await search.count(), 0)
      assert.ok(!requests.some((u) => /react|reference/i.test(u)))
      await page.goto(url)
      await page.locator('#EmojiPicker .reference .lobe-emoji-picker-avatar').click()
      await page.locator('em-emoji-picker input').first().fill('rocket')
      await page.locator('em-emoji-picker button[title="Rocket"][aria-selected=true]').waitFor()
      await press('Enter')
      await page.locator('#EmojiPicker .reference').getByRole('button', { name: '🚀' }).waitFor()
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'EmojiPicker passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
