import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'profile-card'

async function check(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cards = page.locator(`.${side} .lobe-profile-card`)
    assert.deepEqual(await cards.locator('.lobe-profile-card__stat').allTextContents(), [
      '0Projects',
      '6Stars',
      '9Posts',
      '12Teams',
    ])
    assert.deepEqual(await cards.locator('.lobe-profile-card__avatar').allTextContents(), ['SL', 'AR', 'A'])
    await cards.nth(1).locator('img').waitFor({ state: 'detached', timeout: 3000 })
    await cards
      .last()
      .locator('img')
      .evaluate((n) => n.decode())
    assert.equal(
      await cards
        .last()
        .locator('img')
        .evaluate((n) => n.naturalWidth > 0),
      true,
    )
    assert.equal(await cards.nth(1).locator('em').textContent(), 'Books')
    assert.deepEqual(await cards.locator('.lobe-profile-card__role').allTextContents(), [
      'DesigneratStudio',
      'Writer@Press',
    ])
    assert.deepEqual(
      await cards
        .locator('a')
        .evaluateAll((nodes) => nodes.map((a) => [a.getAttribute('href'), a.target, a.textContent])),
      [
        ['mailto:sam@example.org', '', 'sam@example.org'],
        ['tel:+12025550100', '', '+1 (202) 555-0100'],
        ['https://example.org', '_blank', 'example.org'],
        ['https://example.org/books', '_blank', 'example.org/books'],
      ],
    )
  }
  return page
    .locator('.effect .lobe-profile-card__banner')
    .first()
    .evaluate((n) => getComputedStyle(n).backgroundColor)
}

async function interact(page) {
  const links = page.locator('.effect a')
  await links.first().focus()
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('.effect a:focus').getAttribute('href'), 'tel:+12025550100')
  await links.last().hover()
  await page.waitForTimeout(200)
  assert.notEqual(
    await links.last().evaluate((n) => getComputedStyle(n).backgroundColor),
    await links.first().evaluate((n) => getComputedStyle(n).backgroundColor),
  )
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
