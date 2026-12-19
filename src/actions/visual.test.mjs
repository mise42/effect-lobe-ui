// Compares the Lobe reference and native Effect cells of src/actions/demo.html, closed and open.
// Usage: node src/actions/visual.test.mjs
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { preview } from 'vite'

const server = await preview({
  root: process.cwd(),
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/actions/demo.html', server.resolvedUrls.local[0]).href
const out = 'test-results/screenshots/actions'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const page = await browser.newPage({
  viewport: { width: 1280, height: 1200 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(url, { waitUntil: 'networkidle' })
await page.locator('#Popover .reference > *').first().waitFor()
// Tooltips are out of scope: the reference Button shows one on focus.
await page.addStyleTag({ content: '.lobe-tooltip-positioner, [role=tooltip] { display: none !important }' })

const diff = (a, b, name) => {
  const width = Math.min(a.width, b.width)
  const height = Math.min(a.height, b.height)
  const crop = (img) => {
    if (img.width === width && img.height === height) return img
    const c = new PNG({ width, height })
    PNG.bitblt(img, c, 0, 0, width, height, 0, 0)
    return c
  }
  const [x, y] = [crop(a), crop(b)]
  const d = new PNG({ width, height })
  const changed = pixelmatch(x.data, y.data, d.data, width, height, { threshold: 0.05, includeAA: true })
  writeFileSync(`${out}/${name}-diff.png`, PNG.sync.write(d))
  writeFileSync(`${out}/${name}-reference.png`, PNG.sync.write(x))
  writeFileSync(`${out}/${name}-effect.png`, PNG.sync.write(y))
  return changed
}

async function closed(theme) {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  const results = {}
  for (const name of ['Icon', 'Popover', 'ActionIcon']) {
    const images = []
    for (const side of ['reference', 'effect']) {
      const cell = page.locator(`#${name} .${side}`)
      const { x, y, width, height } = await cell.boundingBox()
      const clip = { x: x + 25, y: Math.floor(y) + 18, width: width - 49, height: Math.ceil(height) - 36 }
      images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
    }
    results[name] = diff(...images, `${theme}-${name}`)
  }
  return results
}

// Opens each side's popup the same way, then crops the same box relative to its trigger.
async function openPopover(theme) {
  const shots = []
  let box
  for (const side of ['reference', 'effect']) {
    await page.mouse.move(0, 0)
    const button = page.locator(`#Popover .${side} button`).first()
    await button.click()
    await page.mouse.move(0, 0)
    const surface = page.locator('[role=dialog]:visible').first()
    await surface.waitFor()
    await page.waitForTimeout(300)
    const t = await button.boundingBox()
    if (!box) {
      const p = await surface.boundingBox()
      const left = Math.min(t.x, p.x) - 24
      const top = Math.min(t.y, p.y) - 16
      box = {
        dx: left - t.x,
        dy: top - t.y,
        width: Math.max(t.x + t.width, p.x + p.width) + 24 - left,
        height: Math.max(t.y + t.height, p.y + p.height) + 32 - top,
      }
    }
    const clip = { x: t.x + box.dx, y: t.y + box.dy, width: box.width, height: box.height }
    shots.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
    await page.keyboard.press('Escape')
    await surface.waitFor({ state: 'hidden' })
    await page.locator('body').focus()
    await page.evaluate(() => document.activeElement?.blur())
  }
  return diff(...shots, `${theme}-Popover-open`)
}

const results = {}
for (const theme of ['light', 'dark']) {
  if (theme === 'dark') await page.click('#theme')
  await page.screenshot({ path: `${out}/${theme}-page.png`, fullPage: true, animations: 'disabled' })
  results[theme] = {
    ...(await closed(theme)),
    'Popover-open': await openPopover(theme),
  }
}
writeFileSync(`${out}/diff.json`, JSON.stringify(results, null, 2))
console.log(JSON.stringify(results))
await browser.close()
await server.close()
assert.deepEqual(errors, [])
for (const theme of Object.values(results))
  assert.deepEqual(Object.keys(theme), ['Icon', 'Popover', 'ActionIcon', 'Popover-open'])
