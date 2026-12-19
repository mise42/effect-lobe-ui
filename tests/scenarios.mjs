import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { checkForm } from './async.mjs'
import { checkMulti } from './multi.mjs'
import { checkRange } from './range.mjs'

async function checkLive(page) {
  const root = page.locator('#live')
  const button = root.getByRole('button', { name: 'Refresh' })
  const picker = root.locator('.choice-select')
  await button.press('Enter')
  await button.and(page.locator('[aria-busy=true]:focus')).waitFor()
  assert(await button.isDisabled())
  await page.keyboard.press('Enter')
  await root.getByText('Revision 1').waitFor()
  await button.and(page.locator(':focus')).waitFor()
  await root.getByRole('button', { name: 'Choose color' }).press('Enter')
  await root.getByRole('menuitem', { name: 'Orange' }).press('Enter')
  await picker.filter({ hasText: 'Orange' }).waitFor()
  await button.press('Enter')
  await picker.focus()
  await root.getByText('Revision 2').waitFor()
  await picker.and(page.locator(':focus')).waitFor()
  await picker.press('Enter')
  await root.getByRole('option', { name: 'Blue' }).and(page.locator(':focus')).waitFor()
  await page.keyboard.press('ArrowDown')
  await root.getByRole('option', { name: 'Green' }).and(page.locator(':focus')).waitFor()
  await page.keyboard.press('Enter')
  await picker.filter({ hasText: 'Green' }).waitFor()
  assert.equal(await page.locator('#empty').getByRole('status').textContent(), 'No colors')
  const viewport = page.locator('#list .lobe-display-viewport')
  for (const position of [0, 0.5, 1]) {
    await viewport.evaluate((el, p) => (el.scrollTop = p * el.scrollHeight), position)
    await viewport.getByText(String(Math.min(9999, 10000 * position)), { exact: true }).waitFor()
    assert((await viewport.locator('tbody tr').count()) < 40)
  }
}
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 1200 },
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      })
      const errors = []
      await page.route(/^https?:\/\//, (route) => new URL(route.request().url()).origin === new URL(server.resolvedUrls.local[0]).origin ? route.continue() : route.abort())
      page.on('pageerror', (error) => errors.push(error.message))
      page.setDefaultTimeout(6000)
      await page.goto(server.resolvedUrls.local[0] + '?lab', { waitUntil: 'networkidle' })
      for (const check of [checkLive, checkRange, checkMulti, checkForm]) {
        await check(page)
        assert.deepEqual(errors, [])
        console.log(engine.name(), check.name)
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
