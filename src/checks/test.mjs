// Browser checks for src/checks/demo.html. The native Effect cells are driven with `?native` (no React loaded) in
// Chromium, Firefox and WebKit: half-ticked, disabled, keyboard, focus and parent-controlled state. Chromium then
// captures both themes and interaction states side by side with Lobe 6.31 and reports pixel differences.
// Run after npm run build. ENGINES=chromium limits the engines.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { preview } from 'vite'

const out = 'test-results/screenshots/checks'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/checks/demo.html', server.resolvedUrls.local[0]).href
const engines = { chromium, firefox, webkit }
const selected = (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')

async function open(engine, search) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1300 },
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
                `Expected focus on ${el.outerHTML.slice(0, 100)}, got ${document.activeElement?.outerHTML.slice(0, 100)}`,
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
  const press = (key) => page.keyboard.press(key)
  const checked = async (locator, value) => {
    await assert.doesNotReject(
      locator.evaluate(
        (el, value) =>
          new Promise((resolve, reject) => {
            const start = performance.now()
            const check = () => {
              if (el.getAttribute('aria-checked') === value) return resolve()
              if (performance.now() - start > 1500)
                return reject(
                  new Error(
                    `${el.getAttribute('aria-label') ?? el.closest('label')?.textContent}: aria-checked=${el.getAttribute('aria-checked')}, expected ${value}`,
                  ),
                )
              requestAnimationFrame(check)
            }
            check()
          }),
        value,
      ),
    )
  }

  // Checkbox: controlled value shared by two checkboxes, Space toggles, Enter doesn't, half-ticked, disabled.
  const boxes = cell('Checkbox')
  const box = (name) => boxes.getByRole('checkbox', { name, exact: true })
  await checked(box('显示网格'), 'false')
  await box('显示网格').click()
  await checked(box('显示网格'), 'true')
  await checked(box('无文字'), 'true')
  // Reach it by keyboard: WebKit doesn't focus a clicked button, and Firefox shows no ring after a click.
  await box('显示网格').focus()
  await press('Shift+Tab')
  await press('Tab')
  await focused(box('显示网格'))
  await press('Space')
  await checked(box('显示网格'), 'false')
  await checked(box('无文字'), 'false')
  await press('Enter')
  await checked(box('显示网格'), 'false')
  assert.match(
    await box('显示网格').evaluate((el) => getComputedStyle(el).outlineStyle),
    /solid/,
    'keyboard focus shows the focus ring',
  )
  await press('Tab')
  await focused(box('部分完成'))
  await box('接收提醒').focus()
  await focused(box('接收提醒'))
  await press('Space')
  await checked(box('接收提醒'), 'false')
  await press('Tab')
  await focused(box('部分完成'))
  // The two disabled checkboxes are skipped.
  await press('Tab')
  await focused(box('圆形'))
  await checked(box('部分完成'), 'mixed')
  assert.equal(await box('部分完成').getAttribute('data-indeterminate'), '')
  await box('部分完成').click()
  await checked(box('部分完成'), 'true')
  await box('部分完成').click()
  await checked(box('部分完成'), 'false')
  for (const name of ['已归档', '已锁定']) {
    const before = await box(name).getAttribute('aria-checked')
    assert.equal(await box(name).isDisabled(), true)
    await boxes.getByText(name, { exact: true }).click({ force: true })
    await checked(box(name), before)
  }
  // A click on the label text toggles, as on a native checkbox.
  await boxes.getByText('圆形', { exact: true }).click()
  await checked(box('圆形'), 'false')

  // CheckboxGroup: parent mixed → all → none → the last mix; members report through the group.
  const groups = cell('CheckboxGroup')
  const layers = groups.getByRole('group', { name: '图层' })
  const part = (name) => layers.getByRole('checkbox', { name, exact: true })
  const members = ['背景', '线稿', '阴影', '高光']
  const controls = (await part('全部图层').getAttribute('aria-controls')).split(' ')
  for (const member of members) assert.ok(controls.includes(await part(member).getAttribute('id')))
  await checked(part('全部图层'), 'mixed')
  await part('全部图层').click()
  for (const member of members) await checked(part(member), 'true')
  await checked(part('全部图层'), 'true')
  await part('全部图层').click()
  for (const member of members) await checked(part(member), 'false')
  await part('全部图层').click()
  await checked(part('背景'), 'true')
  await checked(part('线稿'), 'false')
  await checked(part('全部图层'), 'mixed')
  await part('线稿').focus()
  await press('Space')
  await checked(part('线稿'), 'true')
  await checked(part('全部图层'), 'mixed')
  for (const member of ['阴影', '高光']) await part(member).click()
  await checked(part('全部图层'), 'true')
  const guides = groups.getByRole('group', { name: '辅助线' })
  const guide = (name) => guides.getByRole('checkbox', { name, exact: true })
  assert.equal(await guides.getAttribute('data-horizontal'), 'false')
  assert.equal(await guide('对角').isDisabled(), true)
  await guide('垂直').focus()
  await press('Tab')
  await focused(cell('RadioGroup').getByRole('radio', { name: '小号', exact: true }))
  await guides.getByText('对角').click({ force: true })
  await checked(guide('对角'), 'false')

  // RadioGroup: one tab stop, arrows pick and wrap past the disabled radio, Enter is cancelled.
  const radios = cell('RadioGroup')
  const sizing = radios.getByRole('radiogroup', { name: '画布尺寸' })
  const size = (name) => sizing.getByRole('radio', { name, exact: true })
  await checked(size('小号'), 'true')
  assert.deepEqual(
    await sizing.getByRole('radio').evaluateAll((all) => all.map((el) => el.tabIndex)),
    [0, -1, -1, -1],
  )
  await size('小号').focus()
  await press('ArrowRight')
  await focused(size('中号'))
  await checked(size('中号'), 'true')
  await checked(size('小号'), 'false')
  await press('ArrowRight')
  await focused(size('大号'))
  await checked(size('大号'), 'true')
  await press('ArrowRight')
  await focused(size('小号'))
  await checked(size('小号'), 'true')
  await press('ArrowLeft')
  await focused(size('大号'))
  await checked(size('大号'), 'true')
  await press('Enter')
  await checked(size('大号'), 'true')
  await sizing.getByText('原始').click({ force: true })
  await checked(size('原始'), 'false')
  await checked(size('大号'), 'true')
  const format = radios.getByRole('radiogroup', { name: '导出格式' })
  assert.equal(await format.getByRole('radio', { checked: true }).count(), 0)
  assert.equal(await format.getByRole('radio').first().getAttribute('tabindex'), '0')
  await format.getByText('支持透明背景').click()
  await checked(format.getByRole('radio', { name: /PNG/ }), 'true')

  // Switch: Space and Enter toggle, disabled and loading ignore clicks, the field label names it.
  const switches = cell('Switch')
  const sw = (name) => switches.getByRole('switch', { name, exact: true })
  await sw('自动保存').click()
  await checked(sw('自动保存'), 'false')
  await sw('同步').focus()
  await press('Space')
  await checked(sw('同步'), 'true')
  await press('Enter')
  await checked(sw('同步'), 'false')
  const small = await sw('紧凑').boundingBox()
  assert.deepEqual([Math.round(small.width), Math.round(small.height)], [28, 16])
  assert.equal(await sw('保存中').getAttribute('aria-busy'), 'true')
  for (const name of ['已停用', '保存中']) {
    const before = await sw(name).getAttribute('aria-checked')
    assert.equal(await sw(name).isDisabled(), true)
    await sw(name).click({ force: true })
    await checked(sw(name), before)
  }
  const updates = sw('新版本提醒')
  const described = await updates.getAttribute('aria-describedby')
  assert.equal(await page.locator(`[id="${described}"]`).textContent(), '有新版本可用时通知我')
  await switches.getByText('新版本提醒').click()
  await checked(updates, 'false')

  // Controlled: the parent owns every value, can refuse a change and reset all of them.
  const controlled = cell('Controlled')
  const output = controlled.locator('output')
  const initial = '画板=A 画板 · 状态=草稿 · 仅看收藏=关 · 拒绝=0'
  assert.equal(await output.textContent(), initial)
  await controlled.getByRole('checkbox', { name: '全选' }).click()
  await controlled.getByRole('radio', { name: '草稿' }).focus()
  await press('ArrowRight')
  await controlled.getByRole('switch', { name: '仅看收藏' }).click()
  const lock = controlled.getByRole('checkbox', { name: '锁定（父组件拒绝）' })
  for (let i = 0; i < 3; i++) await lock.click()
  await checked(lock, 'false')
  await page.waitForFunction(
    (el) => el.textContent === '画板=A 画板、B 画板、C 画板 · 状态=成品 · 仅看收藏=开 · 拒绝=3',
    await output.elementHandle(),
  )
  await controlled.getByRole('button', { name: '重置' }).click()
  await page.waitForFunction(
    (el) => el.textContent === '画板=A 画板 · 状态=草稿 · 仅看收藏=关 · 拒绝=0',
    await output.elementHandle(),
  )
  await checked(controlled.getByRole('checkbox', { name: '全选' }), 'mixed')
  await checked(controlled.getByRole('radio', { name: '草稿' }), 'true')
  await checked(controlled.getByRole('switch', { name: '仅看收藏' }), 'false')

  assert.equal(await page.locator('.reference > *').count(), 0)
  const react = requests.filter((r) => /reference|react|@lobehub/.test(r))
  assert.deepEqual(react, [], '?native loads no React or Lobe JS')
  assert.deepEqual(errors, [])
  await browser.close()
  console.log(`${name}: behaviour ok`)
}

