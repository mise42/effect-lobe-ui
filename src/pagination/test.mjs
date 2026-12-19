// Checks src/pagination/demo.html: Lobe UI Pagination (React) against src/pagination/index.ts (Effect).
// Covers pagination boundaries, page-size switching & clamping, quick jumper, simple mode, disabled state,
// and keyboard/focus behaviour on both sides and under `?native`, plus visual and 360px responsive checks.
// Run after `npm run build` so the preview serves the packaged components and stylesheet.
import { accessSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

accessSync('dist/src/pagination/demo.html')
const out = 'test-results/screenshots/pagination'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/pagination/demo.html', server.resolvedUrls.local[0]).href

const failures = []
const check = (ok, message) => {
  if (!ok) failures.push(message)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`)
}

const properties = [
  'display',
  'align-items',
  'justify-content',
  'column-gap',
  'height',
  'min-width',
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'border-top-left-radius',
  'cursor',
]

const snapshotNav = (cell) =>
  cell.evaluate((root, props) => {
    const nav = root.querySelector('nav.lobe-pagination')
    if (!nav) return []
    const items = [
      ['nav', nav],
      ['prev', nav.querySelector('.lobe-pagination__prev')],
      ['current', nav.querySelector('[aria-current="page"]')],
      ['next', nav.querySelector('.lobe-pagination__next')],
      ['jump', nav.querySelector('.lobe-pagination__jump')],
      ['size', nav.querySelector('.lobe-pagination__size-changer')],
      ['input', nav.querySelector('.lobe-pagination__jumper-input')],
    ].filter(([, el]) => el)
    return items.map(([label, el]) => {
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      const values = Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)]))
      values.boxW = rect.width.toFixed(1)
      values.boxH = rect.height.toFixed(1)
      return { label, values }
    })
  }, properties)

async function compare(page, theme) {
  const mismatches = []
  const rows = await page.locator('#matrix > section').evaluateAll((els) => els.map((el) => el.id))
  for (const id of rows) {
    const a = await snapshotNav(page.locator(`#${id} .reference`))
    const b = await snapshotNav(page.locator(`#${id} .effect`))
    for (const item of a) {
      const peer = b.find((x) => x.label === item.label)
      if (!peer) {
        mismatches.push({ theme, row: id, element: item.label, property: 'present', react: 'yes', effect: 'no' })
        continue
      }
      for (const property of Object.keys(item.values)) {
        if (item.values[property] !== peer.values[property]) {
          mismatches.push({
            theme,
            row: id,
            element: item.label,
            property,
            react: item.values[property],
            effect: peer.values[property],
          })
        }
      }
    }
  }
  return mismatches
}

