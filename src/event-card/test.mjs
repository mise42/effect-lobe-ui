import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'event-card'

async function check(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cards = page.locator(`.${side} .lobe-event-card`)
    const text = (part) => cards.locator(`.lobe-event-card__${part}`).allTextContents()
    assert.deepEqual(await text('day'), ['8', '?', '2'])
    assert.deepEqual(await text('month'), ['Mar', 'TBD', '4月'])
    assert.deepEqual(await text('weekday'), ['Sun', '', '周四'])
    assert.deepEqual(await text('time'), ['10:00 AM', 'To be announced, 6 PM'])
    assert.deepEqual(await text('host'), ['Hosted by Studio', 'With Alex'])
    assert.deepEqual(await text('venue'), ['Gallery'])
    assert.deepEqual(await text('tag'), ['Art', 'Workshop'])
    assert.deepEqual(await text('attendees'), ['1,234 going', 'Guests: 0'])
    assert.equal(await cards.locator('em').textContent(), '1. Print')
    assert.equal(await cards.locator('.calendar').evaluate((n) => getComputedStyle(n).width), '60px')
    assert.equal(await cards.last().locator('.lobe-event-card__footer').count(), 0)
    const img = cards.first().locator('img')
    assert.equal(await img.getAttribute('alt'), 'Landscape studies')
    await img.evaluate((n) => n.decode())
    await cards.last().scrollIntoViewIfNeeded()
    await cards.last().locator('img').waitFor({ state: 'detached', timeout: 3000 })
    assert.equal(await cards.last().locator('.lobe-event-card__cover').count(), 1)
  }
  return page
    .locator('.effect .lobe-event-card')
    .first()
    .evaluate((n) => getComputedStyle(n).backgroundColor)
}

async function interact(page, native) {
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const buttons = page.locator(`.${side} button`)
    const counts = page.locator(`.${side} .lobe-event-card__attendees`)
    assert.deepEqual(await buttons.allTextContents(), ['RSVP', 'Join'])
    await buttons.first().focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await counts.first().filter({ hasText: '1,236 going' }).waitFor({ timeout: 3000 })
    assert.equal(await buttons.first().evaluate((n) => n === document.activeElement), true)
    await buttons.last().click()
    await counts.last().filter({ hasText: 'Guests: 1' }).waitFor({ timeout: 3000 })
    assert.deepEqual(await counts.allTextContents(), ['1,236 going', 'Guests: 1'])
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({
          timezoneId: 'America/Los_Angeles',
          viewport: { width: 1280, height: 1400 },
        })
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url()))
            errors.push(r.url())
        })
        await page.goto(
          new URL(`/src/${slug}/demo.html${native ? '?native' : ''}`, server.resolvedUrls.local[0]).href,
        )
        for (const side of native ? ['effect'] : ['reference', 'effect'])
          await page.locator(`.${side} .lobe-event-card`).nth(2).waitFor()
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
