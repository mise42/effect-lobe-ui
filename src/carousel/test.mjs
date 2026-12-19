import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/carousel/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const cell = (name) => page.locator(`#${name} .${side}`)
  const loop = cell('Loop')
  const current = async (root, number) => {
    await root.locator(`[aria-current=true][aria-label="Go to slide ${number}"]`).waitFor()
    assert.equal(await root.locator('[inert][aria-hidden=true]').count(), 2)
    assert.equal(await root.getByRole('group').getAttribute('aria-label'), `${number} of 3`)
  }
  await current(loop, 2)
  const next = loop.getByLabel('Next slide')
  await next.press('Enter')
  await current(loop, 3)
  await page.keyboard.press('Space')
  await current(loop, 1)
  assert(await next.evaluate((el) => document.activeElement === el))
  await page.keyboard.press('Tab')
  assert(await loop.getByLabel('Go to slide 1').evaluate((el) => document.activeElement === el))
  await page.keyboard.press('Enter')
  await loop.getByLabel('Previous slide').click()
  await current(loop, 3)
  await loop.getByText('Reset').click()
  await current(loop, 1)
  const viewport = loop.locator('.lobe-carousel__viewport')
  async function swipe(dx, pointerType = 'touch', cancel = false) {
    await viewport.dispatchEvent('pointerdown', { pointerType, clientX: 100 })
    if (cancel) await viewport.dispatchEvent('pointercancel', { pointerType })
    await viewport.dispatchEvent('pointerup', { pointerType, clientX: 100 + dx })
  }
  await swipe(-39)
  await swipe(-90, 'mouse')
  await swipe(-60, 'touch', true)
  await swipe(-40)
  await current(loop, 2)
  await swipe(40)
  await current(loop, 1)
  assert.equal(await loop.locator('output').textContent(), '1 / 3 · 6 changes')
  const controlled = cell('Controlled')
  assert(await controlled.getByLabel('Previous slide').isDisabled())
  await controlled.getByLabel('Go to slide 2').click()
  await current(controlled, 2)
  await controlled.locator('.lobe-carousel__viewport[style*="120px"]').waitFor()
  await controlled.getByLabel('Next slide').click()
  await current(controlled, 3)
  assert(await controlled.getByLabel('Next slide').isDisabled())
  const scroll = cell('Scroll')
  const track = scroll.locator('.lobe-carousel__track')
  assert.equal(await track.getAttribute('tabindex'), '0')
  assert.equal(await scroll.locator('.lobe-carousel__dot').count(), 0)
  await scroll.getByLabel('Next slide').click()
  await scroll.getByText('2 / 3 · 1 changes').waitFor()
  await scroll.getByLabel('Previous slide').click()
  await scroll.getByText('1 / 3 · 2 changes').waitFor()
}

async function autoplay(page) {
  const cell = page.locator('#Autoplay .effect')
  const pending = (n) => page.waitForFunction((n) => window.pending.size === n, n)
  await pending(1)
  await cell.getByRole('region').hover()
  await cell.locator('[aria-live=polite]').waitFor()
  await pending(0)
  const before = await cell.locator('output').textContent()
  await page.mouse.move(0, 0)
  await pending(1)
  await cell.locator('output').filter({ hasNotText: before }).waitFor()
  await pending(1)
  await cell.getByText('Pause').click()
  await pending(0)
  await cell.getByText('Play').click()
  await pending(1)
  await cell.getByText('Unmount').click()
  await pending(0)
  // Remounting under the pointer would immediately pause the new carousel.
  await page.mouse.move(0, 0)
  await cell.getByText('Mount', { exact: true }).press('Enter')
  await pending(1)
  await cell.getByText('Unmount').click()
  await pending(0)
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const engine = { chromium, firefox, webkit }[name]
    const browser = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME_PATH } : {},
    )
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.setDefaultTimeout(6000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      // Count live autoplay timers, including leaks whose callbacks no longer reach the view.
      await page.addInitScript(() => {
        const schedule = window.setTimeout,
          clear = window.clearTimeout
        const pending = (window.pending = new Set())
        window.setTimeout = (fn, ms, ...args) => {
          if (ms !== 2500) return schedule(fn, ms, ...args)
          const id = schedule(() => {
            pending.delete(id)
            fn(...args)
          }, ms)
          pending.add(id)
          return id
        }
        window.clearTimeout = (id) => {
          pending.delete(id)
          clear(id)
        }
      })
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      await autoplay(page)
      assert(!requests.some((path) => /react|reference/i.test(path)))
      await page.goto(url)
      await exercise(page, 'reference')
      assert.deepEqual(errors, [])
      console.log(`${name}: Carousel passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
