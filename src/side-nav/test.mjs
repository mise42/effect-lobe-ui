import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/side-nav/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const sample = (id) => page.locator(`#${id} .${side}`)
  const part = (id, name) => sample(id).locator(`.lobe-draggable-side-nav__${name}`)
  const width = async (id, expected) => {
    const panel = part(id, 'container')
    await panel.waitFor()
    assert.equal(await panel.evaluate((el) => el.offsetWidth), expected, `${side} ${id}`)
  }
  const drag = async (id, distance, target, delta) => {
    const grip = part(id, 'resize-handle')
    await grip.scrollIntoViewIfNeeded()
    const { x, y, width } = await grip.boundingBox()
    const start = Math.floor(x + width / 2) + (id === 'Left' ? -2 : 2)
    await page.mouse.move(start, y + 36)
    await page.mouse.down()
    await page.mouse.move(start + distance, y + 36, { steps: 6 })
    await sample(id).getByText(`Dragging: ${target} (${delta})`, { exact: true }).waitFor()
    await page.mouse.up()
    await sample(id).getByText(`Width: ${target} (${delta})`, { exact: true }).waitFor()
  }
  await width('Left', 280)
  await width('Right', 80)
  assert.equal(await sample('Fixed').locator('[class*="__handle"], [class*="__resize-handle"]').count(), 0)
  const rail = sample('SideNav').locator('.lobe-side-nav')
  assert.deepEqual(await rail.evaluate((el) => [el.offsetWidth, el.offsetHeight]), [58, 640])
  assert.equal(await rail.locator('.lobe-side-nav__top-actions a').count(), 2)
  const toggle = part('Left', 'handle')
  if (side === 'effect') {
    await page.locator('#theme').focus()
    await page.keyboard.press('Tab')
    assert(await toggle.evaluate((el) => el.matches(':focus-visible')))
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  } else await toggle.click()
  await part('Left', 'header').getByText('L', { exact: true }).waitFor()
  await page.waitForTimeout(450)
  await width('Left', 64)
  await toggle.click()
  await page.waitForTimeout(650)
  await width('Left', 280)
  // Exactly one third of the distance from 64 to 280 stays expanded.
  await drag('Left', -144, 136, -144)
  await width('Left', 136)
  await drag('Left', 144, 280, 144)
  await drag('Left', 90, 320, 40)
  await width('Left', 320)
  await drag('Left', -200, 120, -200)
  await page.waitForTimeout(650)
  await width('Left', 64)
  await toggle.click()
  await page.waitForTimeout(650)
  await width('Left', 320)
  await drag('Right', -130, 210, 130)
  await page.waitForTimeout(650)
  await width('Right', 210)
  assert.equal(await part('Right', 'footer').textContent(), '3 collections')
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      const errors = [],
        requests = []
      page.setDefaultTimeout(4000)
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert(!requests.some((path) => /react|reference/i.test(path)))
      if (name === 'chromium') {
        await page.goto(url)
        await page.locator('#theme').click()
        await exercise(page, 'reference')
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: SideNav and DraggableSideNav OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
