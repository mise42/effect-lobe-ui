import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath })
try {
  for (const mode of ['', '?native']) {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    await page.goto(`${server.resolvedUrls.local[0]}src/surface/demo.html${mode}`)
    for (const side of mode ? ['effect'] : ['reference', 'effect']) {
      const card = (id) => page.locator(`#${id} .${side} > .lobe-surface`)
      await card('initial').locator('[aria-busy=true]').waitFor()
      assert.equal(await card('initial').locator('.lobe-dashboard-surface__body').count(), 1)
      assert.equal(await card('bleed').locator('.lobe-dashboard-surface__body').count(), 0)
      assert.equal(
        await card('bleed').locator(':scope > .lobe-dashboard-surface__chart').textContent(),
        'Chart',
      )
      assert.equal(
        await card('nested')
          .locator('.lobe-surface')
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgba(0, 0, 0, 0)',
      )
      assert.equal(await card('linked').getByRole('link').getAttribute('href'), '#overview')
      const row = card('refresh')
      assert.equal(await row.getByRole('link').count(), 1)
      assert.equal(await row.locator('a[aria-hidden=true]').getAttribute('tabindex'), '-1')
      const input = row.getByRole('textbox')
      await input.fill('Draft')
      const button = row.getByRole('button')
      await button.press('Enter')
      await row.getByRole('button', { name: 'Finish' }).waitFor()
      if (side === 'effect') await row.getByRole('status').waitFor()
      assert.equal(await input.inputValue(), 'Draft')
      assert(await button.evaluate((el) => el === document.activeElement))
      await page.keyboard.press('Enter')
      await row.getByRole('button', { name: 'Refresh' }).waitFor()
      assert.equal(await row.getByRole('status').count(), 0)
      assert.equal(await input.inputValue(), 'Draft')
    }
    if (mode) assert.equal(await page.locator('.reference > *').count(), 0)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
