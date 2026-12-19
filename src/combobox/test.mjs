// Browser checks for src/combobox/demo.html. Native Effect cells run under `?native` (no React or Lobe JS)
// across Chromium, Firefox and WebKit: Chinese IME composition, label/value/keyword filtering, keyboard
// navigation, focus restoration, and controlled value/open state. Chromium then captures light and dark themes
// (closed, expanded, filtered, empty) side by side with Lobe 6.31 and reports pixel differences as signal only.
// Run after npm run build. ENGINES=chromium limits the engines.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { preview } from 'vite'

const out = 'test-results/screenshots/combobox'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/combobox/demo.html', server.resolvedUrls.local[0]).href
const engines = { chromium, firefox, webkit }
const selected = (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')

async function open(engine, search) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5000)
  const errors = []
  const requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => requests.push(r.url()))
  await page.goto(url + search, { waitUntil: 'networkidle' })
  await page.locator('#Controlled .effect output').waitFor()
  return { browser, page, errors, requests }
}

const waitUntil = async (fn, description, timeout = 2000) => {
  const start = Date.now()
  let lastError
  while (Date.now() - start < timeout) {
    try {
      const ok = await fn()
      if (ok) return
    } catch (e) {
      lastError = e
    }
    await new Promise((r) => setTimeout(r, 25))
  }
  throw lastError ?? new Error(`Timed out waiting for: ${description}`)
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

async function behaviour(name, engine) {
  const { browser, page, errors, requests } = await open(engine, '?native')
  const cell = (id) => page.locator(`#${id} .effect`)
  const triggerOf = (scope, label) =>
    scope.locator('button[role="combobox"]').and(scope.getByRole('combobox', { name: label }))
  const press = (key) => page.keyboard.press(key)
  const openPopup = () => page.locator('.lobe-combobox__popup[data-open]')
  const openInput = () => openPopup().locator('input[role="combobox"]')
  const openOptions = () => openPopup().getByRole('option')

  // 1. Basic: trigger ARIA, clicking label focuses trigger, initial selection, keyboard open & IME composition.
  const basic = cell('Basic')
  const cityTrigger = triggerOf(basic, '城市')
  assert.equal(await cityTrigger.textContent(), '上海')
  assert.equal(await cityTrigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await basic.locator('output').textContent(), '已选=shanghai')

  await basic.locator('.lobe-combobox__label').click()
  await focused(cityTrigger)

  // Open via ArrowDown on trigger: opens popup, moves focus into search input, highlights selected option ("上海").
  await press('ArrowDown')
  await openPopup().waitFor({ state: 'visible' })
  await focused(openInput())
  assert.equal(await cityTrigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await openOptions().count(), 6)
  await waitUntil(
    async () =>
      (await openPopup().getByRole('option', { name: '上海' }).getAttribute('data-highlighted')) === '',
    'selected option highlighted on open',
  )

  // 2. Chinese IME composition: composing pinyin must not prematurely filter, overwrite input, pick, or close.
  await openInput().evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }))
    el.value = 'beij'
    el.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertCompositionText',
        data: 'beij',
        isComposing: true,
      }),
    )
  })
  await new Promise((r) => setTimeout(r, 80))
  assert.equal(await openInput().inputValue(), 'beij', 'BrowserHost preserves DOM value during IME composition')
  assert.equal(await openOptions().count(), 6, 'list must not prematurely filter on raw pinyin while composing')

  // Keys pressed while IME is composing (ArrowDown, Enter, Escape, and Safari keyCode 229) must be ignored.
  await openInput().evaluate((el) => {
    for (const init of [
      { key: 'ArrowDown', code: 'ArrowDown', isComposing: true },
      { key: 'Enter', code: 'Enter', isComposing: true },
      { key: 'Escape', code: 'Escape', isComposing: true },
      { key: 'Enter', code: 'Enter', isComposing: false, keyCode: 229 },
    ]) {
      el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))
    }
  })
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(await openPopup().isVisible(), true, 'composing Enter/Escape must not close popup')
  assert.equal(await basic.locator('output').textContent(), '已选=shanghai', 'composing Enter must not pick')

  // Commit Chinese text via compositionend: filters immediately and auto-highlights first match ("北京").
  await openInput().evaluate((el) => {
    el.value = '北京'
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '北京' }))
  })
  await waitUntil(async () => (await openOptions().count()) === 1, 'filtered to 北京 after compositionend')
  const beijingOpt = openPopup().getByRole('option', { name: '北京' })
  await waitUntil(
    async () => (await beijingOpt.getAttribute('data-highlighted')) === '',
    'first match auto-highlighted after compositionend',
  )
  const activeDesc = await openInput().getAttribute('aria-activedescendant')
  assert.equal(activeDesc, await beijingOpt.getAttribute('id'))

  // Continue composing on top of existing Chinese text, then cancel composition with Escape: keeps popup & filter.
  await openInput().evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }))
    el.value = '北京shi'
    el.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertCompositionText',
        data: 'shi',
        isComposing: true,
      }),
    )
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', isComposing: true, bubbles: true, cancelable: true }),
    )
    el.value = '北京'
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '' }))
  })
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(await openPopup().isVisible(), true, 'cancelling IME composition must keep popup open')
  assert.equal(await openOptions().count(), 1)

  // Non-composing Enter picks the highlighted Chinese option, closes popup, and restores focus to trigger.
  await press('Enter')
  await waitUntil(async () => (await openPopup().count()) === 0, 'popup closed after Enter pick')
  assert.equal(await cityTrigger.textContent(), '北京')
  assert.equal(await basic.locator('output').textContent(), '已选=beijing')
  await focused(cityTrigger)

  // 3. Filtering: keywords, value, case/whitespace, empty state, clear input without closing, reset query on reopen.
  await cityTrigger.click()
  await openPopup().waitFor({ state: 'visible' })
  await focused(openInput())
  assert.equal(await openInput().inputValue(), '', 'search query resets on reopen')
  assert.equal(await openOptions().count(), 6)

  // Keyword + whitespace + uppercase filter
  await openInput().fill('  SZ  ')
  await waitUntil(async () => (await openOptions().count()) === 1, 'keyword filter sz -> 深圳')
  assert.equal(await openOptions().first().textContent(), '深圳')

  // Chinese alias keyword filter
  await openInput().fill('西湖')
  await waitUntil(async () => (await openOptions().count()) === 1, 'Chinese keyword 西湖 -> 杭州')
  assert.equal(await openOptions().first().textContent(), '杭州')

  // Value filter
  await openInput().fill('chengdu')
  await waitUntil(async () => (await openOptions().count()) === 1, 'value filter chengdu -> 成都')
  assert.equal(await openOptions().first().textContent(), '成都')

  // Empty state
  await openInput().fill('不存在的城市')
  await waitUntil(async () => (await openOptions().count()) === 0, 'empty filter')
  assert.equal(await openPopup().locator('.lobe-combobox__empty').textContent(), '未找到匹配城市')
  assert.equal(await basic.locator('output').textContent(), '已选=beijing', 'empty search keeps selected value')

  // Clear search input restores all options without closing popup or clearing value
  await openInput().fill('')
  await waitUntil(async () => (await openOptions().count()) === 6, 'clearing query restores all options')
  assert.equal(await openPopup().isVisible(), true)

  // Keyboard wrap & disabled option protection: ArrowUp from first wraps to last (disabled 拉萨), Enter must ignore it.
  await openInput().fill('拉萨')
  await waitUntil(async () => (await openOptions().count()) === 1, 'filtered to disabled option')
  const disabledOpt = openPopup().getByRole('option', { name: '拉萨（维护中）' })
  assert.equal(await disabledOpt.getAttribute('aria-disabled'), 'true')
  await press('Enter')
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(await openPopup().isVisible(), true, 'Enter on disabled option must not pick or close')
  assert.equal(await basic.locator('output').textContent(), '已选=beijing')

  // Escape closes popup without changing value and returns focus to trigger.
  await press('Escape')
  await waitUntil(async () => (await openPopup().count()) === 0, 'Escape closes popup')
  assert.equal(await basic.locator('output').textContent(), '已选=beijing')
  await focused(cityTrigger)

  // Reopen verifies stale query ("拉萨") was cleared
  await cityTrigger.click()
  await openPopup().waitFor({ state: 'visible' })
  assert.equal(await openInput().inputValue(), '')
  assert.equal(await openOptions().count(), 6)

  // Click outside closes popup without changing selection
  await page.locator('h1').click()
  await waitUntil(async () => (await openPopup().count()) === 0, 'outside click closes popup')
  assert.equal(await basic.locator('output').textContent(), '已选=beijing')

  // 4. States: default English texts, ArrowUp opening on last item, wrap around, disabled trigger.
  const states = cell('States')
  const defaultTrigger = triggerOf(states, 'Default')
  assert.equal(await defaultTrigger.textContent(), 'Search options')
  assert.equal(await defaultTrigger.getAttribute('data-placeholder'), '')
  await defaultTrigger.focus()
  await press('ArrowUp')
  await openPopup().waitFor({ state: 'visible' })
  await focused(openInput())
  assert.equal(await openInput().getAttribute('placeholder'), 'Search')
  await waitUntil(
    async () =>
      (await openPopup().getByRole('option', { name: 'Delta' }).getAttribute('data-highlighted')) === '',
    'ArrowUp on unselected trigger highlights last item',
  )
  // ArrowDown from last wraps around to first (Alpha)
  await press('ArrowDown')
  await waitUntil(
    async () =>
      (await openPopup().getByRole('option', { name: 'Alpha' }).getAttribute('data-highlighted')) === '',
    'ArrowDown wraps to first item',
  )
  // ArrowDown again -> Beta, Enter picks Beta
  await press('ArrowDown')
  await waitUntil(
    async () =>
      (await openPopup().getByRole('option', { name: 'Beta' }).getAttribute('data-highlighted')) === '',
    'ArrowDown moves to Beta',
  )
  await press('Enter')
  await waitUntil(async () => (await openPopup().count()) === 0, 'Beta picked and closed')
  assert.equal(await defaultTrigger.textContent(), 'Beta')
  assert.equal(await defaultTrigger.getAttribute('data-placeholder'), null)
  await focused(defaultTrigger)

  // Disabled trigger cannot open and is skipped by Tab
  const tzTrigger = triggerOf(states, '时区')
  const disabledTrigger = triggerOf(states, '已禁用')
  assert.equal(await disabledTrigger.isDisabled(), true)
  await tzTrigger.focus()
  await press('Tab')
  await focused(triggerOf(cell('Controlled'), '目标环境'))
  await disabledTrigger.click({ force: true })
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(await openPopup().count(), 0, 'disabled trigger must not open popup')

  // 5. Controlled: parent value updates, clear, stale value fallback, refused change, controlled open.
  const controlled = cell('Controlled')
  const envTrigger = triggerOf(controlled, '目标环境')
  const lockedTrigger = triggerOf(controlled, '锁定（父组件拒绝）')
  const openCtrlTrigger = triggerOf(controlled, '受控展开')
  const output = controlled.locator('output')

  assert.equal(await envTrigger.textContent(), '开发环境')
  assert.equal(await output.textContent(), '环境=dev · 拒绝=0 · 展开=关 · 受控项=dev')

  await controlled.getByRole('button', { name: '设为生产' }).click()
  await waitUntil(async () => (await envTrigger.textContent()) === '生产环境', 'external set to prod')

  await controlled.getByRole('button', { name: '清空' }).click()
  await waitUntil(async () => (await envTrigger.textContent()) === '选择环境', 'external clear to null')
  assert.equal(await envTrigger.getAttribute('data-placeholder'), '')

  await controlled.getByRole('button', { name: '失效值' }).click()
  await waitUntil(
    async () => (await output.textContent())?.startsWith('环境=removed-env'),
    'stale value set in parent',
  )
  assert.equal(await envTrigger.textContent(), '选择环境', 'stale value falls back to placeholder')
  assert.equal(await envTrigger.getAttribute('data-placeholder'), '')

  await controlled.getByRole('button', { name: '重置' }).click()
  await waitUntil(async () => (await envTrigger.textContent()) === '开发环境', 'reset restores dev')

  // Parent refuses selection: onChange fires twice (keyboard + pointer), value stays 'dev'.
  await lockedTrigger.click()
  await openPopup().waitFor({ state: 'visible' })
  await openInput().fill('生产')
  await waitUntil(async () => (await openOptions().count()) === 1, 'filtered locked list')
  await press('Enter')
  await waitUntil(async () => (await openPopup().count()) === 0, 'locked popup closed on Enter')
  assert.equal(await lockedTrigger.textContent(), '开发环境')
  assert.equal(await output.textContent(), '环境=dev · 拒绝=1 · 展开=关 · 受控项=dev')

  await lockedTrigger.click()
  await openPopup().waitFor({ state: 'visible' })
  await openPopup().getByRole('option', { name: '预发环境' }).click()
  await waitUntil(async () => (await openPopup().count()) === 0, 'locked popup closed on click')
  assert.equal(await lockedTrigger.textContent(), '开发环境')
  assert.equal(await output.textContent(), '环境=dev · 拒绝=2 · 展开=关 · 受控项=dev')

  // Controlled open: external button opens & focuses search input; picking closes via onOpenChange.
  await controlled.getByRole('button', { name: '外部展开' }).click()
  await openPopup().waitFor({ state: 'visible' })
  await focused(openInput())
  assert.equal(await openCtrlTrigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await output.textContent(), '环境=dev · 拒绝=2 · 展开=开 · 受控项=dev')

  await openInput().fill('预发')
  await waitUntil(async () => (await openOptions().count()) === 1, 'filtered controlled open list')
  await press('Enter')
  await waitUntil(async () => (await openPopup().count()) === 0, 'controlled open closed after pick')
  assert.equal(await openCtrlTrigger.textContent(), '预发环境')
  assert.equal(await output.textContent(), '环境=dev · 拒绝=2 · 展开=关 · 受控项=stage')

  // Native isolation check: no React or Lobe JS loaded in ?native mode.
  assert.equal(await page.locator('.reference > *').count(), 0)
  const react = requests.filter((r) => /reference|react|@lobehub/.test(r))
  assert.deepEqual(react, [], '?native loads no React or Lobe JS')
  assert.deepEqual(errors, [])
  await browser.close()
  console.log(`${name}: behaviour ok`)
}

