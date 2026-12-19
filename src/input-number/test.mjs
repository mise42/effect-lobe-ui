import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const rowIds = ['Basic', 'Step', 'Bounds', 'Variants']

const executablePath =
  process.env.CHROME_PATH
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const url = new URL('/src/input-number/demo.html', server.resolvedUrls.local[0]).href
async function check(browser) {
  const out = `test-results/screenshots/input-number/${browser.browserType().name()}`
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1500 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))

  const cell = (id, side = 'effect') => page.locator(`#${id} .${side}`)
  const isNative = () => page.url().includes('?native')
  const settle = () =>
    page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const capture = (name) =>
    page.screenshot({
      path: `${out}/${isNative() && name !== 'native' ? 'native-' : ''}${name}.png`,
      fullPage: true,
      animations: 'disabled',
    })
  const blur = async () => {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement?.blur())
    await settle()
  }
  const focused = (locator) =>
    locator.evaluate(
      (el) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          const check = () => {
            if (document.activeElement === el) return resolve(true)
            if (performance.now() - start > 1500)
              return reject(
                new Error(
                  `Expected focus on ${el.outerHTML.slice(0, 120)}, got ${document.activeElement?.outerHTML.slice(0, 120)}`,
                ),
              )
            requestAnimationFrame(check)
          }
          check()
        }),
    )
  const waitValue = (locator, expected) =>
    locator.evaluate(
      (el, expected) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          const check = () => {
            if (el.value === expected) return resolve()
            if (performance.now() - start > 1500)
              return reject(
                new Error(
                  `Expected input value ${JSON.stringify(expected)}, got ${JSON.stringify(el.value)}`,
                ),
              )
            requestAnimationFrame(check)
          }
          check()
        }),
      expected,
    )
  const waitOutput = (locator, expected) =>
    locator.evaluate(
      (el, expected) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          const check = () => {
            if ((el.textContent ?? '').includes(expected)) return resolve()
            if (performance.now() - start > 1500)
              return reject(
                new Error(
                  `Expected output containing ${JSON.stringify(expected)}, got ${JSON.stringify(el.textContent)}`,
                ),
              )
            requestAnimationFrame(check)
          }
          check()
        }),
      expected,
    )
  const replaceText = async (input, text) => {
    await input.click()
    await focused(input)
    await page.keyboard.press('ControlOrMeta+a')
    if (text === '') await page.keyboard.press('Backspace')
    else await page.keyboard.type(text)
    await settle()
  }
  const rootOf = (input) => input.locator('xpath=ancestor::div[contains(@class,"lobe-input-number")][1]')
  const rootStyle = (input) =>
    rootOf(input).evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished))
      const s = getComputedStyle(el)
      return {
        height: Math.round(el.getBoundingClientRect().height),
        borderColor: s.borderTopColor,
        backgroundColor: s.backgroundColor,
        borderRadius: s.borderTopLeftRadius,
        fontSize: s.fontSize,
        opacity: s.opacity,
        cursor: s.cursor,
      }
    })

  async function compare(theme) {
    await blur()
    await page.evaluate(() => document.fonts.ready)
    await settle()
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

  async function runBehaviour(compareMode) {
    // 1. Basic & empty value (null), prefix/suffix, onCommit, onPressEnter, Tab order
    const basic = cell('Basic')
    const qty = basic.getByLabel('数量（可空）')
    const price = basic.getByLabel('单价')
    const basicOut = basic.locator('output')
    const qtyRoot = rootOf(qty)
    const qtyInc = qtyRoot.locator('.lobe-input-number__increment')
    const qtyHidden = qtyRoot.locator('input[type="number"]')

    assert.equal(await qty.inputValue(), '', 'empty initial value renders empty string')
    assert.equal(await qty.getAttribute('placeholder'), '输入数量')
    assert.equal(await qtyHidden.inputValue(), '', 'hidden form input empty for null')
    await waitOutput(basicOut, '数量: null · 单价: 120 · 提交: 120 · 回车: 0')

    // Reject non-numeric letters while empty
    await qty.click()
    await focused(qty)
    await page.keyboard.type('abc')
    await settle()
    assert.equal(await qty.inputValue(), '', 'non-numeric keys rejected')
    await waitOutput(basicOut, '数量: null')

    // Lone minus sign cleared on blur, stays null
    await page.keyboard.type('-')
    await settle()
    assert.equal(await qty.inputValue(), '-')
    await blur()
    await waitValue(qty, '')
    await waitOutput(basicOut, '数量: null')

    // Typing a valid number then clearing back to null
    await replaceText(qty, '42')
    await waitOutput(basicOut, '数量: 42')
    assert.equal(await qtyHidden.inputValue(), '42')
    await replaceText(qty, '')
    await waitOutput(basicOut, '数量: null')
    await blur()
    await waitValue(qty, '')
    assert.equal(await qtyHidden.inputValue(), '')

    // Stepping from null starts at 0, then increments to 1
    await qty.click()
    await focused(qty)
    await page.keyboard.press('ArrowUp')
    await waitValue(qty, '0')
    await waitOutput(basicOut, '数量: 0')
    await page.keyboard.press('ArrowUp')
    await waitValue(qty, '1')
    await waitOutput(basicOut, '数量: 1')

    // Clear to null and step via pointer button
    await replaceText(qty, '')
    await waitOutput(basicOut, '数量: null')
    await qtyInc.click()
    await waitValue(qty, '0')
    await focused(qty)
    await qtyInc.click()
    await waitValue(qty, '1')

    // Tab jumps directly from qty input to price input, skipping stepper buttons and hidden input
    await qty.focus()
    await page.keyboard.press('Tab')
    await focused(price)

    // Prefix / suffix, onPressEnter, and onCommit on blur
    const priceRoot = rootOf(price)
    assert.equal(await priceRoot.locator('.lobe-input-number__prefix').textContent(), '¥')
    assert.equal(await priceRoot.locator('.lobe-input-number__suffix').textContent(), '元')
    await replaceText(price, '250')
    await waitOutput(basicOut, '单价: 250 · 提交: 120 · 回车: 0')
    await page.keyboard.press('Enter')
    await waitOutput(basicOut, '单价: 250 · 提交: 120 · 回车: 1')
    await blur()
    await waitOutput(basicOut, '单价: 250 · 提交: 250 · 回车: 1')

    // 2. Decimal steps, precision formatting, smallStep/largeStep, snapOnStep
    const step = cell('Step')
    const dec = step.getByLabel('小数步长')
    const snap = step.getByLabel('对齐步长')
    const stepOut = step.locator('output')
    const decDecBtn = rootOf(dec).locator('.lobe-input-number__decrement')

    await waitValue(dec, '0.10')
    await dec.click()
    await focused(dec)
    // 0.1 + 0.1 + 0.1 -> 0.3 without IEEE 754 float noise
    await page.keyboard.press('ArrowUp')
    await waitValue(dec, '0.20')
    await page.keyboard.press('ArrowUp')
    await waitValue(dec, '0.30')
    await waitOutput(stepOut, '小数: 0.3')
    // Alt + ArrowUp uses smallStep (0.05) -> 0.35
    await page.keyboard.press('Alt+ArrowUp')
    await waitValue(dec, '0.35')
    await waitOutput(stepOut, '小数: 0.35')
    // Shift + ArrowUp uses largeStep (1) -> 1.35
    await page.keyboard.press('Shift+ArrowUp')
    await waitValue(dec, '1.35')
    await waitOutput(stepOut, '小数: 1.35')
    // Decrement button steps by 0.1 -> 1.25
    await decDecBtn.click()
    await waitValue(dec, '1.25')
    await waitOutput(stepOut, '小数: 1.25')
    // Typing extra fractional digits rounds to precision: 2 on blur
    await replaceText(dec, '2.456')
    await blur()
    await waitValue(dec, '2.46')
    await waitOutput(stepOut, '小数: 2.46')

    // Non-negative field (min: 0) rejects minus sign when cleared, and ArrowUp steps to 0.00
    await replaceText(dec, '')
    await waitOutput(stepOut, '小数: null')
    await page.keyboard.type('-')
    await settle()
    assert.equal(await dec.inputValue(), '', 'min >= 0 rejects minus key')
    await page.keyboard.press('ArrowUp')
    await waitValue(dec, '0.00')
    await waitOutput(stepOut, '小数: 0')

    // snapOnStep: 0.25 from 0.6 -> ArrowUp snaps to 0.75, ArrowDown snaps to 0.5
    await replaceText(snap, '0.6')
    await page.keyboard.press('ArrowUp')
    await waitValue(snap, '0.75')
    await waitOutput(stepOut, '对齐: 0.75')
    await page.keyboard.press('ArrowDown')
    await waitValue(snap, '0.5')
    await waitOutput(stepOut, '对齐: 0.5')

    // 3. Min/max bounds, button disabled state, Home/End, wheel scrub, allowOutOfRange
    const bounds = cell('Bounds')
    const bounded = bounds.getByLabel('范围限值')
    const overflow = bounds.getByLabel('越界校验')
    const boundsOut = bounds.locator('output')
    const boundedRoot = rootOf(bounded)
    const boundedInc = boundedRoot.locator('.lobe-input-number__increment')
    const boundedDec = boundedRoot.locator('.lobe-input-number__decrement')

    // Starts at max (10): increment is disabled
    assert.equal(await boundedInc.getAttribute('aria-disabled'), 'true')
    assert.equal(await boundedInc.getAttribute('data-disabled'), '')
    const disabledBtnStyle = await boundedInc.evaluate((el) => {
      const s = getComputedStyle(el)
      return { opacity: s.opacity, cursor: s.cursor }
    })
    assert.equal(disabledBtnStyle.opacity, '0.3', 'bound-disabled stepper opacity is 0.3')
    assert.equal(disabledBtnStyle.cursor, 'not-allowed', 'bound-disabled stepper cursor is not-allowed')

    await boundedInc.click({ force: true })
    await waitValue(bounded, '10')
    await bounded.click()
    await focused(bounded)
    await page.keyboard.press('ArrowUp')
    await waitValue(bounded, '10')

    // Shift+ArrowDown steps by largeStep (5) -> 5; both steppers active
    await page.keyboard.press('Shift+ArrowDown')
    await waitValue(bounded, '5')
    assert.equal(await boundedInc.getAttribute('aria-disabled'), null)
    assert.equal(await boundedDec.getAttribute('aria-disabled'), null)

    // Home jumps to min (-5) and disables decrement
    await page.keyboard.press('Home')
    await waitValue(bounded, '-5')
    await waitOutput(boundsOut, '限值: -5')
    assert.equal(await boundedDec.getAttribute('aria-disabled'), 'true')
    assert.equal(await boundedDec.getAttribute('data-disabled'), '')
    await boundedDec.click({ force: true })
    await waitValue(bounded, '-5')
    await bounded.click()
    await focused(bounded)
    await page.keyboard.press('ArrowDown')
    await waitValue(bounded, '-5')

    // End jumps to max (10) and disables increment
    await page.keyboard.press('End')
    await waitValue(bounded, '10')
    assert.equal(await boundedInc.getAttribute('aria-disabled'), 'true')

    // Typing above max / below min clamps on blur; valid negative stays
    await replaceText(bounded, '99')
    await blur()
    await waitValue(bounded, '10')
    await replaceText(bounded, '-20')
    await blur()
    await waitValue(bounded, '-5')
    await replaceText(bounded, '-3')
    await blur()
    await waitValue(bounded, '-3')

    // Wheel scrub when focused (changeOnWheel: true)
    await bounded.click()
    await focused(bounded)
    const box = await bounded.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, -100)
    await waitValue(bounded, '-2')
    await page.mouse.wheel(0, 100)
    await waitValue(bounded, '-3')

    // allowOutOfRange: typed value > max stays & shows invalid border, step clamps back to max
    const defaultBorder = (await rootStyle(overflow)).borderColor
    await replaceText(overflow, '150')
    await blur()
    await waitValue(overflow, '150')
    await waitOutput(boundsOut, '越界: 150')
    assert.equal(await overflow.getAttribute('aria-invalid'), 'true')
    const invalidBorder = (await rootStyle(overflow)).borderColor
    assert.notEqual(invalidBorder, defaultBorder, 'out-of-range invalid border differs from default')

    await overflow.click()
    await focused(overflow)
    await page.keyboard.press('ArrowDown')
    await waitValue(overflow, '100')
    await waitOutput(boundsOut, '越界: 100')
    assert.equal(await overflow.getAttribute('aria-invalid'), null)

    // 4. Sizes, variants, controls=false, readOnly, disabled
    const variants = cell('Variants')
    const small = variants.getByLabel('小号')
    const middle = variants.getByLabel('中号')
    const large = variants.getByLabel('大号')
    const plain = variants.getByLabel('无步进按钮')
    const readonlyInput = variants.getByLabel('只读示例')
    const disabledInput = variants.getByLabel('禁用示例')

    assert.equal((await rootStyle(small)).height, 24, 'small height 24px')
    assert.equal((await rootStyle(middle)).height, 32, 'middle height 32px')
    assert.equal((await rootStyle(large)).height, 40, 'large height 40px')
    assert.equal(
      await rootOf(plain).locator('.lobe-input-number__controls').count(),
      0,
      'controls=false hides buttons',
    )
    assert.equal(await readonlyInput.getAttribute('readonly'), '')
    assert.equal(await disabledInput.isDisabled(), true)

    // ReadOnly stays focusable but ignores typing, arrow keys and button clicks
    await readonlyInput.click()
    await focused(readonlyInput)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.type('9')
    await rootOf(readonlyInput).locator('.lobe-input-number__increment').click({ force: true })
    await settle()
    assert.equal(await readonlyInput.inputValue(), '30', 'readOnly ignores edits and steps')

    // Tab from readOnly skips disabled input
    await readonlyInput.focus()
    await page.keyboard.press('Tab')
    assert.equal(
      await disabledInput.evaluate((el) => el === document.activeElement),
      false,
      'Tab skips disabled InputNumber',
    )

    // Check computed styles match Lobe 6.31 reference in comparison mode
    if (compareMode) {
      const refVariants = cell('Variants', 'reference')
      for (const [label, expectedH] of [
        ['小号', 24],
        ['中号', 32],
        ['大号', 40],
      ]) {
        const refEl = refVariants.locator(
          `.lobe-input-number:has(input[value="${label === '小号' ? 8 : label === '中号' ? 16 : 24}"])`,
        )
        const refH = Math.round((await refEl.boundingBox()).height)
        assert.equal(refH, expectedH, `reference ${label} height ${expectedH}px`)
      }
      // Verify focus ring color matches reference on Basic qty
      const refQty = cell('Basic', 'reference').getByLabel('数量（可空）')
      await refQty.click()
      await settle()
      const refFocusBorder = await rootStyle(refQty)
      await qty.click()
      await settle()
      const effFocusBorder = await rootStyle(qty)
      assert.equal(
        effFocusBorder.borderColor,
        refFocusBorder.borderColor,
        'focused border color matches reference',
      )
      await blur()
    }

    await capture('after-interaction')
  }

  await page.goto(url, { waitUntil: 'networkidle' })
  assert.deepEqual(await page.locator('#matrix > section').evaluateAll((s) => s.map((e) => e.id)), rowIds)
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  const light = await compare('light')
  const startTheme = await theme()
  await page.click('#theme')
  assert.notEqual(await theme(), startTheme, '#theme toggles data-theme')
  const dark = await compare('dark')
  // Verify default dark theme switches to filled surface matching Lobe reference without remount
  const refDarkQty = await rootStyle(cell('Basic', 'reference').getByLabel('数量（可空）'))
  const effDarkQty = await rootStyle(cell('Basic', 'effect').getByLabel('数量（可空）'))
  assert.equal(
    effDarkQty.backgroundColor,
    refDarkQty.backgroundColor,
    'dark default background matches reference',
  )
  assert.equal(effDarkQty.borderColor, refDarkQty.borderColor, 'dark default border matches reference')
  writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
  await page.click('#theme')
  await runBehaviour(true)

  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.reference > *').count(), 0)
  const leaked = scripts.filter((path) => /reference|@lobehub|react-dom/i.test(path))
  assert.deepEqual(leaked, [], 'no reference scripts in ?native')
  await capture('native')
  await runBehaviour(false)

  assert.deepEqual(errors, [], 'no runtime page errors')
  console.log('Summary', {
    light: Object.fromEntries(Object.entries(light).map(([k, v]) => [k, `${v.percent}%`])),
    dark: Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, `${v.percent}%`])),
    nativeScripts: scripts.length,
  })
  console.log(
    `${browser.browserType().name()}: InputNumber empty, decimal step, bounds, keyboard & visual checks passed in both modes`,
  )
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
