import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/snippet/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ deviceScaleFactor: 2 })
      await page.addInitScript(() => {
        window.writes = []
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (text) => window.writes.push(text) },
        })
      })
      await page.goto(url)
      await page.waitForFunction(
        () =>
          document.querySelectorAll('.reference .lobe-syntax-highlighter-shiki').length ===
          document.querySelectorAll('#matrix section').length,
      )
      await page.locator('#Scroll .effect code').waitFor()
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.click('#theme')
        const snippets = (side) =>
          page.locator(`.${side} .lobe-snippet`).evaluateAll((nodes) =>
            nodes.map((node) => {
              const style = getComputedStyle(node)
              return [
                node.querySelector('code').textContent,
                node.dataset.variant,
                !!node.querySelector('button'),
                style.height,
                style.backgroundColor,
                style.borderRadius,
              ]
            }),
          )
        assert.deepEqual(await snippets('effect'), await snippets('reference'))
        if (engine === chromium)
          await page.locator('#matrix').screenshot({ path: `test-results/screenshots/snippet-${theme}.png` })
      }
      const scripts = []
      page.on('request', (request) => {
        if (request.resourceType() === 'script') scripts.push(request.url())
      })
      await page.goto(url + '?native')
      const button = page.locator('#Command .effect button')
      await button.waitFor()
      assert(!scripts.some((path) => /react|reference/i.test(path)))
      assert.equal(await page.locator('#Command code').textContent(), '$ pnpm add effect')
      assert.equal(await page.locator('#Plain strong, #Borderless button').count(), 0)
      assert((await page.locator('#Outlined [data-shadow] code span').count()) > 0)
      assert(await page.locator('#Scroll pre').evaluate((node) => node.scrollWidth > node.clientWidth))
      await button.hover()
      await page.waitForFunction(
        () =>
          parseFloat(
            document.querySelector('.lobe-snippet__spotlight').style.getPropertyValue('--spotlight-x'),
          ) > 0,
      )
      await button.focus()
      await page.keyboard.press('Enter')
      await page.locator('[data-copy-state=copied]').waitFor()
      assert.deepEqual(await page.evaluate(() => window.writes), ['pnpm add effect'])
      assert(await button.evaluate((node) => node === document.activeElement))
      console.log(engine.name(), 'Snippet OK')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
