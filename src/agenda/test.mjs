import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'agenda'

async function check(page, native) {
  const colors = []
  for (const side of native ? ['effect'] : ['reference', 'effect']) {
    const cards = page.locator(`.${side} .lobe-agenda`)
    const text = (part) => cards.locator(`.lobe-agenda__${part}`).allTextContents()
    assert.deepEqual(await text('title'), ['Open studio'])
    assert.deepEqual(await text('day-number'), ['8', '9', '2', '待定'])
    assert.deepEqual(await text('weekday'), ['Today', 'Mon', '周四', ''])
    assert.deepEqual(await text('month'), ['Mar', 'Mar', '4月'])
    assert.deepEqual(await text('time'), ['All day', '10:30', '12:00', '全天', '14:00', '18:00'])
    assert.deepEqual(await text('empty'), ['Nothing scheduled', '暂无安排'])
    assert.deepEqual(await text('speaker'), ['Sam Lee'])
    assert.deepEqual(await text('location'), ['Gallery'])
    assert.deepEqual(await text('description'), ['A selection of new prints.'])
    assert.equal(
      await cards
        .locator('.session')
        .first()
        .evaluate((n) => getComputedStyle(n).paddingLeft),
      '10px',
    )
    assert.deepEqual(
      await cards.locator('[data-tone]').evaluateAll((nodes) => nodes.map((n) => n.dataset.tone)),
      ['accent', 'positive', 'default', 'info', 'warning', 'negative'],
    )
    colors.push(
      await cards
        .locator('.lobe-agenda__bar')
        .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).backgroundColor)),
    )
  }
  if (!native) assert.deepEqual(colors[0], colors[1])
  return colors[0]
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
          await page.locator(`.${side} .lobe-agenda`).nth(1).waitFor()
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
