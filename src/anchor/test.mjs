import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const out = 'test-results/screenshots/anchor'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/anchor/demo.html', server.resolvedUrls.local[0]).href
const engines = { chromium, firefox, webkit }
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await engines[name].launch(name === 'chromium' ? { executablePath } : {})
    try {
      const page = await browser.newPage({
        viewport: { width: 1200, height: 650 },
        reducedMotion: 'reduce',
        deviceScaleFactor: 2,
      })
      page.setDefaultTimeout(4000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      for (const mode of ['', '?controlled', '?window', '?native']) {
        await page.goto(url + mode)
        const standalone = mode === '?native'
        const win = mode === '?window'
        for (const side of standalone ? ['effect'] : ['reference', 'effect']) {
          const cell = page.locator(`.${side}`)
          const links = cell.locator('nav a')
          const active = async (key) => {
            await cell.locator(`[aria-current="location"][data-key="${key}"]`).waitFor()
            assert.equal(await cell.locator('[aria-current]').count(), 1)
            assert.ok(
              await cell.locator('nav').evaluate((nav) => {
                const marker = nav.querySelector('span')
                const link = nav.querySelector('[aria-current]')
                return (
                  !marker.hidden &&
                  marker.offsetTop === link.offsetTop &&
                  marker.offsetHeight === link.offsetHeight
                )
              }),
            )
          }
          await links.first().waitFor()
          if (!win) {
            await active('概览')
            const reader = cell.locator('.reader')
            await reader.evaluate((el) => (el.scrollTop = 159))
            await active('基本用法')
            await reader.evaluate((el) => (el.scrollTop = 158))
            await active('概览')
          }
          await links.first().focus()
          await page.keyboard.press('Tab')
          assert.equal(await page.evaluate(() => document.activeElement.dataset.key), '基本用法')
          await page.keyboard.press('Enter')
          await active('基本用法')
          assert.equal(
            await cell
              .locator('article')
              .nth(1)
              .evaluate(
                (node, win) =>
                  Math.round(
                    node.getBoundingClientRect().top -
                      (win ? 0 : node.parentElement.getBoundingClientRect().top),
                  ),
                win,
              ),
            16,
          )
          assert.equal(new URL(page.url()).hash, '')
          await page.keyboard.press('Shift+Tab')
          assert.equal(await page.evaluate(() => document.activeElement.dataset.key), '概览')
          await links.nth(3).click()
          await active('参考')
          await links.last().click()
          await cell.locator('output').filter({ hasText: '当前：参考 · 点击：草稿' }).waitFor()
          await active('参考')
          if (win) {
            await page.evaluate(() => window.scrollTo(0, 0))
            await cell.locator('[aria-current]').waitFor({ state: 'detached' })
          }
        }
        if (standalone) {
          assert.equal(await page.locator('.reference nav').count(), 0)
          assert.equal(
            await page.evaluate(() =>
              performance.getEntriesByType('resource').some((r) => /react|reference/i.test(r.name)),
            ),
            false,
          )
        }
        if (name === 'chromium' && !mode) {
          await page.mouse.move(0, 0)
          for (const theme of ['light', 'dark']) {
            if (theme === 'dark') await page.locator('#theme').click()
            await page.screenshot({ path: `${out}/${theme}.png`, animations: 'disabled' })
          }
        }
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: Anchor OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
