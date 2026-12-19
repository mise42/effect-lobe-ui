import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'file-type-icon'

async function check(page, native) {
  const files = page.locator('#File .effect svg')
  assert.deepEqual(await files.allTextContents(), ['PDF', 'JSON', 'XYZZ', ''])
  assert.equal(await files.nth(2).getAttribute('aria-label'), 'xyzzy')
  assert.equal(await files.nth(2).locator('text').getAttribute('font-size'), '4.8')
  assert.equal(await files.last().getAttribute('aria-hidden'), 'true')
  assert.equal(await files.last().getAttribute('width'), '48')
  assert.deepEqual(await page.locator('#Folder .effect svg').allTextContents(), ['', 'AUDIO'])
  assert.deepEqual(await page.locator('#Overlay .effect .lobe-file-type-icon').allTextContents(), ['TXT', ''])
  assert.equal(await page.locator('#Overlay .effect .lobe-file-type-icon__icon svg').count(), 2)
  const fills = (side) =>
    page
      .locator(`.${side} > div > svg > path:first-child, .${side} > div > div > svg > path:first-child`)
      .evaluateAll((paths) => paths.map((p) => getComputedStyle(p).fill))
  const colors = await fills('effect')
  assert.equal(colors.length, 10)
  assert.equal(colors[0], 'rgb(229, 77, 46)')
  assert.equal(colors[1], colors[2])
  if (!native) assert.deepEqual(colors, await fills('reference'))
  return colors
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage()
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url()))
            errors.push(r.url())
        })
        await page.goto(
          new URL(`/src/${slug}/demo.html${native ? '?native' : ''}`, server.resolvedUrls.local[0]).href,
          { waitUntil: 'networkidle' },
        )
        assert.deepEqual(errors, [])
        assert.equal((await page.locator('.reference > *').count()) === 0, native)
        let light
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') await page.click('#theme')
          const colors = await check(page, native)
          if (theme === 'light') light = colors
          else assert.notDeepEqual(colors, light)
          if (!native && engine === chromium)
            await page.screenshot({ path: `test-results/screenshots/${slug}/${theme}.png`, fullPage: true })
        }
        await page.close()
      }
      console.log(`${engine.name()}: ${slug} comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
