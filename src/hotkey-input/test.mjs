import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/hotkey-input/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(4000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url)
      const keyboard = page.keyboard
      const apple = await page.evaluate(() => /mac|iphone|ipod|ipad|ios/i.test(navigator.userAgent))
      const alt = apple ? '' : 'Alt'
      for (const side of ['reference', 'effect']) {
        const cell = page.locator(`#Controlled .${side}`)
        await cell.locator('.lobe-hotkey-input__control').click()
        await cell.locator('input:focus').waitFor({ state: 'attached' })
        await keyboard.down('Alt')
        await keyboard.down('b')
        await cell.locator('kbd').filter({ hasText: 'B' }).waitFor()
        await keyboard.up('b')
        await keyboard.up('Alt')
        await cell.locator('input:focus').waitFor({ state: 'detached' })
        await cell.locator('.lobe-hotkey-input__actions').waitFor()
        await cell.locator('kbd').filter({ hasText: 'B' }).waitFor()
        assert.equal(await cell.locator('.lobe-hotkey-input__value').textContent(), alt + 'B')
        assert.equal(await cell.locator('kbd').count(), 2)
        await cell.locator('.lobe-hotkey-input__reset').click()
        await cell.locator('kbd').filter({ hasText: 'R' }).waitFor()
        assert.equal(await cell.locator('.lobe-hotkey-input__value').textContent(), alt + 'R')
        await cell.locator('.lobe-hotkey-input__clear').click()
        await cell.locator('.lobe-hotkey-input__placeholder').waitFor()
        assert.equal(await cell.locator('input:focus').count(), 0)
      }
      const scripts = []
      page.on('request', (req) => {
        if (req.resourceType() === 'script') scripts.push(req.url())
      })
      await page.goto(url + '?native')
      const cell = page.locator('#Controlled .effect')
      const field = cell.locator('input')
      const state = (name) => cell.locator('[data-changes]').getAttribute(`data-${name}`)
      await page.locator('#theme').focus()
      await keyboard.press('Tab')
      await cell.locator('input:focus').waitFor({ state: 'attached' })
      assert.equal(await state('focus'), '1')
      assert.equal(await cell.locator('button').count(), 0)
      await keyboard.press('Escape')
      assert.equal(await state('blur'), '1')
      assert.equal(await cell.locator('[role=alert]').count(), 0)
      await field.focus()
      await page.locator('#theme').focus()
      assert.equal(await state('blur'), '2')
      assert.equal(await page.locator('#theme:focus').count(), 1)
      for (const key of ['a', 'Shift', 'Shift+Alt+k']) {
        await field.focus()
        await keyboard.press(key)
        await cell.locator('[role=alert]').waitFor()
        assert.equal(await state('changes'), '0')
        assert.equal(await cell.locator('.lobe-hotkey').textContent(), alt + 'J')
      }
      assert.equal(await state('last'), 'conflict:shift+alt+k')
      await field.focus()
      await keyboard.press('Alt+r')
      assert.equal(await state('value'), 'alt+r')
      assert.equal(await cell.locator('.lobe-hotkey-input__reset').count(), 0)
      await field.focus()
      await keyboard.press('Control+Shift+Digit2')
      assert.equal(await state('value'), 'mod+shift+2')
      await cell.getByRole('button', { name: 'Reset to default' }).click()
      assert.equal(await state('last'), 'reset:mod+shift+2:alt+r')
      await cell.getByRole('button', { name: 'Clear binding' }).click()
      assert.equal(await state('last'), 'clear:alt+r')
      assert.equal(await state('value'), '')
      assert.equal(await state('changes'), '4')
      await field.focus()
      await keyboard.press('Tab')
      assert.equal(await page.locator('#Empty input:focus').count(), 1)
      await keyboard.press('Shift+Tab')
      assert.equal(await cell.locator('input:focus').count(), 1)
      assert.equal(await page.locator('#Empty [role=alert]').count(), 0)
      await keyboard.press('Tab')
      await keyboard.press('Alt+q')
      assert.equal(await page.locator('#Empty .effect .lobe-hotkey').textContent(), alt + 'Q')
      await page.locator('#Fixed .effect input').focus()
      await keyboard.press('Alt+x')
      assert.equal(await page.locator('#Fixed .effect .lobe-hotkey').textContent(), apple ? 'P' : 'ShiftP')
      await page.locator('#Apple .effect input').focus()
      await keyboard.press('Meta+j')
      assert.equal(await page.locator('#Apple [data-changes]').getAttribute('data-value'), 'mod+j')
      assert(await page.locator('#Disabled .effect input').isDisabled())
      assert.equal(await page.locator('#Disabled .effect button').count(), 0)
      assert(!scripts.some((s) => /react|reference/i.test(new URL(s).pathname)))
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'HotkeyInput OK')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
