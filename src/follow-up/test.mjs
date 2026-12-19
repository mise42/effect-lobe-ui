import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'follow-up'

async function check(page, native) {
  const appearance = (side) =>
    page.locator(`.${side} button`).evaluateAll((nodes) =>
      nodes.map((node) => {
        const s = getComputedStyle(node)
        return [node.textContent, s.color, s.backgroundColor, s.padding, s.borderRadius, s.fontSize]
      }),
    )
  assert.equal(await page.locator('.effect .lobe-follow-up').count(), 3)
  const result = await appearance('effect')
  assert.equal(result.length, 7)
  if (!native) assert.deepEqual(result, await appearance('reference'))
  return result
}

async function interact(page, native) {
  await page
    .locator('#matrix')
    .evaluate((el) => el.addEventListener('click', () => (el.dataset.bubbled = 'yes')))
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cells = page.locator(`.${side}`)
    for (const [row, label, key, output] of [
      [0, 'Compare options', 'Enter', '2 · – · Compare options'],
      [1, 'More', 'Space', '0 · 0 · Tell me more'],
      [1, 'Next step', 'Enter', '1 · next · Next step'],
      [2, 'Details', null, '1 · – · 1'],
    ]) {
      const cell = cells.nth(row)
      const button = cell.getByRole('button', { name: label })
      if (key) await button.press(key)
      else await button.click()
      await cell.locator('output').filter({ hasText: output }).waitFor()
      assert.equal(await cell.locator('output').textContent(), output)
      if (key) assert.ok(await button.evaluate((b) => document.activeElement === b))
    }
  }
  assert.equal(await page.locator('#matrix').getAttribute('data-bubbled'), null)
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 650 }, deviceScaleFactor: 2 })
        page.setDefaultTimeout(10000)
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
        await page.locator('.effect strong').waitFor()
        if (native) assert.equal(await page.locator('.reference > *').count(), 0)
        else await page.locator('.reference strong').waitFor()
        let light
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') {
            await page.click('#theme')
            await page.evaluate(async () => {
              await new Promise(requestAnimationFrame)
              await Promise.all(document.getAnimations().map((animation) => animation.finished))
            })
          }
          const colors = await check(page, native)
          if (theme === 'light') light = colors
          else assert.notDeepEqual(colors, light)
          if (!native && engine === chromium)
            await page.screenshot({ path: `test-results/screenshots/${slug}/${theme}.png`, fullPage: true })
        }
        await interact(page, native)
        assert.deepEqual(errors, [])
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
