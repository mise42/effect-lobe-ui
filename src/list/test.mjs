import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/list/demo.html', server.resolvedUrls.local[0])

async function check(page, side) {
  const menu = page.locator(`#menu .${side}`)
  const items = menu.locator('.lobe-list__item')
  assert.deepEqual(await items.evaluateAll((nodes) => nodes.map((n) => n.tagName)), [
    'BUTTON',
    'BUTTON',
    'A',
    'BUTTON',
  ])
  assert.equal(await items.first().getAttribute('aria-current'), 'true')
  assert.equal(await menu.locator('[role=separator]').count(), 1)
  const recent = items.nth(1)
  await items.first().focus()
  await page.keyboard.press('Tab')
  assert.equal(await recent.evaluate((n) => n.matches(':focus')), true)
  assert.equal(await menu.locator('.lobe-list__actions').isVisible(), true)
  await page.keyboard.press('Enter')
  await menu.locator('small').filter({ hasText: 'item list active:recent' }).waitFor()
  assert.equal(await recent.getAttribute('aria-current'), 'true')
  await page.keyboard.press('Space')
  await menu.locator('small').filter({ hasText: 'active:recent item list' }).waitFor()
  await items.last().press('Enter')
  assert.equal(await menu.locator('small').textContent(), 'item list active:recent item list')
  await items.nth(2).click()
  await menu.locator('a[aria-current=page].lobe-a').waitFor()
  await recent.hover()
  const layer = menu.locator('.lobe-list__glide')
  await page.waitForFunction((n) => getComputedStyle(n).opacity === '1', await layer.elementHandle())
  assert.deepEqual(await layer.boundingBox(), await recent.boundingBox())
  await items.last().hover()
  await page.waitForFunction((n) => getComputedStyle(n).opacity === '0', await layer.elementHandle())
  const numbered = page.locator(`#numbered .${side} ol[start="3"]`)
  assert.equal(await numbered.locator('span.lobe-list__item').count(), 2)
  assert.equal(await numbered.locator('.lobe-list__head .lobe-list__extra').textContent(), 'Today')
  assert.equal(
    await numbered
      .locator('li')
      .last()
      .evaluate((n) => getComputedStyle(n).listStyleType),
    'none',
  )
  const horizontal = page.locator(`#horizontal .${side}`)
  await horizontal.locator('button').first().click()
  assert.equal(await horizontal.locator('[aria-current]').textContent(), 'Week')
  const glide = page.locator(`#glide .${side} .lobe-glide-highlight`)
  await glide.locator('a').first().hover()
  await glide.locator('a').last().hover()
  await page.locator(`#glide .${side} [data-visible][data-gliding]`).waitFor()
  await page.locator('h1').hover()
  await page.locator(`#glide .${side} [data-visible]`).waitFor({ state: 'detached' })
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 1200 },
          reducedMotion: 'reduce',
        })
        page.setDefaultTimeout(5000)
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url()))
            errors.push(r.url())
        })
        await page.goto(url.href + (native ? '?native' : ''), { waitUntil: 'networkidle' })
        assert.deepEqual(errors, [])
        assert.equal(await page.locator('.reference .lobe-list').count(), native ? 0 : 4)
        const styles = (side) =>
          page.locator(`.${side} .lobe-list__item`).evaluateAll((nodes) =>
            nodes.map((n) => {
              const s = getComputedStyle(n)
              return [s.color, s.backgroundColor, s.padding, s.fontSize, s.borderRadius, s.opacity]
            }),
          )
        const light = await styles('effect')
        if (!native) assert.deepEqual(light, await styles('reference'))
        await page.click('#theme')
        await page.evaluate(() =>
          Promise.all(document.getAnimations().map((animation) => animation.finished)),
        )
        const dark = await styles('effect')
        assert.notDeepEqual(dark, light)
        if (!native) {
          assert.deepEqual(dark, await styles('reference'))
          await check(page, 'reference')
        }
        await check(page, 'effect')
        assert.deepEqual(errors, [])
        await page.close()
      }
      console.log(`${engine.name()}: List, A, GlideHighlight comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
