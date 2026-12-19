// Checks src/navigation/demo.html: Lobe UI Tabs, Breadcrumb and Steps (React) against src/navigation/index.ts (Effect).
// Keyboard, focus and disabled behaviour run in Chromium, Firefox and WebKit on both sides and under
// `?native`; the computed-style comparison, screenshots and the 360px layout run in Chromium only.
// Run after npm run build so the preview uses the packaged components and stylesheet.
import { accessSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

accessSync('dist/src/navigation/demo.html')
const out = 'test-results/screenshots/navigation'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/navigation/demo.html', server.resolvedUrls.local[0]).href

const failures = []
const check = (ok, message) => {
  if (!ok) failures.push(message)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`)
}

const properties = [
  'display',
  'flex-direction',
  'align-items',
  'justify-content',
  'row-gap',
  'column-gap',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'line-height',
  'white-space',
  'overflow-x',
  'text-overflow',
  'border-top-width',
  'border-top-color',
  'border-top-left-radius',
  'box-shadow',
  'cursor',
  'list-style-type',
]
const snapshot = (cell) =>
  cell.evaluate((root, properties) => {
    const counts = {}
    return [...root.querySelectorAll('*')]
      .filter((el) => !el.closest('svg'))
      .map((el) => {
        const tag = el.tagName.toLowerCase()
        counts[tag] = (counts[tag] ?? 0) + 1
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        const values = Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]))
        values.width = rect.width.toFixed(1)
        values.height = rect.height.toFixed(1)
        return { tag, label: `${tag}#${counts[tag]}`, values }
      })
  }, properties)