async function run(engine) {
  const name = engine.name()
  let browser
  try {
    browser = await engine.launch(engine === chromium ? { executablePath } : {})
  } catch (error) {
    if (engine === chromium) throw error
    console.log(`SKIP ${name}: ${error.message.split('\n')[0]}`)
    return { skipped: name }
  }
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const press = (key) => page.keyboard.press(key)
  const settle = () => page.waitForTimeout(80)

  async function load(search = '') {
    await page.goto(url + search, { waitUntil: 'networkidle' })
    await page.locator('#disabled .effect nav.lobe-pagination').waitFor()
    if (!search) await page.locator('#disabled .reference nav.lobe-pagination').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }

  async function exercise(side, label) {
    const cell = (row) => page.locator(`#${row} .${side}`)
    const state = (row) => cell(row).locator('[data-probe=state]').innerText()
    const tag = `${name} ${label}`

    // 1. Basic: initial page 1, prev disabled, next enabled, auto size changer (> 50), total range.
    const basic = cell('basic')
    check(
      (await basic.locator('nav.lobe-pagination').getAttribute('aria-label')) === 'Pagination',
      `${tag} basic nav has aria-label Pagination`,
    )
    check(
      (await basic.locator('.lobe-pagination__prev').isDisabled()) &&
        !(await basic.locator('.lobe-pagination__next').isDisabled()),
      `${tag} basic page 1 disables prev and enables next`,
    )
    check(
      (await basic.locator('.lobe-pagination__total').innerText()) === '1-10 / 共 120 条',
      `${tag} basic total range starts at 1-10 / 共 120 条`,
    )
    check(
      (await basic.locator('.lobe-pagination__size-changer').count()) === 0,
      `${tag} basic hides size changer when showSizeChanger is false`,
    )

    // Keyboard activation on Next, page number, and ellipsis jump-next (+5) / jump-prev (-5).
    await basic.locator('.lobe-pagination__next').focus()
    await press('Enter')
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '2',
      `${tag} basic Enter on next goes to page 2`,
    )
    check(
      (await basic.locator('.lobe-pagination__total').innerText()) === '11-20 / 共 120 条',
      `${tag} basic total range updates to 11-20`,
    )
    // Firefox can retain pointer modality after a click; tab back from the last page to test :focus-visible.
    await basic.locator('.lobe-pagination__item').last().focus()
    await press('Shift+Tab')
    await settle()
    const focusSwap = await basic.locator('[data-pagination-jump=next]').evaluate((btn) => {
      const dots = btn.querySelector('span[aria-hidden]')
      const icon = btn.querySelector('svg')
      return (
        btn.matches(':focus-visible') &&
        getComputedStyle(dots).visibility === 'hidden' &&
        getComputedStyle(icon).visibility === 'visible'
      )
    })
    check(focusSwap, `${tag} jump-next reveals chevron icon on keyboard focus`)
    await press('Space')
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '7',
      `${tag} basic Space on jump-next jumps +5 (2 -> 7)`,
    )
    check(
      (await basic.locator('[data-pagination-jump=prev]').count()) === 1 &&
        (await basic.locator('[data-pagination-jump=next]').count()) === 1,
      `${tag} basic page 7 renders both jump-prev and jump-next`,
    )
    await basic.locator('[data-pagination-jump=prev]').click()
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '2',
      `${tag} basic click jump-prev jumps -5 (7 -> 2)`,
    )
    await basic.locator('.lobe-pagination__item', { hasText: /^12$/ }).click()
    await settle()
    check(
      (await basic.locator('.lobe-pagination__next').isDisabled()) &&
        !(await basic.locator('.lobe-pagination__prev').isDisabled()),
      `${tag} basic last page (12) disables next and enables prev`,
    )

    // QuickJumper without goButton: Enter, clamping, invalid clear, blur commit.
    const basicInput = basic.locator('input[aria-label="Go to page"]')
    await basicInput.fill('999')
    await basicInput.press('Enter')
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '12' &&
        (await basicInput.inputValue()) === '',
      `${tag} basic jumper clamps 999 to last page and clears input`,
    )
    await basicInput.fill('0')
    await basicInput.press('Enter')
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '1',
      `${tag} basic jumper clamps 0 to page 1`,
    )
    await basicInput.fill('abc')
    await basicInput.press('Enter')
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '1' &&
        (await basicInput.inputValue()) === '',
      `${tag} basic jumper ignores invalid text and clears`,
    )
    await basicInput.fill('4')
    await basicInput.blur()
    await settle()
    check(
      (await basic.locator('[aria-current=page]').innerText()) === '4',
      `${tag} basic jumper without goButton commits on blur`,
    )

    // 2. Boundaries: total=0, total=1, hideOnSinglePage, total=50 vs 51 size-changer threshold, shrink clamp.
    const bounds = cell('boundaries')
    check(
      (await bounds.locator('.lobe-pagination__total').innerText()) === '0-0 / 共 0 条' &&
        (await bounds.locator('.lobe-pagination__prev').isDisabled()) &&
        (await bounds.locator('.lobe-pagination__next').isDisabled()),
      `${tag} boundaries total=0 shows 0-0 and disables prev & next`,
    )
    await bounds.getByRole('button', { name: 'total=1', exact: true }).click()
    await settle()
    check(
      (await bounds.locator('.lobe-pagination__total').innerText()) === '1-1 / 共 1 条' &&
        (await bounds.locator('.lobe-pagination__item').count()) === 1,
      `${tag} boundaries total=1 shows single page item`,
    )
    await bounds.getByRole('button', { name: '隐藏单页' }).click()
    await settle()
    check(
      (await bounds.locator('nav.lobe-pagination').count()) === 0,
      `${tag} boundaries hideOnSinglePage hides nav when pageCount <= 1`,
    )
    await bounds.getByRole('button', { name: 'total=50', exact: true }).click()
    await settle()
    check(
      (await bounds.locator('nav.lobe-pagination').count()) === 1 &&
        (await bounds.locator('.lobe-pagination__size-changer').count()) === 0,
      `${tag} boundaries total=50 shows nav and keeps auto size changer off`,
    )
    await bounds.getByRole('button', { name: 'total=51', exact: true }).click()
    await settle()
    check(
      (await bounds.locator('.lobe-pagination__size-changer').count()) === 1,
      `${tag} boundaries total=51 auto-enables size changer`,
    )
    await bounds.getByRole('button', { name: 'total=120', exact: true }).click()
    await settle()
    await bounds.locator('.lobe-pagination__item', { hasText: /^12$/ }).click()
    await settle()
    check((await state('boundaries')).includes('page=12'), `${tag} boundaries reaches page 12`)
    await bounds.getByRole('button', { name: 'total=50', exact: true }).click()
    await settle()
    check(
      (await bounds.locator('[aria-current=page]').innerText()) === '5' &&
        (await state('boundaries')).includes('page=5'),
      `${tag} boundaries shrinking total 120 -> 50 clamps current 12 -> 5`,
    )

    // 3. Page size changer: keyboard open, Escape focus return, ArrowDown + Enter selection & page clamping.
    const sc = cell('size-changer')
    const trigger = sc.locator('.lobe-pagination__size-changer')
    const openListbox = page.locator('[role=listbox]:visible')
    check((await state('size-changer')) === 'page=5 size=10', `${tag} size-changer starts at page 5, size 10`)
    await trigger.focus()
    await press('Enter')
    await openListbox.last().waitFor({ state: 'visible' })
    check((await openListbox.count()) === 1, `${tag} size-changer Enter opens listbox`)
    await press('Escape')
    await openListbox.waitFor({ state: 'hidden' })
    await trigger.and(page.locator(':focus')).waitFor()
    check((await openListbox.count()) === 0, `${tag} size-changer Escape closes listbox`)
    const backOnTrigger = await trigger.evaluate((el) => document.activeElement === el)
    check(backOnTrigger, `${tag} size-changer Escape returns focus to trigger`)
    check(
      (await state('size-changer')) === 'page=5 size=10',
      `${tag} size-changer Escape leaves page and size unchanged`,
    )

    // Open with ArrowDown, pick "50 / page" (index 2 -> two ArrowDowns from 10 -> 25 -> 50) with Enter.
    for (const size of [10, 25, 50]) {
      await press('ArrowDown')
      await openListbox.locator('[role=option]:focus', { hasText: `${size} / page` }).waitFor()
    }
    await press('Enter')
    await openListbox.waitFor({ state: 'hidden' })
    await trigger.and(page.locator(':focus')).waitFor()
    check(
      (await state('size-changer')) === 'page=3 size=50',
      `${tag} size-changer keyboard 10 -> 50 clamps page 5 -> 3 (${await state('size-changer')})`,
    )
    check(
      (await sc.locator('.lobe-pagination__total').innerText()) === '101-120 / 共 120 条',
      `${tag} size-changer updates total range to 101-120`,
    )
    const focusAfterPick = await trigger.evaluate((el) => document.activeElement === el)
    check(focusAfterPick, `${tag} size-changer Enter pick returns focus to trigger`)

    // Pointer selection: switch 50 -> 25.
    await trigger.click()
    await openListbox.last().waitFor({ state: 'visible' })
    await openListbox.last().locator('[role=option]', { hasText: '25 / page' }).click()
    await page.waitForTimeout(200)
    check(
      (await state('size-changer')) === 'page=3 size=25',
      `${tag} size-changer pointer pick 25 / page updates size while keeping page 3`,
    )

    // 4. QuickJumper with goButton: blur does NOT jump; go button & Enter DO jump.
    const qj = cell('quick-jumper')
    const qjInput = qj.locator('input[aria-label="Go to page"]')
    await qjInput.fill('6')
    await qjInput.blur()
    await settle()
    check(
      (await state('quick-jumper')) === 'page=2',
      `${tag} quick-jumper with goButton ignores blur`,
    )
    const goBtn = qj.locator('.lobe-pagination__go')
    await goBtn.focus()
    await press('Space')
    await settle()
    check(
      (await state('quick-jumper')) === 'page=6' && (await qjInput.inputValue()) === '',
      `${tag} quick-jumper Space on goButton jumps to page 6 and clears`,
    )
    await qjInput.fill('4')
    await qjInput.press('Enter')
    await settle()
    check((await state('quick-jumper')) === 'page=4', `${tag} quick-jumper Enter jumps to page 4`)

    // 5. Simple mode (editable & readOnly).
    const simple = cell('simple')
    const simpleInput = simple.locator('input[aria-label="Current page"]')
    check((await simpleInput.count()) === 1, `${tag} simple row has one editable input and one readOnly`)
    await simpleInput.fill('7')
    await simpleInput.press('Enter')
    await settle()
    check((await state('simple')).includes('simple=7'), `${tag} simple Enter jumps to page 7`)
    await simpleInput.fill('bad')
    await simpleInput.blur()
    await settle()
    check(
      (await simpleInput.inputValue()) === '7',
      `${tag} simple invalid input restores current page 7`,
    )
    await simple.locator('nav.lobe-pagination').nth(1).locator('.lobe-pagination__next').click()
    await settle()
    check((await state('simple')).includes('readonly=3'), `${tag} simple readOnly next button advances to 3`)

    // 6. Small & showLessItems: 3-page jump step.
    const small = cell('small-less')
    check(
      (await small.locator('nav.lobe-pagination').getAttribute('data-size')) === 'small',
      `${tag} small-less has data-size=small`,
    )
    await small.locator('[data-pagination-jump=prev]').click()
    await settle()
    check(
      (await state('small-less')) === 'page=7 size=10',
      `${tag} showLessItems jump-prev steps by -3 (10 -> 7)`,
    )

    // 7. Disabled: every button, select trigger, input, and go button disabled and ignores interaction.
    const dis = cell('disabled')
    const allDisabled = await dis.locator('nav.lobe-pagination').evaluate((nav) => {
      const buttons = [...nav.querySelectorAll('button')]
      const inputs = [...nav.querySelectorAll('input:not([aria-hidden="true"])')]
      return (
        buttons.length >= 6 &&
        inputs.length === 1 &&
        buttons.every((b) => b.disabled || b.hasAttribute('data-disabled')) &&
        inputs.every((i) => i.disabled)
      )
    })
    check(allDisabled, `${tag} disabled pagination disables every button, select trigger and input`)
    await dis.locator('.lobe-pagination__next').click({ force: true })
    await dis.locator('.lobe-pagination__size-changer').click({ force: true })
    await settle()
    check(
      (await state('disabled')) === 'changes=0' &&
        (await page.locator('[role=listbox]:visible').count()) === 0,
      `${tag} disabled pagination ignores click on next and size changer`,
    )
  }

  await load()
  for (const side of ['reference', 'effect']) await exercise(side, side)
  await load('?native')
  await exercise('effect', '?native')
  check((await page.locator('.reference > *').count()) === 0, `${name} ?native renders no reference cells`)

  let mismatches = []
  if (engine === chromium) {
    await load()
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.click('#theme')
      await page.mouse.move(0, 0)
      await page.screenshot({ path: `${out}/${theme}.png`, fullPage: true, animations: 'disabled' })
      mismatches.push(...(await compare(page, theme)))
    }
    await page.click('#theme')

    // Capture full open size-changer popup & keyboard focus on ellipsis jump on native side.
    const scTrigger = page.locator('#size-changer .effect .lobe-pagination__size-changer')
    await scTrigger.click()
    await page.locator('[role=listbox]:visible').last().waitFor({ state: 'visible' })
    await page.waitForTimeout(200)
    const rowBox = await page.locator('#size-changer').boundingBox()
    const popBox = await page.locator('[role=listbox]:visible').last().boundingBox()
    const clipX = Math.max(0, Math.floor(Math.min(rowBox.x, popBox.x) - 8))
    const clipY = Math.max(0, Math.floor(Math.min(rowBox.y, popBox.y) - 8))
    const clipRight = Math.ceil(Math.max(rowBox.x + rowBox.width, popBox.x + popBox.width) + 12)
    const clipBottom = Math.ceil(Math.max(rowBox.y + rowBox.height, popBox.y + popBox.height) + 16)
    await page.screenshot({
      path: `${out}/size-popup.png`,
      clip: { x: clipX, y: clipY, width: clipRight - clipX, height: clipBottom - clipY },
      animations: 'disabled',
    })
    await press('Escape')
    await page.waitForTimeout(200)

    await page.locator('#small-less .effect [data-pagination-jump=next]').focus()
    await settle()
    await page.locator('#small-less').screenshot({ path: `${out}/focus-jump.png`, animations: 'disabled' })

    // 360px narrow viewport: responsive shrinks to 24px and ?native has no horizontal page overflow.
    await page.setViewportSize({ width: 360, height: 800 })
    await load('?native')
    const responsiveHeight = await page
      .locator('#align-responsive .effect .lobe-pagination__item')
      .first()
      .evaluate((el) => Math.round(el.getBoundingClientRect().height))
    check(
      responsiveHeight === 24,
      `${name} 360px responsive pagination shrinks item height to 24px (${responsiveHeight}px)`,
    )
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    check(overflow <= 0, `${name} 360px ?native page has no horizontal overflow (${overflow}px)`)
    await page.screenshot({ path: `${out}/narrow.png`, fullPage: true, animations: 'disabled' })
  }

  check(errors.length === 0, `${name} no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await browser.close()
  return { mismatches }
}

try {
  const results = []
  for (const engine of [chromium, firefox, webkit]) results.push(await run(engine))
  const mismatches = results.flatMap((r) => r.mismatches ?? [])
  console.log(
    '\nComputed-style differences (signals for review, not failures):\n' +
      (mismatches.length
        ? mismatches
            .map(
              (m) => `${m.theme} ${m.row} ${m.element} ${m.property}: React ${m.react} / Effect ${m.effect}`,
            )
            .join('\n')
        : '(none)'),
  )
  const skipped = results.filter((r) => r.skipped).map((r) => r.skipped)
  writeFileSync(`${out}/pagination-diff.json`, JSON.stringify({ mismatches, skipped, failures }, null, 2))
  console.log(
    `\n${failures.length ? `${failures.length} check(s) failed` : 'All pagination checks passed'}${skipped.length ? `; skipped ${skipped}` : ''}; artifacts in ${out}`,
  )
  process.exitCode = failures.length ? 1 : 0
} finally {
  await server.close()
}