// Visual comparison in Chromium: light and dark themes, default closed rows + expanded popup + empty state.
async function visual() {
  const { browser, page, errors } = await open(chromium, '')
  await page.locator('#Controlled .reference > *').first().waitFor()
  const results = {}

  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.locator('#theme').click()
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${out}/${theme}-closed.png`, fullPage: true, animations: 'disabled' })

    // Per-row closed diff (signal only)
    for (const row of ['Basic', 'States', 'Controlled']) {
      const images = []
      for (const side of ['reference', 'effect']) {
        const { x, y, width, height } = await page.locator(`#${row} .${side}`).boundingBox()
        const clip = {
          x: Math.floor(x) + 20,
          y: Math.floor(y) + 16,
          width: Math.floor(width) - 40,
          height: Math.floor(height) - 32,
        }
        images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
      }
      const [a, b] = images
      const w = Math.min(a.width, b.width)
      const h = Math.min(a.height, b.height)
      const diff = new PNG({ width: w, height: h })
      const changed = pixelmatch(a.data, b.data, diff.data, w, h, { threshold: 0.05, includeAA: true })
      results[`${theme}-${row}`] = +((100 * changed) / (w * h)).toFixed(3)
      writeFileSync(`${out}/${theme}-${row}-diff.png`, PNG.sync.write(diff))
    }

    // Expanded popup comparison (reference vs effect side by side captures)
    for (const side of ['reference', 'effect']) {
      const scope = page.locator(`#Basic .${side}`)
      const trigger = scope.locator('button[role="combobox"]').and(scope.getByRole('combobox', { name: '城市' }))
      await trigger.click()
      const popup = page.locator('.lobe-combobox__popup:visible').last()
      await popup.waitFor({ state: 'visible' })
      await new Promise((r) => setTimeout(r, 80))
      const tBox = await trigger.boundingBox()
      const pBox = await popup.boundingBox()
      const clip = {
        x: Math.max(0, Math.floor(Math.min(tBox.x, pBox.x)) - 12),
        y: Math.max(0, Math.floor(tBox.y) - 36),
        width: Math.ceil(Math.max(tBox.width, pBox.width)) + 24,
        height: Math.ceil(pBox.y + pBox.height - tBox.y) + 52,
      }
      await page.screenshot({ path: `${out}/${theme}-open-${side}.png`, clip, animations: 'disabled' })

      // Empty filtered state capture
      const input = popup.locator('input')
      await input.fill('无此项')
      await new Promise((r) => setTimeout(r, 80))
      const eBox = await popup.boundingBox()
      const eClip = {
        x: Math.max(0, Math.floor(Math.min(tBox.x, eBox.x)) - 12),
        y: Math.max(0, Math.floor(tBox.y) - 36),
        width: Math.ceil(Math.max(tBox.width, eBox.width)) + 24,
        height: Math.ceil(eBox.y + eBox.height - tBox.y) + 52,
      }
      await page.screenshot({ path: `${out}/${theme}-empty-${side}.png`, clip: eClip, animations: 'disabled' })

      await page.keyboard.press('Escape')
      await new Promise((r) => setTimeout(r, 80))
    }
  }

  writeFileSync(`${out}/diff.json`, JSON.stringify(results, null, 2))
  console.log('chromium: changed pixel % per row', results)
  assert.deepEqual(errors, [])
  await browser.close()
}

try {
  for (const name of selected) await behaviour(name, engines[name])
  await visual()
} finally {
  await server.close()
}
