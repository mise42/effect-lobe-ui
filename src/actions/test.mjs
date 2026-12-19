import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

// Keyboard and focus checks for src/actions/demo.html: each step runs on the Lobe
// reference and on the native Effect side, then again with `?native`.
const out = 'test-results/screenshots/actions'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({
  root: process.cwd(),
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/actions/demo.html', server.resolvedUrls.local[0]).href
async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const press = (key) => page.keyboard.press(key)
  const capture = (name) =>
    engine === chromium &&
    page.screenshot({
      path: `${out}/${page.url().includes('?native') ? 'native-' : ''}${name}.png`,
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
  const dialog = () => page.locator('[role=dialog]:visible')
  const settle = () => page.waitForTimeout(150)

  async function load(search = '') {
    const native = search === '?native'
    const ready = page.locator(native ? '#Icon .effect > *' : '#Icon .reference > *').first()
    await page.goto(url + search, { waitUntil: 'networkidle' })
    await ready.waitFor()
    for (const id of ['Icon', 'Popover']) await page.locator(`#${id} .effect > *`).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
  }

  async function icons(side) {
    const cell = page.locator(`#Icon .${side}`)
    const svgs = await cell.locator('svg').evaluateAll((list) =>
      list.map((svg) => {
        const { width, height } = svg.getBoundingClientRect()
        return [svg.getAttribute('width'), svg.getAttribute('height'), width, height]
      }),
    )
    assert.deepEqual(svgs, [
      ['1em', '1em', 14, 14],
      ['16', '16', 16, 16],
      ['14', '14', 14, 14],
      ['20', '20', 20, 20],
      ['24', '24', 24, 24],
      ['20', '20', 20, 20],
    ])
    assert.equal(await cell.getByRole('img', { name: 'Delete' }).count(), 1, side)
    const spans = await cell
      .locator(side === 'effect' ? '.el-icon' : '.lobe-icon')
      .evaluateAll((list) =>
        list.map((el) => [
          el.getAttribute('role'),
          el.getAttribute('aria-hidden'),
          el.getAttribute('aria-label'),
        ]),
      )
    // Lobe gives every icon role=img, so unlabelled ones are nameless images.
    // Native hides them instead, which is what lucide-react does for its svg.
    const unlabelled = side === 'effect' ? [null, 'true', null] : ['img', null, null]
    assert.deepEqual(spans, [...Array(5).fill(unlabelled), ['img', null, 'Delete']], side)
    return svgs
  }

  async function popover(side) {
    const cell = page.locator(`#Popover .${side}`)
    const trigger = cell.getByRole('button').first()
    assert.equal(await trigger.getAttribute('aria-label'), '提醒，2 条未读')
    const mark = () => dialog().getByRole('button', { name: '全部标为已读' })
    await trigger.waitFor()
    assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')

    const opens = async (key) => {
      await trigger.focus()
      await press(key)
      await dialog().waitFor()
      assert.equal(await trigger.getAttribute('aria-expanded'), 'true', `${side} ${key}`)
      // Base UI and the kit both focus the first tabbable element in the popup.
      await focused(mark())
    }
    const closed = async () => {
      await dialog().waitFor({ state: 'hidden' })
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    }

    await opens('Enter')
    const [t, p] = [await trigger.boundingBox(), await dialog().boundingBox()]
    const placement = {
      gap: +(p.y - (t.y + t.height)).toFixed(1),
      left: +(p.x - t.x).toFixed(1),
    }
    assert(
      placement.gap >= 4 && placement.gap <= 8,
      `${side} popup below trigger ${JSON.stringify(placement)}`,
    )
    assert(Math.abs(placement.left) <= 1, `${side} popup left aligned ${JSON.stringify(placement)}`)
    await capture(`Popover-${side}`)
    // Shift+Tab from the first element goes back to the trigger and keeps the popover open.
    await press('Shift+Tab')
    await focused(trigger)
    await settle()
    assert(await dialog().isVisible(), `${side} stays open on Shift+Tab to the trigger`)
    await press('Escape')
    await closed()
    await focused(trigger)

    // Tab past the last element leaves the popup for whatever follows the trigger, and closes it.
    await opens('Space')
    await press('Tab')
    await closed()
    const after = await trigger.evaluate(
      (el) =>
        document.activeElement !== el &&
        !!(el.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING),
    )
    assert(after, `${side} Tab out of the popup moves on past the trigger`)

    await opens('Enter')
    await press('Escape')
    await closed()
    await focused(trigger)

    await trigger.click()
    await dialog().waitFor()
    await page.mouse.click(8, 8)
    await closed()

    await trigger.click()
    await dialog().waitFor()
    await mark().click()
    await dialog().getByText('没有未读提醒').waitFor()
    await settle()
    assert(await dialog().isVisible(), `${side} stays open after 全部标为已读`)
    await cell.getByRole('button', { name: '提醒', exact: true }).waitFor()
    await press('Escape')
    await closed()
    await focused(trigger)
    return placement
  }

  async function popoverOptions() {
    const option = (name) => page.locator(`#PopoverOptions [data-option=${name}]`)
    const state = (name) => option(name).locator('output').innerText()
    const button = (name) => option(name).locator('button').first()

    // hover: opens after Lobe's 100 ms, closes after the pointer leaves, ignores a press.
    const hover = button('hover')
    await page.mouse.move(0, 0)
    await hover.hover()
    const start = Date.now()
    await page.waitForTimeout(40)
    assert.equal(await state('hover'), 'false', 'hover waits before opening')
    await option('hover').locator('output', { hasText: 'true' }).waitFor({ timeout: 1000 })
    const delay = Date.now() - start
    assert(delay >= 90, `hover opened after ${delay} ms`)
    assert.equal(await hover.getAttribute('aria-expanded'), 'true')
    await page.mouse.move(0, 0)
    await option('hover').locator('output', { hasText: 'false' }).waitFor({ timeout: 1000 })
    await hover.focus()
    await press('Enter')
    await settle()
    assert.equal(await state('hover'), 'false', 'a hover-only trigger ignores Enter, as in Lobe')

    // disabled: a disabled button that never opens.
    const disabled = button('disabled')
    assert(await disabled.isDisabled())
    await disabled.hover()
    await page.waitForTimeout(300)
    await disabled.click({ force: true })
    await disabled.dispatchEvent('click')
    await settle()
    assert.equal(await state('disabled'), 'false')
    assert.equal(await disabled.getAttribute('aria-expanded'), 'false')
    await page.mouse.move(0, 0)

    // initialFocus: false leaves focus on the trigger.
    const noFocus = button('noFocus')
    await noFocus.focus()
    await press('Enter')
    await option('noFocus').locator('output', { hasText: 'true' }).waitFor()
    await dialog().waitFor()
    await settle()
    await focused(noFocus)
    await press('Escape')
    await option('noFocus').locator('output', { hasText: 'false' }).waitFor()
    await focused(noFocus)
  }

  async function inputAnchor() {
    const input = page.getByRole('combobox', { name: 'Search' })
    const outside = page.getByLabel('Other field')
    await input.click()
    await dialog().waitFor()
    await settle()
    await focused(input)
    assert.equal(await dialog().getAttribute('id'), await input.getAttribute('aria-controls'))
    const anchor = await input.boundingBox()
    const popup = await dialog().boundingBox()
    assert(Math.abs(popup.x - anchor.x) < 1)
    assert(Math.abs(popup.width - anchor.width) < 1)
    assert(Math.abs(popup.y - anchor.y - anchor.height - 6) < 1)
    await page.keyboard.type('ac')
    await dialog().locator('button').focus()
    await input.focus()
    await settle()
    assert(await dialog().isVisible(), 'returning to the input is not an outside interaction')
    await input.dblclick()
    await settle()
    assert.equal(await input.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)), 'ac')
    assert(await dialog().isVisible())
    await focused(input)
    await press('Escape')
    await dialog().waitFor({ state: 'hidden' })
    await focused(input)
    await press('ArrowDown')
    await dialog().waitFor()
    await focused(input)
    await outside.click()
    await dialog().waitFor({ state: 'hidden' })
    await settle()
    await focused(outside)
  }

  async function native() {
    await page.locator('#theme').focus()
    await press('Tab')
    if (await page.locator('#Popover .reference button').count()) {
      // The reference trigger comes first in tab order.
      await focused(page.locator('#Popover .reference button'))
      await press('Tab')
    }
    await focused(page.locator('#Popover .effect button').first())
    const placement = await popover('effect')
    const actions = page.locator('#ActionIcon .effect')
    const trigger = actions.getByRole('button', { name: '大小写' })
    assert.deepEqual(
      await actions
        .locator('button')
        .evaluateAll((nodes) => nodes.map((n) => [n.offsetWidth, n.offsetHeight])),
      [
        [24, 24],
        [36, 36],
        [44, 44],
      ],
    )
    assert(await actions.getByRole('button', { name: '删除' }).isDisabled())
    await trigger.focus()
    await press('Enter')
    const menu = page.getByRole('menu')
    await menu.waitFor()
    await press('Escape')
    await menu.waitFor({ state: 'hidden' })
    await focused(trigger)
    await press('ArrowDown')
    await menu.waitFor()
    await press('End')
    await press('Enter')
    await menu.waitFor({ state: 'hidden' })
    await focused(trigger)
    assert.equal(await actions.locator('output').textContent(), 'AA')
    await press('Shift+Tab')
    await focused(actions.getByRole('button', { name: '重置' }))
    await press('Space')
    assert.equal(await actions.locator('output').textContent(), 'Aa')
    if (engine === chromium) await popoverOptions()
    await inputAnchor()
    return placement
  }

  try {
    await load()
    const sizes = {
      reference: await icons('reference'),
      effect: await icons('effect'),
    }
    assert.deepEqual(sizes.effect, sizes.reference)
    await page.locator('#theme').focus()
    await press('Tab')
    await focused(page.locator('#Popover .reference button'))
    const reference = await popover('reference')
    await load()
    const effect = await native()
    console.log('Popover placement (gap, left offset)', { reference, effect })
    for (const key of ['gap', 'left'])
      assert(Math.abs(effect[key] - reference[key]) <= 0.5, `popover ${key} matches Lobe within 0.5 px`)
    await capture('compare')

    const scripts = []
    page.on('request', (req) => {
      if (req.resourceType() === 'script') scripts.push(new URL(req.url()).pathname)
    })
    await load('?native')
    assert.equal(await page.locator('.reference > *').count(), 0)
    const react = scripts.filter((path) => /react|lobehub|motion|actions-reference/.test(path))
    assert(
      scripts.some((path) => /\/assets\/actions-.*\.js$/.test(path)),
      'scripts were recorded',
    )
    assert.deepEqual(react, [], 'no React or reference script in ?native')
    console.log(`?native loaded ${scripts.length} scripts, none from React, Motion, Lobe or the reference`)
    await icons('effect')
    await native()
    await capture('page')
    assert.deepEqual(errors, [])
    console.log('Icon and Popover keyboard and focus passed against Lobe and in ?native mode')
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of [chromium, firefox, webkit]) {
    console.log(engine.name())
    await check(engine)
  }
} finally {
  await server.close()
}
