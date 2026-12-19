import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/context-menu/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    console.log(engine.name())
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(4000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url)
      await page.locator('.reference .area').first().click({ button: 'right' })
      await page.getByRole('menu').waitFor()
      await page.keyboard.press('Escape')
      await page.goto(url + '?native')
      assert.equal(await page.locator('.reference .area').count(), 0)
      const canvas = page.locator('#Canvas')
      const menu = page.getByRole('menu')
      const log = page.locator('output')
      await canvas.click()
      assert.equal(await menu.count(), 0)
      await page.locator('#Disabled').click({ button: 'right', force: true })
      assert.equal(await menu.count(), 0)
      await canvas.click({ button: 'right', position: { x: 10, y: 14 } })
      await menu.waitFor()
      const box = await canvas.boundingBox()
      const popup = await menu.boundingBox()
      assert(
        Math.abs(popup.x - box.x - 10) < 5 && Math.abs(popup.y - box.y - 20) < 5,
        JSON.stringify({ box, popup }),
      )
      const copy = menu.getByText('Copy')
      await copy.click({ force: true })
      assert.equal(await log.textContent(), '')
      await menu.getByText('Edit').click()
      await log.getByText('edit (1)').waitFor()
      await page.locator('#Canvas:focus').waitFor()
      await page.locator('#Layer').press('Shift+F10')
      await menu.locator('[data-menu-item=edit]:focus').waitFor()
      await page.keyboard.press('ArrowDown')
      await menu.locator('[aria-disabled=true]:focus').waitFor()
      await page.keyboard.press('Enter')
      assert.equal(await log.textContent(), 'edit (1)')
      await page.keyboard.press('ArrowDown')
      const grid = menu.locator('[data-menu-item=grid]')
      await menu.locator('[data-menu-item=grid]:focus').waitFor()
      const anchor = await menu.boundingBox()
      await page.keyboard.press('Space')
      await log.getByText('grid (2)').waitFor()
      assert.equal(await grid.getAttribute('aria-checked'), 'false')
      const updated = await menu.boundingBox()
      assert(Math.abs(updated.x - anchor.x) < 1 && Math.abs(updated.y - anchor.y) < 1)
      await menu.getByText('Snap').click()
      await log.getByText('snap (3)').waitFor()
      assert.equal(await menu.locator('[data-menu-item=snap]').getAttribute('aria-checked'), 'true')
      await page.keyboard.press('Escape')
      await page.locator('#Layer:focus').waitFor()
      await page.keyboard.press('ContextMenu')
      await menu.waitFor()
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await log.getByText('delete (4)').waitFor()
      await page.locator('#Layer:focus').waitFor()
      await canvas.press('Shift+F10')
      await menu.waitFor()
      await page.mouse.click(10, 10)
      await menu.waitFor({ state: 'hidden' })
      assert.equal(await log.textContent(), 'delete (4)')
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
