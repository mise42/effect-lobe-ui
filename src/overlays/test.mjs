import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

// Focus, Escape, nesting and async confirmation for src/overlays/demo.html in three engines.
// Run npm run build first to preview the latest dist.
const out = 'test-results/screenshots/overlays'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({
  root: process.cwd(),
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/overlays/demo.html', server.resolvedUrls.local[0]).href
const named = [chromium, firefox, webkit].filter((engine) => process.argv.includes(`--${engine.name()}`))
const engines = named.length ? named : [chromium, firefox, webkit]

async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const press = (key) => page.keyboard.press(key)
  let suffix = ''
  const capture = (name) =>
    engine === chromium && page.screenshot({ path: `${out}/${name}${suffix}.png`, animations: 'disabled' })
  const focused = (locator, what) =>
    locator.evaluate(
      (el, what) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          ;(function poll() {
            if (document.activeElement === el) return resolve(true)
            if (performance.now() - start > 2000)
              return reject(new Error(`${what}: focused ${document.activeElement?.outerHTML.slice(0, 140)}`))
            requestAnimationFrame(poll)
          })()
        }),
      what,
    )
  // Resolves once the element's left edge rests at x, after its transitions.
  const restsAt = (locator, x, what) =>
    locator.evaluate(
      (el, [x, what]) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          ;(function poll() {
            const left = el.getBoundingClientRect().x
            if (Math.abs(left - x) < 0.5) return resolve(true)
            if (performance.now() - start > 2000) return reject(new Error(`${what}: x is ${left}, not ${x}`))
            requestAnimationFrame(poll)
          })()
        }),
      [x, what],
    )
  const calls = (action) => page.evaluate((action) => window.overlayCalls[action] ?? 0, action)

  const effect = (row) => page.locator(`#${row} .effect`)
  const detail = page.getByRole('dialog', { name: '抽屉示例' }).and(page.locator('.lobe-drawer-panel'))
  const nested = page.getByRole('dialog', { name: '快捷键' }).and(page.locator('.lobe-drawer-panel'))
  const reset = page.getByRole('alertdialog', { name: '确认重置？' })
  const retry = page.getByRole('alertdialog', { name: '继续操作？' })
  const opener = effect('Drawer').getByRole('button', { name: '打开抽屉' })

  async function load(search = '') {
    await page.goto(url + search, { waitUntil: 'networkidle' })
    await opener.waitFor()
    if (!search) await page.locator('#Drawer .reference button').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }

  async function nestedDrawers() {
    await opener.click()
    await detail.waitFor()
    await focused(detail, 'drawer opens on its panel, as Lobe')
    await restsAt(detail, 1280 - 378, 'drawer slides in to the right edge')
    await press('Tab')
    await focused(detail.getByRole('button', { name: 'Close' }), 'Tab reaches the close button first')
    // Tab stays inside the modal drawer.
    for (let i = 0; i < 6; i++) await press('Tab')
    assert(await detail.evaluate((el) => el.contains(document.activeElement)), 'Tab is trapped in the drawer')

    const nestedButton = detail.getByRole('button', { name: '快捷键' })
    await nestedButton.focus()
    await press('Enter')
    await nested.waitFor()
    await focused(nested, 'nested drawer takes focus')
    assert.equal(await detail.getAttribute('data-nested-drawer-open'), '', 'parent knows a drawer is nested')
    // The parent moves 180px aside, as Lobe's push, once the transitions end.
    await restsAt(detail, 1280 - 378 - 180, 'parent drawer pushed 180px')
    await restsAt(nested, 1280 - 320, 'nested drawer at the edge')
    await capture('nested')

    await press('Escape')
    await nested.waitFor({ state: 'detached' })
    assert(await detail.isVisible(), 'Escape closes only the top drawer')
    await focused(nestedButton, 'focus returns to the nested trigger')
    await press('Escape')
    await detail.waitFor({ state: 'detached' })
    await focused(opener, 'focus returns to the page trigger')

    // A press on the mask closes the drawer; the close button does too.
    await opener.click()
    await detail.waitFor()
    await page.mouse.click(40, 450)
    await detail.waitFor({ state: 'detached' })
    // A mouse drag on the header toward the edge swipes the drawer away.
    await opener.click()
    await detail.waitFor()
    await page.waitForTimeout(400)
    const title = await detail.getByRole('heading').boundingBox()
    await page.mouse.move(title.x + 20, title.y + 10)
    await page.mouse.down()
    for (let dx = 20; dx <= 260; dx += 40) await page.mouse.move(title.x + 20 + dx, title.y + 10)
    await page.mouse.up()
    await detail.waitFor({ state: 'detached' })
    await opener.click()
    await detail.getByRole('button', { name: 'Close' }).click()
    await detail.waitFor({ state: 'detached' })
    await focused(opener, 'close button returns focus')
  }

  async function confirmInDrawer() {
    await opener.click()
    await detail.waitFor()
    const trigger = detail.getByRole('button', { name: '重置示例' })
    await trigger.click()
    await reset.waitFor()
    const cancel = reset.getByRole('button', { name: '取消' })
    const ok = reset.getByRole('button', { name: '重置' })
    await focused(cancel, 'confirm starts on Cancel')
    assert.equal(await detail.getAttribute('data-nested-dialog-open'), '', 'confirm nests in the drawer')

    await press('Escape')
    await reset.waitFor({ state: 'detached' })
    assert(await detail.isVisible(), 'Escape in the confirm keeps the drawer')
    await focused(trigger, 'focus returns to the reset trigger')
    assert.equal(await calls('reset'), 0)

    await trigger.click()
    await reset.waitFor()
    // Two clicks in one task reach update before the view disables the button.
    await ok.evaluate((el) => {
      el.click()
      el.click()
    })
    await ok.focus()
    await press('Enter')
    await press('Space')
    assert.equal(await ok.getAttribute('aria-disabled'), 'true')
    assert.equal(await ok.getAttribute('data-loading'), '')
    assert.equal(await reset.getAttribute('aria-busy'), 'true')
    await page.waitForTimeout(250)
    await capture('confirm-loading')
    // While the action runs, nothing closes the confirm or the drawer behind it.
    await press('Escape')
    await cancel.click({ force: true })
    await reset.getByRole('button', { name: 'Close' }).click({ force: true })
    await page.waitForTimeout(100)
    assert(await reset.isVisible(), 'pending confirm refuses to close')
    assert(await detail.isVisible(), 'Escape does not fall through to the drawer')
    assert.equal(await calls('reset'), 1, 'repeated presses start only one action')

    await reset.waitFor({ state: 'detached' })
    await detail.waitFor({ state: 'detached' })
    assert.equal(await effect('Drawer').locator('output').textContent(), '已确认：reset')
    assert.equal(await calls('reset'), 1)
    await focused(opener, 'after success closes both, focus is on the page trigger')
  }

  async function confirmRetry() {
    const trigger = effect('Confirm').getByRole('button', { name: '打开确认框' })
    await trigger.focus()
    await press('Enter')
    await retry.waitFor()
    await focused(retry.getByRole('button', { name: '取消' }), 'standalone confirm starts on Cancel')
    const ok = retry.getByRole('button', { name: '继续' })
    await ok.click()
    const alert = retry.getByRole('alert')
    await alert.waitFor()
    assert.equal(await alert.textContent(), '操作失败，请重试。')
    assert.equal(await ok.getAttribute('aria-disabled'), null, 'failure allows another try')
    await focused(ok, 'focus stays on OK after a failure')
    await capture('confirm-error')
    await press('Enter')
    await retry.waitFor({ state: 'detached' })
    assert.equal(await calls('native:retry'), 2)
    assert.equal(await effect('Confirm').locator('output').textContent(), '已确认')
    await focused(trigger, 'focus returns to the standalone trigger')

    // Cancel emits Cancelled without starting an action.
    await press('Enter')
    await retry.waitFor()
    assert.equal(await retry.getByRole('alert').count(), 0, 'a new open clears the old error')
    await press('Escape')
    await retry.waitFor({ state: 'detached' })
    assert.equal(await effect('Confirm').locator('output').textContent(), '已取消')
    assert.equal(await calls('native:retry'), 2)
  }

  async function referenceParity() {
    // The Lobe side shows the same panels and nesting, so the screenshots compare like with like.
    const lobe = page.locator('#Drawer .reference')
    await lobe.getByRole('button', { name: '打开抽屉' }).click()
    const panel = page.getByRole('dialog', { name: '抽屉示例' })
    await panel.waitFor()
    await page.waitForTimeout(400)
    await capture('drawer-lobe')
    await press('Escape')
    await panel.waitFor({ state: 'detached' })
    await page.locator('#Confirm .reference').getByRole('button', { name: '打开确认框' }).click()
    const dialog = page.getByRole('dialog', { name: '继续操作？' })
    await dialog.waitFor()
    await page.waitForTimeout(300)
    await capture('confirm-lobe')
    await dialog.getByRole('button', { name: '取消' }).click()
    await dialog.waitFor({ state: 'detached' })
  }

  async function nativeShots() {
    await opener.click()
    await detail.waitFor()
    await page.waitForTimeout(400)
    await capture('drawer-effect')
    await press('Escape')
    await detail.waitFor({ state: 'detached' })
    await effect('Confirm').getByRole('button', { name: '打开确认框' }).click()
    await retry.waitFor()
    await page.waitForTimeout(300)
    await capture('confirm-effect')
    await press('Escape')
    await retry.waitFor({ state: 'detached' })
  }

  try {
    await load()
    await nestedDrawers()
    await confirmInDrawer()
    await confirmRetry()
    if (engine === chromium)
      for (const theme of ['light', 'dark']) {
        await load()
        await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), theme)
        suffix = `-${theme}`
        await referenceParity()
        await nativeShots()
        suffix = ''
      }

    const scripts = []
    page.on('request', (req) => req.resourceType() === 'script' && scripts.push(new URL(req.url()).pathname))
    await load('?native')
    assert.equal(await page.locator('.reference > *').count(), 0)
    assert(
      scripts.some((path) => path.startsWith('/assets/overlays-')),
      'scripts were recorded',
    )
    const react = scripts.filter((path) => /react|lobehub|motion|overlays-reference/.test(path))
    assert.deepEqual(react, [], 'no React or reference script in ?native')
    await nestedDrawers()
    await confirmInDrawer()
    await confirmRetry()
    assert.deepEqual(errors, [])
    console.log(`${engine.name()}: nesting, focus, Escape and async confirm passed (page and ?native)`)
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of engines) await check(engine)
} finally {
  await server.close()
}
