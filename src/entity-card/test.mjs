import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'entity-card'

async function check(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cards = page.locator(`.${side} .lobe-entity-card`)
    assert.deepEqual(await cards.locator('[role=img]').allTextContents(), ['4.4(32)', '5.0(0)', '0.0'])
    assert.deepEqual(
      await cards.evaluateAll((nodes) => nodes.map((n) => n.querySelectorAll('[data-filled]').length)),
      [4, 5, 0],
    )
    assert.deepEqual(await cards.first().locator('button').allTextContents(), ['Save', 'Share', 'Map'])
    assert.deepEqual(await cards.locator('img').evaluateAll((nodes) => nodes.map((n) => n.alt)), [
      'Mountain trail',
      'Hills',
    ])
    assert.equal(
      await cards
        .nth(1)
        .locator('img')
        .evaluate((n) => n.offsetWidth),
      120,
    )
    assert.equal(await cards.last().locator('em').textContent(), 'New')
    assert.equal(await cards.last().getAttribute('tabindex'), null)
  }
  return page
    .locator('.effect .lobe-entity-card')
    .first()
    .evaluate((n) => getComputedStyle(n).backgroundColor)
}

async function interact(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    await page.evaluate(() => {
      window.links = []
      window.open = (...args) => window.links.push(args)
    })
    const cells = page.locator(`.${side}`)
    const card = cells.first().getByRole('link')
    await card.press('Enter')
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    assert.equal(await card.locator('button:focus').textContent(), 'Save')
    await page.keyboard.press('Space')
    await card.getByText('Share').click()
    await card.getByText('Map').click()
    await cells.nth(1).getByRole('link').press('Enter')
    await cells.last().locator('button').click()
    await cells.last().getByText('action0', { exact: true }).waitFor({ timeout: 2000 })
    assert.deepEqual(await cells.locator('output').allTextContents(), [
      'card card save action1 ',
      '',
      'action0 ',
    ])
    assert.deepEqual(
      await page.evaluate(() => window.links),
      ['#map', '#lake'].map((url) => [url, '_blank', 'noopener,noreferrer']),
    )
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
