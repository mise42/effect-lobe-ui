import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'warn', preview: { host: '127.0.0.1', port: 0 } })
async function check(browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const home = server.resolvedUrls.local[0]
  await page.goto(home)
  const path = 'src/site-layout/demo.html'
  assert.equal(await page.locator(`a[href="${path}"]`).count(), 1)
  await page.goto(new URL(`${path}?native`, home).href)
  const trigger = page.locator('.lobe-burger')
  await trigger.waitFor()
  const columns = () =>
    page
      .locator('.lobe-grid')
      .evaluateAll((grids) => grids.map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length))
  for (const [width, expected] of [
    [1200, [3, 4]],
    [576, [2, 3]],
    [575, [2, 3]],
    [360, [1, 2]],
  ]) {
    await page.setViewportSize({ width, height: 720 })
    assert.deepEqual(await columns(), expected, `columns at ${width}`)
    const logo = await page.locator('.lobe-header__logo').boundingBox()
    assert.equal((await trigger.boundingBox()).x < logo.x, width <= 575)
    assert.ok(logo.y >= 0 && (await page.locator('#theme').boundingBox()).y >= 0)
  }
  await trigger.focus()
  await page.keyboard.press('Enter')
  const panel = page.getByRole('dialog')
  await page.waitForSelector('[role=dialog]:not([data-starting-style])')
  assert.equal((await panel.boundingBox()).y, 64)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await panel.getByRole('separator').count(), 1)
  assert.equal(await panel.locator('.lobe-list__marker svg').count(), 1)
  assert.equal(await panel.locator('[aria-current]').innerText(), 'Overview')
  await page.keyboard.press('Tab')
  await page.waitForSelector('.lobe-drawer__close:focus')
  await panel.locator('[aria-disabled]').press('Enter')
  assert.ok(await panel.isVisible())
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  await page.waitForSelector('.lobe-burger:focus')
  await trigger.click()
  await panel.getByRole('button', { name: 'Close menu' }).click()
  await panel.waitFor({ state: 'hidden' })
  await trigger.click()
  await panel.getByText('Typography').click()
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await page.locator('h1').innerText(), 'Typography')
  await page.locator('#theme').click()
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await page.getByText('Fullscreen').click()
  await trigger.click()
  await panel.waitFor()
  assert.equal((await panel.boundingBox()).height, 720)
  assert.equal(await panel.locator('.lobe-list__marker,[role=separator]').count(), 0)
  assert.equal(await panel.locator('.lobe-burger__footer').count(), 1)
  assert.equal(await panel.locator('[aria-current]').innerText(), 'Typography')
  await panel.getByRole('button', { name: 'Close menu' }).click()
  await panel.waitFor({ state: 'hidden' })
  await trigger.click()
  await panel.getByRole('link', { name: 'Colors' }).click()
  await panel.waitFor({ state: 'hidden' })
  assert.equal(new URL(page.url()).hash, '#colors')
  assert.equal(await page.locator('h1').innerText(), 'Colors')
  assert.deepEqual(errors, [])
  console.log(`${browser.browserType().name()}: PASS Grid, Header, Burger`)
}
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      await check(browser)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
