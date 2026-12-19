import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'citation'

async function check(page, native) {
  const appearance = async (side) => {
    const root = page.locator(`.${side} .lobe-citation`).first()
    const marker = root.getByRole('button', { name: 'Source 1' })
    await marker.press('Enter')
    await root.locator('[data-fallback] svg').waitFor()
    assert.equal(await marker.getAttribute('aria-expanded'), 'true')
    assert.equal(await root.getAttribute('data-open'), '')
    assert.equal(await root.locator('.lobe-citation__source').textContent(), 'w3.org')
    const link = root.getByRole('link', { name: 'Open source' })
    assert.equal(await link.getAttribute('href'), 'https://www.w3.org/TR/')
    assert.equal(await link.getAttribute('target'), '_blank')
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer')
    return root.locator('button, [role=dialog], a').evaluateAll((nodes) =>
      nodes.map((node) => {
        const s = getComputedStyle(node)
        return [s.backgroundColor, s.color, s.fontSize, s.padding, s.borderRadius, s.width]
      }),
    )
  }
  const result = await appearance('effect')
  if (!native) assert.deepEqual(result, await appearance('reference'))
  return result
}

async function interact(page, native) {
  const first = page.locator('.effect button').first()
  await page.locator('.effect a').focus()
  await page.keyboard.press('Escape')
  await page.locator('[role=dialog]').waitFor({ state: 'detached' })
  assert.ok(await first.evaluate((b) => b === document.activeElement))
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cells = page.locator(`.${side}`)
    const custom = cells.nth(1).getByRole('button', { name: 'Read MDN' })
    await custom.hover()
    await cells.nth(1).getByRole('link', { name: 'Visit MDN' }).waitFor()
    await custom.click()
    await cells.locator('[role=dialog]').waitFor({ state: 'detached' })
    await page.mouse.move(0, 0)
    await cells.last().getByRole('button', { name: 'Source 3' }).press('Space')
    await cells.getByRole('dialog').waitFor()
    assert.equal(await cells.locator('a, .lobe-favicon').count(), 0)
    await page.locator('h1').click()
    await cells.getByRole('dialog').waitFor({ state: 'detached' })
  }
  await first.hover()
  const link = page.locator('.effect a')
  await link.waitFor()
  const box = await link.boundingBox()
  await page.mouse.move(box.x + 8, box.y + 5, { steps: 35 })
  assert.ok(await link.isVisible())
  await page.mouse.move(0, 0)
  await link.waitFor({ state: 'detached' })
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 650 }, deviceScaleFactor: 2 })
        page.setDefaultTimeout(10000)
        await page.route('https://icons.duckduckgo.com/**', (route) => route.abort())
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
        await page.locator('.effect button').last().waitFor()
        if (native) assert.equal(await page.locator('.reference > *').count(), 0)
        else await page.locator('.reference button').last().waitFor()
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