async function compare(page, theme) {
  const mismatches = []
  const rows = await page.locator('#matrix > section').evaluateAll((els) => els.map((el) => el.id))
  for (const id of rows) {
    const a = await snapshot(page.locator(`#${id} .reference`))
    const b = await snapshot(page.locator(`#${id} .effect`))
    if (a.map((e) => e.tag).join() !== b.map((e) => e.tag).join()) {
      mismatches.push({
        theme,
        row: id,
        element: '(structure)',
        property: 'tags',
        react: a.map((e) => e.tag).join(' '),
        effect: b.map((e) => e.tag).join(' '),
      })
      continue
    }
    a.forEach((x, i) => {
      for (const property of Object.keys(x.values))
        if (x.values[property] !== b[i].values[property])
          mismatches.push({
            theme,
            row: id,
            element: x.label,
            property,
            react: x.values[property],
            effect: b[i].values[property],
          })
    })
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
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const press = (key) => page.keyboard.press(key)
  const settle = () => page.waitForTimeout(80)
  const active = () =>
    page.evaluate(() => {
      const el = document.activeElement
      return {
        text: el?.textContent?.trim() ?? '',
        role: el?.getAttribute('role') ?? el?.tagName.toLowerCase(),
      }
    })

  async function load(search = '') {
    await page.goto(url + search, { waitUntil: 'networkidle' })
    await page.locator('#steps-guide .effect li').first().waitFor()
    if (!search) await page.locator('#steps-guide .reference li').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    // Both sides measure the active tab after mounting; keys sent earlier can race React's first effects.
    for (const side of search ? ['effect'] : ['reference', 'effect'])
      await page
        .locator(`#tabs-rounded .${side} [role=tablist] > [role=presentation]:not([hidden])`)
        .waitFor()
  }

  async function keyboard(side, label) {
    const cell = (row) => page.locator(`#${row} .${side}`)
    const tab = (row, text) => cell(row).getByRole('tab', { name: text })
    const selected = (row) => cell(row).locator('[role=tab][aria-selected=true]').innerText()
    const panel = (row) => cell(row).locator('[role=tabpanel]:not([hidden]):not([inert])').innerText()
    const tag = `${name} ${label}`

    // Roving tab stop: Tab from the element before the list lands on the active tab only.
    const stops = await cell('tabs-rounded')
      .locator('[role=tab]')
      .evaluateAll((els) => els.map((el) => el.tabIndex))
    check(
      stops.filter((t) => t === 0).length === 1 && stops[0] === 0,
      `${tag} tabs: one tab stop, on the active tab (${stops})`,
    )
    await tab('tabs-rounded', '相册简介').focus()
    await press('ArrowRight')
    await settle()
    let now = await active()
    check(now.text === '全部照片', `${tag} ArrowRight moves focus to 全部照片 (${now.text})`)
    check((await selected('tabs-rounded')) === '相册简介', `${tag} focus alone does not activate`)
    await press('Enter')
    await settle()
    check((await selected('tabs-rounded')) === '全部照片', `${tag} Enter activates 全部照片`)
    check((await panel('tabs-rounded')) === '共有 24 张照片。', `${tag} panel follows the active tab`)
    check(
      (await cell('tabs-rounded').getByRole('tabpanel', { name: '全部照片' }).count()) === 1,
      `${tag} active tab names its panel`,
    )
    await press('ArrowRight')
    await settle()
    now = await active()
    // Kit and Base UI both keep disabled tabs focusable, so screen readers find them.
    check(now.text === '视频', `${tag} ArrowRight reaches disabled 视频 (${now.text})`)
    check(
      (await tab('tabs-rounded', '视频').getAttribute('aria-disabled')) === 'true',
      `${tag} disabled tab has aria-disabled`,
    )
    await press('Enter')
    await press('Space')
    await tab('tabs-rounded', '视频').click({ force: true })
    await settle()
    check(
      (await selected('tabs-rounded')) === '全部照片',
      `${tag} Enter, Space and click leave disabled 视频 inactive`,
    )
    await tab('tabs-rounded', '视频').focus()
    await press('End')
    await settle()
    check((await active()).text === '我的收藏', `${tag} End focuses the last tab`)
    await press('ArrowRight')
    await settle()
    check((await active()).text === '相册简介', `${tag} ArrowRight wraps to the first tab`)
    await press('End')
    await press('Home')
    await settle()
    check((await active()).text === '相册简介', `${tag} Home focuses the first tab`)
    await press('Space')
    await settle()
    check((await selected('tabs-rounded')) === '相册简介', `${tag} Space activates 相册简介`)
    await press('Tab')
    await settle()
    now = await active()
    check(now.role === 'tabpanel', `${tag} Tab moves from the active tab into its panel (${now.role})`)

    await tab('tabs-vertical', '相册简介').focus()
    await press('ArrowRight')
    await settle()
    check((await active()).text === '相册简介', `${tag} vertical tabs ignore ArrowRight`)
    await press('ArrowDown')
    await settle()
    check((await active()).text === '全部照片', `${tag} vertical tabs follow ArrowDown`)
    if (side === 'effect') {
      const vertical = cell('tabs-vertical')
      const kept = vertical.locator('[role=tabpanel][hidden][inert][tabindex="-1"]')
      await kept.waitFor({ state: 'attached' })
      const original = await kept.elementHandle()
      check((await selected('tabs-vertical')) === '全部照片', `${tag} activateOnFocus selects on ArrowDown`)
      check(
        await original.evaluate((el) => el.textContent.includes('潮汐')),
        `${tag} hidden panel retains content`,
      )
      await press('ArrowDown')
      await settle()
      check(
        (await active()).text === '视频' && (await selected('tabs-vertical')) === '全部照片',
        `${tag} disabled focus does not activate even with activateOnFocus`,
      )
      await press('Home')
      await vertical.locator('[role=tabpanel]').filter({ hasText: '24' }).waitFor({ state: 'detached' })
      check(
        await original.evaluate((el) => el.isConnected && !el.hidden && !el.inert && el.tabIndex === 0),
        `${tag} kept panel returns in place, other panel unmounts`,
      )
      await press('ArrowUp')
      await settle()
      check((await active()).text === '相册简介', `${tag} loopFocus=false stops at first`)
      const places = cell('tabs-overflow').locator('.lobe-tabs.places.compact')
      check(
        await places.evaluate(
          (el) => el.style.width === '100%' && el.querySelectorAll('.place').length === 7,
        ),
        `${tag} root and slot classes merge, styles.root wins`,
      )
      check((await selected('tabs-overflow')) === '城市', `${tag} defaultActiveKey selects non-first tab`)
      check(
        await places.evaluate((root) => {
          const list = root.querySelector('[role=tablist]').getBoundingClientRect()
          const tab = root.querySelector('[aria-selected=true]').getBoundingClientRect()
          return tab.left >= list.left - 1 && tab.right <= list.right + 1
        }),
        `${tag} offscreen default is fully visible without moving focus`,
      )
      await tab('tabs-overflow', '山川').click()
      await settle()
      check(
        (await selected('tabs-overflow')) === '山川',
        `${tag} parent rerender preserves uncontrolled selection`,
      )
      await tab('tabs-point', '我的收藏').click()
      await settle()
      check(
        (await selected('tabs-point')) === '我的收藏' &&
          !(await cell('tabs-point').locator('[role=tabpanel]').count()),
        `${tag} list without callback or panels works independently`,
      )
    }
    await page.mouse.click(5, 5)

    // Breadcrumb: links and buttons take focus, plain text and separators don't.
    const crumbs = cell('breadcrumb')
    const nav = crumbs.locator('nav')
    check((await nav.getAttribute('aria-label')) === 'breadcrumb', `${tag} breadcrumb nav is labelled`)
    const focusable = await crumbs
      .locator('a[href], button')
      .evaluateAll((els) => els.map((el) => el.textContent.trim()))
    check(focusable.join() === '首页,我的相册', `${tag} only 首页 and 我的相册 are focusable (${focusable})`)
    check(
      (await crumbs.locator('[aria-current=page]').innerText()) === '海边日出',
      `${tag} last crumb is the current page`,
    )
    check((await crumbs.locator('li > [aria-hidden=true]').count()) === 2, `${tag} two hidden separators`)
    const before = page.url()
    await crumbs.getByRole('link', { name: '首页' }).focus()
    await press('Enter')
    await settle()
    check(
      (await crumbs.locator('[data-probe=log]').innerText()) === 'Clicked 首页',
      `${tag} Enter on a routed link sends its click`,
    )
    check(page.url() === before, `${tag} routed link does not navigate`)
    await press('Tab')
    await press('Space')
    await settle()
    check(
      (await crumbs.locator('[data-probe=log]').innerText()) === 'Clicked 我的相册',
      `${tag} Tab then Space presses the button crumb`,
    )

    // Steps: progress only, marked for assistive technology.
    const steps = cell('steps')
    check(
      (await steps.locator('ol[aria-label="上传进度"][data-orientation=horizontal]').count()) === 1,
      `${tag} named progress list is horizontal on desktop`,
    )
    check(
      (await steps.locator('li[aria-current=step]').innerText()).includes('上传照片'),
      `${tag} current step is marked aria-current=step`,
    )
    const statuses = await steps.locator('li').evaluateAll((els) => els.map((el) => el.dataset.status))
    check(statuses.join() === 'finish,process,wait,wait', `${tag} step statuses follow current (${statuses})`)
    check(
      (await cell('steps-status').locator('li').nth(1).getAttribute('data-status')) === 'error',
      `${tag} an item's status wins`,
    )
    check((await steps.locator('a, button, [tabindex]').count()) === 0, `${tag} steps add no tab stops`)
  }

  await load()
  for (const side of ['reference', 'effect']) await keyboard(side, side)
  await load('?native')
  await keyboard('effect', '?native')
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
    // Focus ring and hover on the native side, for review.
    await page.locator('#tabs-rounded .effect').getByRole('tab', { name: '全部照片' }).focus()
    await press('ArrowRight')
    await page
      .locator('#tabs-rounded')
      .screenshot({ path: `${out}/focus-disabled.png`, animations: 'disabled' })

    // 360px: the page must not scroll sideways; a wide tab list scrolls on its own.
    await page.setViewportSize({ width: 360, height: 800 })
    for (const side of ['reference', 'effect']) {
      await page.locator(`#steps .${side} ol[data-orientation=vertical]`).waitFor()
    }
    await load('?native')
    const progress = page.locator('#steps .effect ol[data-orientation=vertical]')
    await progress.waitFor()
    check(
      await progress.evaluate((list) => {
        const titles = [...list.querySelectorAll('.el-steps-title')]
        return (
          getComputedStyle(list).flexDirection === 'column' &&
          titles.map((el) => el.textContent).join() === '选择,上传照片,生成预览,完成' &&
          titles.every((el) => el.clientWidth > 0 && el.scrollWidth <= el.clientWidth)
        )
      }),
      `${name} 360px all four progress titles fit vertically`,
    )
    const horizontal = page.locator('#steps-status .effect ol[data-orientation=horizontal]')
    const errorTitle = horizontal.locator('li[data-status=error] .el-steps-title')
    check(
      await errorTitle.evaluate((el) => {
        const style = getComputedStyle(el)
        return (
          getComputedStyle(el.closest('ol')).flexDirection === 'row' &&
          el.clientWidth > 0 &&
          el.scrollWidth > el.clientWidth &&
          style.overflowX === 'hidden' &&
          style.textOverflow === 'ellipsis' &&
          el.textContent === '上传高清原始照片' &&
          el.title === el.textContent
        )
      }),
      `${name} 360px explicit horizontal steps truncate but retain the full title`,
    )
    await page.screenshot({ path: `${out}/narrow.png`, fullPage: true, animations: 'disabled' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    check(overflow <= 0, `${name} 360px ?native page has no horizontal overflow (${overflow}px)`)
    const cells = await page
      .locator('#matrix .effect')
      .evaluateAll((els) =>
        els
          .map((el) => ({ row: el.parentElement.id, over: Math.round(el.scrollWidth - el.clientWidth) }))
          .filter((c) => c.over > 0),
      )
    check(cells.length === 0, `${name} 360px no native cell overflows (${JSON.stringify(cells)})`)
    // Squeezed horizontal steps cut their titles off instead of drawing over the next part.
    const overlaps = await page
      .locator('#matrix .effect ol[data-orientation=horizontal] > li')
      .evaluateAll((items) =>
        items.flatMap((li) => {
          const title = li.querySelector('.el-steps-title')
          const next = li.querySelector('.el-steps-connector') ?? li.nextElementSibling
          if (!title || !next) return []
          const clipped = getComputedStyle(title).overflowX === 'hidden'
          const right = title.getBoundingClientRect().left + (clipped ? title.clientWidth : title.scrollWidth)
          return right > next.getBoundingClientRect().left + 0.5 ? [title.textContent] : []
        }),
      )
    check(overlaps.length === 0, `${name} 360px step titles stay clear of the next step (${overlaps})`)
    const list = page.locator('#tabs-overflow .effect [role=tablist]')
    const scroll = await list.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      overflow: getComputedStyle(el).overflowX,
    }))
    check(
      scroll.scroll > scroll.client && scroll.overflow === 'auto',
      `${name} 360px wide tab list scrolls inside itself (${scroll.scroll} > ${scroll.client})`,
    )
    await list.getByRole('tab', { name: '全部' }).focus()
    await press('End')
    await settle()
    const visible = await page.evaluate(() => {
      const tab = document.activeElement
      const container = tab.closest('[role=tablist]')
      const list = container.getBoundingClientRect()
      const box = tab.getBoundingClientRect()
      return (
        tab.textContent.trim() === '星空' &&
        container.scrollLeft > 0 &&
        box.left >= list.left - 1 &&
        box.right <= list.right + 1
      )
    })
    check(visible, `${name} 360px End scrolls the last tab into view`)
    await page.screenshot({ path: `${out}/narrow-end.png`, fullPage: false, animations: 'disabled' })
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
  writeFileSync(`${out}/navigation-diff.json`, JSON.stringify({ mismatches, skipped, failures }, null, 2))
  console.log(
    `\n${failures.length ? `${failures.length} check(s) failed` : 'All navigation checks passed'}${skipped.length ? `; skipped ${skipped}` : ''}; artifacts in ${out}`,
  )
  process.exitCode = failures.length ? 1 : 0
} finally {
  await server.close()
}
