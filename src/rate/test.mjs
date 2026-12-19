import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/rate/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function exercise(page, side) {
  const cell = (name) => page.locator(`#${name} .${side}`)
  const slider = (name) => cell(name).getByRole('slider')
  const at = (name, value) => cell(name).locator(`[aria-valuenow="${value}"]`).waitFor()
  const whole = slider('Whole')
  await whole.focus()
  await page.keyboard.press('ArrowRight')
  await at('Whole', 3)
  await page.keyboard.press('Tab')
  const half = slider('Controlled')
  // The comparison page alternates React and Effect cells in tab order.
  if (side === 'reference') await page.keyboard.press('Tab')
  assert(await half.evaluate((el) => el === document.activeElement))
  for (const [key, value] of [
    ['ArrowUp', 3],
    ['ArrowLeft', 2.5],
    ['Home', 0],
    ['ArrowDown', 0],
    ['End', 5],
    ['ArrowRight', 5],
  ]) {
    await page.keyboard.press(key)
    await at('Controlled', value)
  }
  const target = half.locator('[data-value="1.5"]')
  const fill = half.locator('.lobe-rate__fill').nth(1)
  await target.hover()
  assert.equal(await fill.evaluate((el) => el.style.width), '50%')
  assert.equal(await cell('Controlled').locator('.lobe-rate__value').textContent(), '5.0')
  await page.mouse.move(0, 0)
  assert.equal(await fill.evaluate((el) => el.style.width), '100%')
  await target.click()
  await at('Controlled', 1.5)
  await page.mouse.move(0, 0)
  assert.equal(await fill.evaluate((el) => el.style.width), '50%')
  const refused = slider('Refused')
  await refused.press('ArrowRight')
  await refused.locator('[data-value="2"]').click()
  await page.mouse.move(0, 0)
  await at('Refused', 2)
  assert.equal(await cell('Refused').locator('output').textContent(), 'Requests: 1')
  const image = cell('ReadOnly').getByRole('img', { name: '3.75 out of 5' })
  assert.equal(await image.getAttribute('tabindex'), null)
  assert.equal(await cell('ReadOnly').locator('.lobe-rate__count').textContent(), '1,284 reviews')
  const disabled = slider('Disabled')
  assert.equal(await disabled.getAttribute('aria-disabled'), 'true')
  assert.equal(await disabled.getAttribute('tabindex'), '-1')
  await disabled.press('Home')
  await at('Disabled', 3)
  for (const [control, width] of [
    [image, '75%'],
    [disabled, '0%'],
  ]) {
    assert.equal(await control.locator('[data-value]').count(), 0)
    await control.locator('.lobe-rate__star').first().click()
    assert.equal(
      await control
        .locator('.lobe-rate__fill')
        .nth(3)
        .evaluate((el) => el.style.width),
      width,
    )
  }
  assert.deepEqual(await slider('Custom').locator('.lobe-rate__fill').allTextContents(), ['♥', '♥', '♥', '♥'])
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const engine = { chromium, firefox, webkit }[name]
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.setDefaultTimeout(5000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert(!requests.some((path) => /react|reference/i.test(path)))
      if (engine === chromium) {
        await page.goto(url)
        await exercise(page, 'reference')
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: Rate passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