// Lobe and Effect cells of the static rows, clipped to their content and diffed. Report only: README sets no threshold.
async function visual() {
  const { browser, page, errors } = await open(chromium, '')
  await page.locator('#Switch .reference > *').first().waitFor()
  const results = {}
  const shoot = async (theme, label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${out}/${label}.png`, fullPage: true, animations: 'disabled' })
    for (const name of ['Checkbox', 'CheckboxGroup', 'RadioGroup', 'Switch']) {
      const images = []
      for (const side of ['reference', 'effect']) {
        const { x, y, width, height } = await page.locator(`#${name} .${side}`).boundingBox()
        const clip = { x: x + 24, y: Math.floor(y) + 16, width: width - 48, height: Math.ceil(height) - 32 }
        images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
      }
      const [a, b] = images
      const diff = new PNG({ width: a.width, height: a.height })
      const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.05,
        includeAA: true,
      })
      results[`${label}-${name}`] = +((100 * changed) / (a.width * a.height)).toFixed(3)
      writeFileSync(`${out}/${label}-${name}-diff.png`, PNG.sync.write(diff))
    }
  }
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.locator('#theme').click()
    await page.mouse.move(0, 0)
    await shoot(theme, theme)
    // Hover and keyboard focus on the same controls on both sides.
    for (const side of ['reference', 'effect']) {
      const cell = (id) => page.locator(`#${id} .${side}`)
      await cell('Checkbox').getByRole('checkbox', { name: '显示网格' }).hover()
      await page
        .locator(`#Checkbox .${side}`)
        .screenshot({ path: `${out}/${theme}-hover-checkbox-${side}.png` })
      await cell('Switch').getByRole('switch', { name: '同步' }).hover()
      await page.locator(`#Switch .${side}`).screenshot({ path: `${out}/${theme}-hover-switch-${side}.png` })
      await cell('RadioGroup').getByRole('radio', { name: '小号' }).focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowLeft')
      await page
        .locator(`#RadioGroup .${side}`)
        .screenshot({ path: `${out}/${theme}-focus-radio-${side}.png` })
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
