import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'guide-card'

async function check(page, native) {
  const cards = page.locator('.effect .lobe-guide-card')
  assert.deepEqual(await cards.evaluateAll((nodes) => nodes.map((n) => n.dataset.variant)), [
    'filled',
    'outlined',
    'borderless',
  ])
  assert.deepEqual(
    await cards.locator('img').evaluateAll((nodes) => nodes.map((n) => [n.alt, n.width, n.height])),
    [['Shapes', 160, 84]],
  )
  assert.equal(await cards.nth(1).locator('button').count(), 0)
  assert.ok(await cards.last().locator('button').isDisabled())
  const appearance = (side) =>
    page.locator(`.${side} .lobe-guide-card`).evaluateAll((nodes) =>
      nodes.map((n) => {
        const s = getComputedStyle(n)
        return [s.backgroundImage, s.boxShadow, s.borderRadius, s.borderWidth]
      }),
    )
  const colors = await appearance('effect')
  if (!native) assert.deepEqual(colors, await appearance('reference'))
  return colors
}

async function interact(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cell = page.locator(`.${side}`).first()
    await cell.locator('.lobe-guide-card__close').press('Enter')
    await cell.locator('.lobe-guide-card').waitFor({ state: 'detached', timeout: 2000 })
    assert.equal(await cell.locator('output').textContent(), 'close after')
    assert.equal(await page.locator(`.${side} .lobe-guide-card`).count(), 2)
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } })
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
