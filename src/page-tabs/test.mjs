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
    await page.goto(`${server.resolvedUrls.local[0]}src/page-tabs/demo.html${mode}`)
    for (const side of mode ? ['effect'] : ['reference', 'effect']) {
      const nav = page.locator(`#counts .${side}`).getByRole('navigation', { name: 'counts' })
      const tabs = nav.getByRole('tab')
      await tabs.first().waitFor()
      assert.deepEqual(await nav.locator('.lobe-dashboard-page-tabs__count').allTextContents(), ['12', '0'])
      await tabs.first().press('ArrowRight')
      await tabs.nth(1).and(page.locator(':focus')).waitFor()
      await page.keyboard.press('Enter')
      await nav.getByRole('tabpanel').filter({ hasText: 'No saved items' }).waitFor()
      await tabs.last().click()
      await nav.getByRole('tabpanel').filter({ hasText: 'Recently viewed' }).waitFor()
    }
    if (mode) assert.equal(await page.locator('.reference > *').count(), 0)
    await page.setViewportSize({ width: 360, height: 720 })
    const list = page.locator('#overflow .effect [role=tablist]')
    assert(await list.evaluate((el) => el.scrollWidth > el.clientWidth))
    assert.equal((await list.getByRole('tab').first().boundingBox()).height, 44)
    await list.getByRole('tab').first().press('End')
    await list.getByRole('tab').last().and(page.locator(':focus')).waitFor()
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
