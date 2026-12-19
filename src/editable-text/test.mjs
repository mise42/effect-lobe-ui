import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/editable-text'
mkdirSync(out, { recursive: true })
const rowIds = ['Basic', 'Variants', 'Controlled']

const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const url = server.resolvedUrls.local[0] + 'src/editable-text/demo.html'
const page = await browser.newPage({
  viewport: { width: 1280, height: 1200 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(4000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

const cell = (id, side) => page.locator(`#${id} .${side}`)
const isNative = () => page.url().includes('?native')
const capture = (name) =>
  page.screenshot({
    path: `${out}/${isNative() && name !== 'native' ? 'native-' : ''}${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
const settle = () =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const near = (actual, expected, message) =>
  assert(Math.abs(actual - expected) <= 1, `${message}: effect ${actual}px vs reference ${expected}px`)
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
                `Expected ${el.outerHTML.slice(0, 120)}, focused ${document.activeElement?.outerHTML.slice(0, 120)}`,
              ),
            )
          requestAnimationFrame(check)
        }
        check()
      }),
  )

async function dispatchComposingKey(locator, key, code) {
  await locator.evaluate(
    (el, { key, code }) => {
      for (const type of ['keydown', 'keyup']) {
        const ev = new KeyboardEvent(type, {
          key,
          code,
          isComposing: true,
          bubbles: true,
          cancelable: true,
        })
        Object.defineProperty(ev, 'keyCode', { get: () => 229 })
        el.dispatchEvent(ev)
      }
    },
    { key, code },
  )
  await settle()
}

async function metrics(locator) {
  await settle()
  return locator.evaluate((el) => {
    const cs = getComputedStyle(el)
    return {
      height: el.getBoundingClientRect().height,
      fontSize: cs.fontSize,
      color: cs.color,
    }
  })
}

async function compare(theme) {
  await blur()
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

async function checkStyles(theme) {
  for (const id of ['Basic', 'Variants']) {
    const refRoots = cell(id, 'reference').locator('.lobe-editable-text')
    const effRoots = cell(id, 'effect').locator('.lobe-editable-text')
    const count = await refRoots.count()
    assert.equal(await effRoots.count(), count, `${theme} ${id} root count`)
    for (let i = 0; i < count; i++) {
      const refM = await metrics(refRoots.nth(i))
      const effM = await metrics(effRoots.nth(i))
      near(effM.height, refM.height, `${theme} ${id}[${i}] view height`)
      assert.equal(effM.fontSize, refM.fontSize, `${theme} ${id}[${i}] view font-size`)
      assert.equal(effM.color, refM.color, `${theme} ${id}[${i}] view color`)
    }
  }
  // Check edit-mode input height, font-size, and color across small (borderless), middle (outlined), large (filled).
  const cases = [
    ['Basic', 0, 'small borderless'],
    ['Variants', 0, 'middle outlined'],
    ['Variants', 1, 'large filled'],
  ]
  for (const [id, index, label] of cases) {
    const refRoot = cell(id, 'reference').locator('.lobe-editable-text').nth(index)
    const effRoot = cell(id, 'effect').locator('.lobe-editable-text').nth(index)
    await refRoot.locator('.lobe-editable-text__edit').click()
    await effRoot.locator('.lobe-editable-text__edit').click()
    const refInput = refRoot.locator('.lobe-editable-text__input')
    const effInput = effRoot.locator('.lobe-editable-text__input')
    const refM = await metrics(refInput)
    const effM = await metrics(effInput)
    near(effM.height, refM.height, `${theme} ${label} edit height`)
    assert.equal(effM.fontSize, refM.fontSize, `${theme} ${label} edit font-size`)
    assert.equal(effM.color, refM.color, `${theme} ${label} edit color`)
    // Close both edit modes with Escape.
    await refRoot.locator('input').focus()
    await page.keyboard.press('Escape')
    await effRoot.locator('input').focus()
    await page.keyboard.press('Escape')
    await settle()
  }
}

async function exerciseSide(side, isEffect) {
  const basic = cell('Basic', side)
  const editBtn = isEffect
    ? basic.getByRole('button', { name: 'Edit' })
    : basic.locator('.lobe-editable-text__edit')
  const textEl = basic.locator('.lobe-editable-text__text')
  const status = basic.locator('output')
  const input = basic.locator('input')

  // 1. Keyboard activation on Edit button enters edit mode & auto-focuses input.
  await editBtn.focus()
  await page.keyboard.press('Enter')
  await input.waitFor()
  await focused(input)
  assert.equal(await status.textContent(), '当前值：项目文档标题 · 提交 0 次 · 编辑态：开')

  // Escape exits cleanly before testing mouse click entry.
  await page.keyboard.press('Escape')
  assert.equal(await input.count(), 0, `${side}: Escape closes keyboard-opened edit mode`)
  if (isEffect) await focused(editBtn)

  // Click Edit button enters edit mode & auto-focuses input.
  await editBtn.click()
  await input.waitFor()
  await focused(input)
  assert.equal(await status.textContent(), '当前值：项目文档标题 · 提交 0 次 · 编辑态：开')

  // 2. Typing makes it dirty -> Reset & Submit buttons appear; Reset restores original value and stays editing.
  const actionButtons = basic.locator('.lobe-input button')
  assert.equal(await actionButtons.count(), 0, `${side}: no action buttons when clean`)
  await input.fill('')
  await page.keyboard.type('草稿内容')
  assert.equal(await input.inputValue(), '草稿内容')
  assert.equal(await actionButtons.count(), 2, `${side}: Reset & Submit buttons appear when dirty`)

  const resetBtn = isEffect ? basic.getByRole('button', { name: 'Reset' }) : actionButtons.nth(0)
  const submitBtn = isEffect
    ? basic.getByRole('button', { name: 'Submit' })
    : basic.locator('.lobe-input button[data-variant="filled"]')

  await resetBtn.click()
  assert.equal(await input.inputValue(), '项目文档标题', `${side}: Reset restores original value`)
  assert(await input.isVisible(), `${side}: Reset stays in edit mode`)
  assert.equal(await actionButtons.count(), 0, `${side}: Reset clears dirty state`)
  assert.equal(await status.textContent(), '当前值：项目文档标题 · 提交 0 次 · 编辑态：开')
  if (isEffect) await focused(input)

  // 3. Chinese IME composition: Enter & Escape while composing MUST NOT submit or cancel.
  await input.click()
  await input.fill('')
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send('Input.imeSetComposition', { text: 'nihao', selectionStart: 5, selectionEnd: 5 })
    await settle()
    await dispatchComposingKey(input, 'Enter', 'Enter')
    assert(await input.isVisible(), `${side}: IME Enter does not commit`)
    assert.equal(await status.textContent(), '当前值：项目文档标题 · 提交 0 次 · 编辑态：开')

    await dispatchComposingKey(input, 'Escape', 'Escape')
    assert(await input.isVisible(), `${side}: IME Escape does not cancel`)
    assert.equal(await status.textContent(), '当前值：项目文档标题 · 提交 0 次 · 编辑态：开')

    await cdp.send('Input.insertText', { text: '你好世界' })
    await settle()
    assert.equal(await input.inputValue(), '你好世界', `${side}: IME committed text`)
  } finally {
    await cdp.detach()
  }

  await page.keyboard.press('Enter')
  assert.equal(await input.count(), 0, `${side}: Enter commits after IME`)
  assert.equal(await textEl.textContent(), '你好世界')
  assert.equal(await status.textContent(), '当前值：你好世界 · 提交 1 次 · 编辑态：关')
  if (isEffect) await focused(editBtn)

  // 4. Cancel with Escape: reverts draft, does not increment commit count, returns focus to Edit button.
  await editBtn.click()
  await input.waitFor()
  await focused(input)
  await input.fill('')
  await page.keyboard.type('临时修改')
  assert.equal(await input.inputValue(), '临时修改')
  await page.keyboard.press('Escape')
  assert.equal(await input.count(), 0, `${side}: Escape exits edit mode`)
  assert.equal(await textEl.textContent(), '你好世界', `${side}: Escape reverts text`)
  assert.equal(await status.textContent(), '当前值：你好世界 · 提交 1 次 · 编辑态：关')
  if (isEffect) await focused(editBtn)

  // 5. Submit via Submit button click.
  await editBtn.click()
  await input.waitFor()
  await focused(input)
  await input.fill('')
  await page.keyboard.type('按钮保存')
  await submitBtn.click()
  assert.equal(await input.count(), 0, `${side}: Submit click exits edit mode`)
  assert.equal(await textEl.textContent(), '按钮保存')
  assert.equal(await status.textContent(), '当前值：按钮保存 · 提交 2 次 · 编辑态：关')
  if (isEffect) await focused(editBtn)

  // 6. Controlled editing: external button toggles edit mode, auto-focuses input, Enter commits & exits.
  const ctrl = cell('Controlled', side)
  assert.equal(await ctrl.locator('.lobe-editable-text__edit').count(), 0, `${side}: showEditIcon=false`)
  const toggleBtn = ctrl.getByRole('button', { name: '外部开启编辑' })
  const ctrlInput = ctrl.locator('input')
  const ctrlStatus = ctrl.locator('output')

  await toggleBtn.click()
  await ctrlInput.waitFor()
  await focused(ctrlInput)
  assert.equal(await ctrlStatus.textContent(), '当前值：受控标题 · 提交 0 次 · 编辑态：开')
  await ctrlInput.fill('')
  await page.keyboard.type('受控新值')
  await page.keyboard.press('Enter')
  assert.equal(await ctrlInput.count(), 0, `${side}: Controlled Enter commits and exits`)
  assert.equal(await ctrl.locator('.lobe-editable-text__text').textContent(), '受控新值')
  assert.equal(await ctrlStatus.textContent(), '当前值：受控新值 · 提交 1 次 · 编辑态：关')
  assert(await ctrl.getByRole('button', { name: '外部开启编辑' }).isVisible())
}

try {
  await page.goto(url, { waitUntil: 'networkidle' })
  assert.deepEqual(await page.locator('#matrix > section').evaluateAll((s) => s.map((e) => e.id)), rowIds)
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  const light = await compare('light')
  await checkStyles('light')

  const startTheme = await theme()
  await page.click('#theme')
  assert.notEqual(await theme(), startTheme, '#theme toggles data-theme')
  const dark = await compare('dark')
  await checkStyles('dark')
  writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
  for (const result of [light, dark]) assert.deepEqual(Object.keys(result), rowIds)

  // Switch back to light theme and capture dirty edit-mode comparison before interactive assertions.
  await page.click('#theme')
  for (const side of ['reference', 'effect']) {
    const basic = cell('Basic', side)
    await basic.locator('.lobe-editable-text__edit').click()
    await basic.locator('input').fill('编辑中标题')
  }
  await settle()
  await capture('edit-dirty')
  await page.reload({ waitUntil: 'networkidle' })

  await exerciseSide('reference', false)
  await exerciseSide('effect', true)

  // Re-verify in ?native mode with zero React/Lobe scripts loaded.
  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.reference > *').count(), 0)
  const leaked = scripts.filter((path) => /reference|@lobehub|react-dom/i.test(path))
  assert.deepEqual(leaked, [], 'no reference scripts in ?native')
  await capture('native')
  await exerciseSide('effect', true)

  assert.deepEqual(errors, [])
  console.log('Summary', {
    light: Object.fromEntries(Object.entries(light).map(([k, v]) => [k, v.changed])),
    dark: Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, v.changed])),
    nativeScripts: scripts.length,
  })
  console.log('EditableText visual comparison, IME, keyboard, focus and controlled mode passed in both modes')
} finally {
  await browser.close()
  await server.close()
}
