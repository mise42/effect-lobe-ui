import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/draggable-panel/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const cell = (name) => page.locator(`#${name} .${side}`)
  const right = cell('Right')
  const handle = right.getByRole('separator')
  const output = (text) => right.getByText(text, { exact: true }).waitFor()
  const value = async (cell, n) => {
    await cell.locator(`[role=separator][aria-valuenow="${n}"]`).waitFor()
    assert.equal(await cell.getByRole('separator').getAttribute('aria-valuetext'), `${n} pixels`)
  }
  await value(right, 180)
  assert.equal(await handle.getAttribute('aria-valuemin'), '120')
  assert.equal(await handle.getAttribute('aria-valuemax'), '260')
  assert.equal(await handle.getAttribute('aria-orientation'), 'vertical')
  const { x, y, width } = await handle.boundingBox()
  assert.equal(width, 16)
  const move = (dx) => page.mouse.move(x + width / 2 + dx, y + 24)
  await move(0)
  await page.mouse.down()
  await move(-2)
  assert.equal(await right.locator('aside').getAttribute('data-resizing'), 'false')
  await move(-120)
  await output('180 px · Δ 0 · commits 0 · last 260')
  assert.equal((await right.locator('aside').boundingBox()).width, 260)
  await move(115)
  await right.locator('aside').waitFor({ state: 'hidden' })
  await move(90)
  await output('180 px · Δ 0 · commits 0 · last 120')
  await page.mouse.up()
  await output('120 px · Δ -60 · commits 1 · last 120')
  await move(60)
  await page.mouse.down()
  await move(15)
  await output('120 px · Δ -60 · commits 1 · last 165')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await right.locator('aside[data-resizing=false]').waitFor()
  assert.equal((await right.locator('aside').boundingBox()).width, 120)
  assert.equal(await page.evaluate(() => document.body.style.userSelect), '')
  await move(60)
  await page.mouse.down()
  await move(130)
  await page.mouse.up()
  await output('120 px · Δ 0 · commits 2 · last 120')
  await handle.waitFor({ state: 'detached' })
  await right.locator('[inert]').waitFor({ state: 'attached' })
  await right.getByRole('button', { name: 'Expand panel' }).click()
  await value(right, 120)
  await handle.dblclick({ position: { x: 6, y: 25 } })
  await output('180 px · Δ 60 · commits 3 · last 180')
  await handle.focus()
  for (const [key, n] of [
    ['ArrowUp', 180],
    ['ArrowLeft', 190],
    ['Shift+ArrowRight', 140],
    ['PageUp', 190],
    ['PageDown', 140],
    ['End', 260],
    ['Home', 120],
  ]) {
    await page.keyboard.press(key)
    await value(right, n)
    assert(await handle.evaluate((el) => el === document.activeElement))
  }
  for (const key of ['Enter', 'Space']) {
    await handle.press(key)
    await handle.waitFor({ state: 'detached' })
    const toggle = right.getByRole('button', { name: 'Expand panel' })
    if (side === 'effect') assert(await toggle.evaluate((el) => el === document.activeElement))
    await toggle.press('Space')
    await value(right, 120)
  }
  const bottom = cell('Bottom')
  const bar = bottom.getByRole('separator')
  assert.equal(await bar.getAttribute('aria-orientation'), 'horizontal')
  const box = await bar.boundingBox()
  assert.equal(box.height, 8)
  await page.mouse.move(box.x + 34, box.y + 4)
  await page.mouse.down()
  await page.mouse.move(box.x + 54, box.y - 80)
  await page.mouse.up()
  await bottom.getByText('150 px · Δ 50 · commits 1 · last 150').waitFor()
  await bar.press('ArrowDown')
  await value(bottom, 140)
  await bar.press('Home')
  await value(bottom, 60)
  await bar.press('ArrowUp')
  await value(bottom, 70)
  const rtl = cell('RTL')
  assert.equal(await rtl.getByRole('button').count(), 0)
  await rtl.getByRole('separator').press('ArrowLeft')
  await value(rtl, 190)
  const parts = cell('Parts')
  await parts.getByRole('separator').press('ArrowRight')
  await value(parts, 190)
  await parts.locator('.lobe-draggable-panel__header button').click()
  await parts.getByRole('button', { name: 'Expand panel' }).click()
  await value(parts, 190)
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1500 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(4500)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (req) => requests.push(req.url()))
      await page.goto(url + '?native')
      await page.locator('#theme').focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await page.locator('#Right .effect [role=separator]:focus-visible').waitFor()
      assert(!requests.some((path) => /reference|react/i.test(path)))
      await exercise(page, 'effect')
      await page.goto(url)
      await page.locator('#theme').click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
      await exercise(page, 'reference')
      await exercise(page, 'effect')
      assert.deepEqual(errors, [])
      console.log(`${name}: DraggablePanel passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
