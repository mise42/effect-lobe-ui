import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const page = await browser.newPage({ viewport: { width: 1280, height: 940 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(4000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
let dialogs = 0
page.on('filechooser', () => dialogs++)
const batch = [
  ['wrong.bin', 'application/octet-stream', 'x'],
  ['empty.txt', 'text/plain', ''],
  ['broken.json', 'application/json', '{'],
  ['one.TXT', '', 'x'],
  ['two.png', 'image/png', 'y'],
  ['extra.json', 'application/json', '{}'],
]
const drag = (zone, type, items = batch) =>
  zone.evaluate(
    (el, { type, items }) => {
      const dataTransfer = new DataTransfer()
      for (const [name, mime, body] of items) dataTransfer.items.add(new File([body], name, { type: mime }))
      return el.dispatchEvent(new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true }))
    },
    { type, items },
  )
const settle = () =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const url = server.resolvedUrls.local[0] + 'src/upload/demo.html'
try {
  await page.goto(url)
  for (const side of ['reference', 'effect']) {
    const cell = page.locator(`#UploadDragger .${side}`)
    const zone = cell.locator('.lobe-upload').first()
    await drag(zone, 'dragenter')
    await cell.locator('[data-drag-over]').waitFor()
    await drag(zone, 'dragleave')
    await cell.locator('[data-drag-over]').waitFor({ state: 'detached' })
    await drag(zone, 'dragenter')
    assert.equal(await drag(zone, 'drop'), false)
    await cell.getByText('1 · one.TXT, two.png', { exact: true }).waitFor()
    assert.equal(await cell.locator('[data-drag-over]').count(), 0)
    if (side === 'effect')
      assert.equal(await cell.locator('output').getAttribute('data-changes'), 'one.TXT/2;two.png/2;')
  }
  await page.goto(url + '?native')
  const picker = page.locator('#Upload .effect button').first()
  const zones = page.locator('#UploadDragger .effect button')
  const output = page.locator('#UploadDragger output')
  await picker.waitFor()
  assert.equal(await page.locator('.reference > *').count(), 0)
  await page.locator('#theme').click()
  await page.keyboard.press('Tab')
  assert(
    await picker.evaluate(
      (el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid',
    ),
  )
  for (const [i, key] of ['Enter', 'Space', null].entries()) {
    const [dialog] = await Promise.all([
      page.waitForEvent('filechooser'),
      key ? picker.press(key) : picker.click(),
    ])
    assert(dialog.isMultiple())
    await dialog.setFiles(
      batch.map(([name, mimeType, body]) => ({ name, mimeType, buffer: Buffer.from(body) })),
    )
    await page.getByText(`${i + 1} · one.TXT, two.png`, { exact: true }).waitFor()
    assert.equal(dialogs, i + 1)
  }
  const directory = page.locator('input[webkitdirectory]')
  await directory.evaluate((el) => {
    const data = new DataTransfer()
    data.items.add(new File(['x'], 'dir.txt'))
    el.files = data.files
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.getByText('4 · dir.txt', { exact: true }).waitFor()
  assert.equal(await directory.inputValue(), '')
  for (const disabled of [page.locator('#Upload .effect button').last(), zones.last()]) {
    assert.equal(await disabled.getAttribute('tabindex'), '-1')
    await disabled.evaluate((el) => el.click())
  }
  await drag(zones.last(), 'dragenter')
  await settle()
  assert.equal(await zones.last().getAttribute('data-drag-over'), null)
  assert.equal(await drag(zones.last(), 'drop'), false)
  await zones.nth(1).click()
  await zones.nth(1).press('Space')
  await drag(zones.first(), 'drop', batch.slice(0, 3))
  await settle()
  assert.equal(dialogs, 3)
  assert.equal(await output.textContent(), '未选择文件')
  await drag(zones.nth(1), 'drop', batch.slice(-1))
  await page.getByText('1 · extra.json', { exact: true }).waitFor()
  assert(await zones.nth(1).evaluate((el) => document.activeElement === el))
  assert.deepEqual(errors, [])
  console.log(
    'Upload and UploadDragger: selection, drag/drop, disabled, filtering, failed checks and recovery passed',
  )
} finally {
  await browser.close()
  await server.close()
}
