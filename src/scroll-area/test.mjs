import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/scroll-area/demo.html', server.resolvedUrls.local[0]).href

async function check(page) {
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url + '?native')
  const list = page.getByRole('region', { name: 'List' })
  const grid = page.getByRole('region', { name: 'Grid' })
  const panel = page.locator('#both .effect .panel')
  const corner = panel.locator('.lobe-scroll-area__corner')
  await corner.waitFor()
  assert.equal(await page.locator('.reference > *').count(), 0)
  assert.equal(
    await list.locator('.lobe-scroll-area__content').evaluate((el) => getComputedStyle(el).minWidth),
    '0px',
  )
  assert.equal(await page.locator('#vertical .lobe-scroll-area__scrollbar').count(), 1)
  assert.equal(await panel.locator('.lobe-scroll-area__scrollbar').count(), 2)
  assert.notEqual(await grid.evaluate((el) => getComputedStyle(el).maskImage), 'none')

  await grid.hover()
  for (const [axis, dx, dy] of [
    ['horizontal', 60, 0],
    ['vertical', 0, 35],
  ]) {
    const thumb = panel.locator(`.lobe-scroll-area__thumb[data-orientation=${axis}]`)
    await thumb.hover()
    const { x, y, width, height } = await thumb.boundingBox()
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 5 })
    await page.mouse.up()
    const [left, top] = await grid.evaluate((el) => [el.scrollLeft, el.scrollTop])
    assert(left > 60)
    assert(dy ? top > 35 : top === 0)
  }
  await grid.evaluate((el) => el.scrollTo(0, 0))
  await panel.locator('[role=region]:not([data-overflow-x-start]):not([data-overflow-y-start])').waitFor()
  await list.focus()
  await page.keyboard.press('Tab')
  assert(await grid.evaluate((el) => el === document.activeElement))
  await page.keyboard.press('ArrowRight')
  await panel.locator('[role=region][data-overflow-x-start]').waitFor()
  await page.keyboard.press('ArrowDown')
  await panel.locator('[role=region][data-overflow-x-start][data-overflow-y-start]').waitFor()
  assert(await grid.evaluate((el) => el.scrollTop > 0 && el.scrollLeft > 0))
  await page.keyboard.press('End')
  await panel.locator('[role=region]:not([data-overflow-y-end])').waitFor()
  assert(await grid.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 1))

  // Change the content, then only the viewport. The same focused node must survive both.
  await grid.locator('.sample').evaluate((el) => (el.style.display = 'none'))
  await panel.locator('[tabindex="-1"]').waitFor()
  assert.equal(await panel.locator('.lobe-scroll-area__scrollbar').count(), 0)
  assert.equal(await corner.count(), 0)
  await grid.locator('.sample').evaluate((el) => (el.style.display = ''))
  await corner.waitFor()
  await panel.evaluate((el) => (el.style.height = '800px'))
  await corner.waitFor({ state: 'detached' })
  assert.equal(
    await panel.locator('.lobe-scroll-area__scrollbar').getAttribute('data-orientation'),
    'horizontal',
  )
  assert.equal(await grid.getAttribute('tabindex'), '0')
  assert(await grid.evaluate((el) => el === document.activeElement))
  await panel.evaluate((el) => (el.style.height = ''))
  await corner.waitFor()
  assert.deepEqual(errors, [])
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      await check(await browser.newPage())
      console.log(`${engine.name()}: ScrollArea keyboard, both axes and resize passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
