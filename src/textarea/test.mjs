import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/textarea'
mkdirSync(out, { recursive: true })
const rowIds = ['TextArea']

const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const url = server.resolvedUrls.local[0] + 'src/textarea/demo.html'
const page = await browser.newPage({
  viewport: { width: 1280, height: 1200 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(4000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const cell = (id, side) => page.locator(`#${id} .${side}`)
const press = (key) => page.keyboard.press(key)
const isNative = () => page.url().includes('?native')
const capture = (name) =>
  page.screenshot({
    path: `${out}/${isNative() && name !== 'native' ? 'native-' : ''}${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
const settle = () =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const height = async (locator) => {
  await settle()
  return locator.evaluate((el) => el.getBoundingClientRect().height)
}
const near = (actual, expected, message) =>
  assert(Math.abs(actual - expected) <= 1, `${message}: effect ${actual}px vs reference ${expected}px`)
// Waits out the root's 150ms border transition before reading the color.
const rootBorder = (textarea) =>
  textarea.evaluate(async (el) => {
    await Promise.all(el.parentElement.getAnimations().map((a) => a.finished))
    return getComputedStyle(el.parentElement).borderTopColor
  })
// Resolves --lobe-color-primary on the textarea root; null when the variable is not defined there.
const primaryOnRoot = (textarea) =>
  textarea.evaluate((el) => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--lobe-color-primary, rgb(1, 2, 3))'
    el.parentElement.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color === 'rgb(1, 2, 3)' ? null : color
  })
const blur = async () => {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.activeElement?.blur())
  await settle()
}
const focused = async (locator) =>
  locator.evaluate(
    (el) =>
      new Promise((resolve, reject) => {
        const start = performance.now()
        function check() {
          if (document.activeElement === el) return resolve(true)
          if (performance.now() - start > 1500)
            return reject(
              new Error(
                `Expected ${el.outerHTML.slice(0, 120)}, focused ${document.activeElement.outerHTML.slice(0, 120)}`,
              ),
            )
          requestAnimationFrame(check)
        }
        check()
      }),
  )

async function compare(theme) {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await capture(theme)
  const results = {}
  const rows = await page.locator('#matrix > section').all()
  assert.equal(rows.length, rowIds.length)
  for (const row of rows) {
    const name = await row.getAttribute('id')
    const images = []
    for (const side of ['reference', 'effect']) {
      const c = row.locator(`.${side}`)
      await c.locator(':scope > *').first().waitFor()
      const { x, y, width, height } = await c.boundingBox()
      const clip = {
        x: x + 25,
        y: Math.floor(y) + 18,
        width: width - 49,
        height: Math.ceil(height) - 36,
      }
      images.push(PNG.sync.read(await page.screenshot({ clip, fullPage: true, animations: 'disabled' })))
    }
    const [a, b] = images
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.05,
      includeAA: true,
    })
    const pixels = a.width * a.height
    results[name] = {
      changed,
      pixels,
      percent: +((100 * changed) / pixels).toFixed(3),
    }
    writeFileSync(`${out}/${theme}-${name}.png`, PNG.sync.write(diff))
  }
  console.log(theme, results)
  return results
}

// Values measured on the Effect side in comparison mode, re-checked in ?native mode.
const measured = {}

async function textArea(compareMode) {
  const c = cell('TextArea', 'effect')
  const note = c.getByRole('textbox', { name: '留言' })
  const submit = c.getByRole('button', { name: '发送', exact: true })
  const invalid = c.getByRole('textbox', { name: '必填说明' })
  const disabled = c.getByRole('textbox', { name: '禁用示例' })
  assert.equal(await note.getAttribute('maxlength'), '500')
  assert.equal(await note.getAttribute('placeholder'), '输入留言内容')
  assert.equal(await invalid.getAttribute('rows'), '3')
  assert.equal(await invalid.getAttribute('aria-invalid'), 'true')
  assert(await disabled.isDisabled(), '禁用示例 disabled')
  assert.equal(await disabled.inputValue(), '不可编辑的留言')
  assert(await submit.isDisabled(), '发送 initially disabled')

  await blur()
  const initial = await height(note)
  const defaultBorder = await rootBorder(note)
  const invalidBorder = await rootBorder(invalid)
  assert.notEqual(invalidBorder, defaultBorder, 'invalid root border differs from default')
  if (compareMode) {
    const r = cell('TextArea', 'reference')
    const refNote = r.getByRole('textbox', { name: '留言' })
    near(initial, await height(refNote), 'note initial height')
    assert.equal(
      invalidBorder,
      await rootBorder(r.getByRole('textbox', { name: '必填说明' })),
      'invalid border',
    )
    await refNote.fill(Array.from({ length: 12 }, (_, i) => `第${i + 1}行`).join('\n'))
    measured.refCap = await height(refNote)
    await refNote.click()
    await settle()
    measured.refFocusBorder = await rootBorder(refNote)
    await refNote.fill('')
    await blur()
    measured.initial = initial
  } else near(initial, measured.initial, 'note initial height (native vs comparison)')

  await note.click()
  await focused(note)
  await settle()
  const focusBorder = await rootBorder(note)
  const primary = await primaryOnRoot(note)
  assert(primary || compareMode, '--lobe-color-primary resolves on the textarea root')
  if (primary) assert.equal(focusBorder, primary, 'focused border is --lobe-color-primary')
  if (compareMode) assert.equal(focusBorder, measured.refFocusBorder, 'focused border matches reference')

  await page.keyboard.type('   ')
  assert(await submit.isDisabled(), '发送 disabled for whitespace')
  await note.fill('')
  await page.keyboard.type('第一行')
  assert(await submit.isEnabled(), '发送 enabled with text')
  const before = page.url()
  await press('Enter')
  await page.keyboard.type('第二行')
  assert.equal(await note.inputValue(), '第一行\n第二行', 'Enter inserts a newline only')
  assert.equal(page.url(), before)
  await focused(note)
  // Two lines still fit the 2-row minimum, so add a third before checking growth.
  await press('Enter')
  await page.keyboard.type('第三行')
  assert((await height(note)) > initial, 'note grows with content')

  await press('Tab')
  await focused(submit)
  await press('Tab')
  await focused(invalid)
  await press('Tab')
  assert(!(await disabled.evaluate((el) => el === document.activeElement)), 'disabled 禁用示例 is skipped')

  await note.fill(Array.from({ length: 12 }, (_, i) => `第${i + 1}行`).join('\n'))
  const cap = await height(note)
  if (compareMode) {
    near(cap, measured.refCap, 'note 6-row cap')
    measured.cap = cap
  } else near(cap, measured.cap, 'note 6-row cap (native vs comparison)')
  const overflow = await note.evaluate((el) => [el.scrollHeight, el.clientHeight])
  assert(overflow[0] > overflow[1], `note scrolls at cap (${overflow})`)

  await note.fill('')
  await note.click()
  await page.keyboard.insertText('字'.repeat(600))
  assert.equal((await note.inputValue()).length, 500, 'maxlength 500')
  await capture('TextArea')
  await note.fill('')
  await blur()
}

try {
  await page.goto(url, { waitUntil: 'networkidle' })
  assert.deepEqual(await page.locator('#matrix > section').evaluateAll((s) => s.map((e) => e.id)), rowIds)
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  const light = await compare('light')
  const startTheme = await theme()
  await page.click('#theme')
  assert.notEqual(await theme(), startTheme, '#theme toggles data-theme')
  const dark = await compare('dark')
  writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
  for (const result of [light, dark]) assert.deepEqual(Object.keys(result), rowIds)
  await page.click('#theme')
  await textArea(true)

  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.reference > *').count(), 0)
  const leaked = scripts.filter((path) => /reference|@lobehub|react-dom/i.test(path))
  assert.deepEqual(leaked, [], 'no reference scripts in ?native')
  await capture('native')
  await textArea(false)
  assert.deepEqual(errors, [])
  console.log('Summary', {
    light: Object.fromEntries(Object.entries(light).map(([k, v]) => [k, v.changed])),
    dark: Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, v.changed])),
    measured,
    nativeScripts: scripts.length,
  })
  console.log('TextArea sizing, focus and validation passed in both modes')
} finally {
  await browser.close()
  await server.close()
}
