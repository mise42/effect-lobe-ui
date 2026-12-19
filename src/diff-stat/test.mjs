import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/diff-stat/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ deviceScaleFactor: 2 })
      await page.goto(url)
      await page.locator('.reference .dot').waitFor()
      await page.locator('.effect .dot').waitFor()
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.click('#theme')
        const stats = (side) =>
          page.locator(`section .${side}`).evaluateAll((cells) =>
            cells.map((cell) =>
              Array.from(cell.querySelectorAll('span'), (node) => {
                const style = getComputedStyle(node)
                return [
                  node.dataset.kind,
                  node.textContent,
                  node.ariaHidden,
                  style.color,
                  style.backgroundColor,
                  style.fontSize,
                  style.gap,
                ]
              }),
            ),
          )
        assert.deepEqual(await stats('effect'), await stats('reference'))
        if (engine === chromium)
          await page.locator('#matrix').screenshot({ path: `test-results/screenshots/diff-stat-${theme}.png` })
      }
      await page.goto(url + '?native')
      await page.locator('.effect .dot[aria-hidden=true]').waitFor()
      assert.deepEqual(await page.locator('section .effect').allTextContents(), [
        '+12−0',
        '+26',
        '−9',
        '+128−43',
        '',
        '',
      ])
      assert.equal(await page.locator('#Empty .effect span, .reference span').count(), 0)
      assert.equal(await page.locator('#Renamed [data-kind=renamed] > span').count(), 1)
      assert.equal(await page.locator('.effect .plus + .minus').count(), 1)
      console.log(engine.name(), 'DiffStat OK')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
