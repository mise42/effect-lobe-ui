import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/sortable-list/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function exercise(page, side) {
  const cell = page.locator(`#Controlled .${side}`)
  const refused = page.locator(`#Refused .${side}`)
  const rows = (root) => root.locator('ul.lobe-sortable-list > li')
  const handles = (root) => rows(root).locator('[data-cypress="draggable-handle"]')
  const initial = ['Amber', 'Blue', 'Coral']
  async function check(root, count, order = initial) {
    await root.getByText(`Requests: ${count}`, { exact: true }).waitFor()
    assert.deepEqual(await rows(root).allTextContents(), order)
    // Dnd-kit keeps the old overlay and row transforms until the drop animation ends.
    if (side === 'reference') {
      await root.evaluate(async (el) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        await Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished))
      })
    }
  }
  async function drag(root, body = false) {
    const start = await handles(root).first().boundingBox()
    const end = await handles(root).last().boundingBox()
    const x = start.x + (body ? 80 : start.width / 2)
    await page.mouse.move(x, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(x, end.y + end.height - 3, { steps: 10 })
  }
  const first = handles(cell).first()
  await first.click()
  const layout = (row) =>
    row.evaluate((el) => {
      const { gap, alignItems, flexDirection } = getComputedStyle(el)
      return [gap, alignItems, flexDirection]
    })
  assert.deepEqual(await layout(rows(cell).first()), ['12px', 'stretch', 'row'])
  assert.deepEqual(await layout(rows(refused).first()), ['4px', 'center', 'row'])
  if (side === 'effect') assert.equal(await first.getAttribute('aria-pressed'), 'false')
  await drag(cell, true)
  await page.mouse.up()
  await check(cell, 0)
  await drag(cell)
  if (side === 'effect') {
    const overlay = cell.locator('[popover]:popover-open li')
    await overlay.waitFor()
    assert.deepEqual(await layout(overlay), ['12px', 'stretch', 'row'])
  }
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await check(cell, 0)
  if (side === 'effect') {
    await drag(cell)
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await cell.locator('[popover]').waitFor({ state: 'detached' })
    await check(cell, 0)
  }
  await drag(cell)
  await page.mouse.up()
  await check(cell, 1, ['Blue', 'Coral', 'Amber'])
  const moved = handles(cell).last()
  await moved.focus()
  const keys = async (...names) => {
    for (const key of names) await page.keyboard.press(key, { delay: 40 })
  }
  await keys('Space', 'ArrowUp', 'Escape')
  await check(cell, 1, ['Blue', 'Coral', 'Amber'])
  await keys('Space', 'ArrowUp', 'ArrowUp', 'Enter')
  await check(cell, 2)
  assert(await first.evaluate((el) => el === document.activeElement))
  await keys('Space', 'ArrowUp', 'Space')
  await check(cell, 2)
  if (side === 'effect') {
    await keys('Enter', 'ArrowDown', 'Space')
    await check(cell, 3, ['Blue', 'Amber', 'Coral'])
  }
  await drag(refused)
  await refused.getByText('Moving Amber', { exact: true }).waitFor()
  await page.mouse.up()
  await check(refused, 1)
  await handles(refused).first().focus()
  await keys('Space', 'ArrowDown', 'Tab')
  await check(refused, 2)
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const engine = { chromium, firefox, webkit }[name]
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      page.setDefaultTimeout(4000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert(!requests.some((path) => /react|reference/i.test(path)))
      await page.goto(url)
      await exercise(page, 'reference')
      assert.deepEqual(errors, [])
      console.log(`${name}: SortableList passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
