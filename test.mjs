import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const failures = []
async function check(label, run) {
  try {
    await run()
    console.log('PASS', label)
  } catch (error) {
    failures.push(label)
    console.error('FAIL', label, error)
  }
}

async function suite(browser, engine) {
  const out = engine === 'chromium' ? 'test-results/screenshots' : `test-results/screenshots/${engine}`
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const native = (id) => page.locator(`#${id} .effect`)
  const press = (key) => page.keyboard.press(key)
  const capture = (name) =>
    page.screenshot({
      path: `${out}/${page.url().includes('?native') && name !== 'native' ? 'native-' : ''}${name}.png`,
      fullPage: true,
      animations: 'disabled',
    })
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

  function difference(name, [a, b]) {
    assert.equal(a.width, b.width, name)
    assert.equal(a.height, b.height, name)
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.05,
      includeAA: true,
    })
    const pixels = a.width * a.height
    writeFileSync(`${out}/${name}.png`, PNG.sync.write(diff))
    return { changed, pixels, percent: +((100 * changed) / pixels).toFixed(3) }
  }

  async function compare(theme) {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    await capture(theme)
    const results = {}
    const rows = await page.locator('#matrix > section').all()
    assert.equal(rows.length, 8)
    for (const row of rows) {
      const name = await row.getAttribute('id')
      const images = []
      for (const side of ['reference', 'effect']) {
        const cell = row.locator(`.${side}`)
        await cell.locator(':scope > *').first().waitFor()
        const { x, y, width, height } = await cell.boundingBox()
        const clip = { x: x + 25, y: Math.floor(y) + 18, width: width - 49, height: Math.ceil(height) - 36 }
        images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
      }
      results[name] = difference(`${theme}-${name}`, images)
    }
    console.log(engine, theme, results)
    return results
  }

  async function popups(theme) {
    const results = {}
    for (const [id, selector, width, height] of [
      ['Select', '[role=listbox]', 184, 168],
      ['DatePicker', '.lobe-picker-dropdown, .lobe-date-popup', 389, 368],
      ['DropdownMenu', '[role=menu]', 164, 136],
      ['Modal', '[role=dialog]', 560, 192],
    ]) {
      const images = []
      const name = `${theme}-${id}-open`
      for (const side of ['reference', 'effect']) {
        const cell = page.locator(`#${id} .${side}`)
        const control = cell.locator(id === 'DatePicker' && side === 'reference' ? 'input' : 'button').first()
        await control.click()
        await page.mouse.move(0, 0)
        const popup = page.locator(selector).filter({ visible: true })
        await popup.waitFor()
        await page.waitForFunction(
          () =>
            !document
              .getAnimations()
              .some(
                (animation) =>
                  animation.playState === 'running' &&
                  animation.effect?.getComputedTiming().endTime < Infinity,
              ),
        )
        // Compare the same region around each trigger (or the viewport center), not resized panels.
        const row = await cell.boundingBox()
        const { width: vw, height: vh } = page.viewportSize()
        const x = id === 'Modal' ? (vw - width) / 2 : row.x + 13
        const y = id === 'Modal' ? (vh - height) / 2 : Math.floor(row.y) + 6
        const image = await page.screenshot({
          path: `${out}/${name}-${side}.png`,
          clip: { x, y, width, height },
          animations: 'disabled',
        })
        const panel =
          id === 'Modal' && side === 'reference'
            ? popup.locator(':scope > *').filter({ hasText: 'Publish project?' })
            : popup
        const box = await panel.boundingBox()
        assert(
          box.x >= x && box.y >= y && box.x + box.width <= x + width && box.y + box.height <= y + height,
          `${name}-${side} clipped: ${JSON.stringify(box)}`,
        )
        images.push(PNG.sync.read(image))
        await press('Escape')
        await popup.waitFor({ state: 'hidden' })
        await focused(control)
      }
      results[id] = difference(name, images)
    }
    console.log(engine, theme, 'open', results)
    return results
  }

  async function interactions() {
    const buttons = native('Button').getByRole('button')
    await buttons.first().press('Enter')
    await native('Button').getByText('Saved', { exact: true }).waitFor()
    await press('Tab')
    await focused(buttons.nth(1))
    await press('Space')
    await native('Button').getByText('Save', { exact: true }).waitFor()
    assert(await buttons.last().isDisabled())
    await press('Tab')
    const referenceInput = page.locator('#Input .reference input')
    if (await referenceInput.count()) {
      await focused(referenceInput)
      await press('Tab')
    }
    const input = native('Input').getByRole('textbox')
    await focused(input)
    await page.keyboard.type('Atlas')
    await press('Backspace')
    assert.equal(await input.inputValue(), 'Atla')
    for (const [name, key, expected] of [
      ['Select', 'ArrowDown', 'Engineering'],
      ['DatePicker', 'ArrowRight', '19'],
      ['DropdownMenu', 'ArrowDown', 'Archive'],
    ]) {
      const row = native(name)
      const trigger = row.locator('button').first()
      const popupFocus = row.locator('[role=option]:focus, [role=menuitem]:focus, td button:focus')
      await trigger.press('Enter')
      await row.locator('[aria-expanded=true]').waitFor()
      await popupFocus.waitFor()
      await press(key)
      await focused(
        row
          .getByText(expected, { exact: true })
          .locator('xpath=ancestor-or-self::*[@role="option" or @role="menuitem" or self::button][1]'),
      )
      await capture(name)
      await press('Enter')
      await row.locator('[aria-expanded=false]').waitFor()
      await focused(trigger)
      if (name === 'DatePicker') assert.equal(await row.locator('input').inputValue(), '2026-06-19')
      else assert.equal(await (name === 'Select' ? trigger : row.locator('output')).innerText(), expected)
      await press('Enter')
      await row.locator('[aria-expanded=true]').waitFor()
      await popupFocus.waitFor()
      await press('Escape')
      await row.locator('[aria-expanded=false]').waitFor()
      await focused(trigger)
    }
    const open = native('Modal').getByText('Open dialog')
    await open.press('Enter')
    const dialog = page.getByRole('dialog')
    await focused(dialog.getByText('Cancel'))
    await capture('Modal')
    for (const name of ['Publish', 'Close', 'Cancel']) {
      await press('Tab')
      await focused(dialog.getByRole('button', { name }))
    }
    await press('Escape')
    await focused(open)
    await dialog.waitFor({ state: 'hidden' })
    const form = native('Form')
    const email = form.getByRole('textbox')
    await form.getByText('Submit').press('Enter')
    await form.getByText('Email is required.').waitFor()
    await focused(email)
    await email.fill('x@y')
    await press('Enter')
    await form.getByText('Enter a valid email address.').waitFor()
    assert.equal(await email.getAttribute('aria-invalid'), 'true')
    await capture('invalid')
    await email.fill('dev+test@example.org')
    await press('Enter')
    await form.getByText('Submitted successfully.').waitFor()
    const table = native('Table')
    for (const [direction, values] of [
      ['ascending', ['8', '12', '24']],
      ['descending', ['24', '12', '8']],
    ]) {
      await table.getByRole('button').press('Enter')
      await table.locator(`th[aria-sort=${direction}]`).waitFor()
      assert.deepEqual(await table.locator('td:last-child').allTextContents(), values)
    }
    await capture('submitted')
  }

  const results = { open: {} }
  await page.goto(url, { waitUntil: 'networkidle' })
  const color = () =>
    native('Button')
      .locator('button')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor)
  const before = await color()
  for (const theme of ['light', 'dark']) {
    await check(`${engine} ${theme} default`, async () => {
      if (theme === 'dark') await page.click('#theme')
      results[theme] = await compare(theme)
      if (theme === 'dark') assert.notEqual(await color(), before)
    })
    await check(`${engine} ${theme} open`, async () => {
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      results.open[theme] = await popups(theme)
    })
    if (!results.open[theme]) await page.reload({ waitUntil: 'networkidle' })
  }
  writeFileSync(`${out}/diff.json`, JSON.stringify(results, null, 2))
  await check(`${engine} comparison keyboard and focus`, interactions)
  await check(`${engine} standalone keyboard and focus`, async () => {
    const scripts = []
    page.on('request', (req) => {
      if (req.resourceType() === 'script') scripts.push(req.url())
    })
    await page.goto(url + '?native', { waitUntil: 'networkidle' })
    assert.equal(await page.locator('.reference > *').count(), 0)
    assert(scripts.every((path) => !path.includes('reference-')))
    console.log('Standalone scripts', scripts)
    await capture('native')
    await interactions()
  })
  assert.deepEqual(errors, [])
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    await check(`${engine.name()} launch and page errors`, async () => {
      const browser = await engine.launch(engine === chromium ? { executablePath } : {})
      try {
        await suite(browser, engine.name())
      } finally {
        await browser.close()
      }
    })
  }
} finally {
  await server.close()
}
assert.deepEqual(failures, [])
