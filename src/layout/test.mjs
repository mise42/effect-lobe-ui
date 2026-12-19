// Compares src/layout/demo.html: Lobe UI Flexbox, Text, Block and PageHeader (React) against src/layout/index.ts (Effect).
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/layout'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({
  logLevel: 'warn',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/layout/demo.html', server.resolvedUrls.local[0]).href
const page = await browser.newPage({
  viewport: { width: 1280, height: 1200 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const failures = []
const check = (ok, message) => {
  if (!ok) failures.push(message)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`)
}

const properties = [
  'display',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'row-gap',
  'column-gap',
  'justify-content',
  'align-items',
  'min-width',
  'margin-top',
  'margin-bottom',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'text-align',
  'text-decoration-line',
  'white-space',
  'word-break',
  'overflow-x',
  'text-overflow',
  '-webkit-line-clamp',
  'border-top-width',
  'border-top-style',
  'border-top-color',
  'border-left-width',
  'border-top-left-radius',
  'background-color',
  'box-shadow',
  'cursor',
]

async function loaded() {
  await page.locator('#matrix > section').first().waitFor()
  const rows = await page.locator('#matrix > section').evaluateAll((els) => els.map((el) => el.id))
  for (const id of rows) {
    await page.locator(`#${id} .effect > *`).first().waitFor()
    if (!(await page.evaluate(() => document.body.classList.contains('native'))))
      await page.locator(`#${id} .reference > *`).first().waitFor()
  }
  await page.evaluate(() => document.fonts.ready)
  return rows
}

// Every element in a cell, in document order, with the computed styles that matter and its box size.
const snapshot = (cell) =>
  cell.evaluate((root, properties) => {
    const counts = {}
    return [...root.querySelectorAll('*')].map((el) => {
      const tag = el.tagName.toLowerCase()
      counts[tag] = (counts[tag] ?? 0) + 1
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      const values = Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]))
      values.width = rect.width.toFixed(2)
      values.height = rect.height.toFixed(2)
      return {
        tag,
        probe: el.getAttribute('data-probe'),
        label: el.getAttribute('data-probe') ?? `${tag}#${counts[tag]}`,
        values,
      }
    })
  }, properties)

let compared = 0
async function computed(rows, theme) {
  const mismatches = []
  for (const id of rows) {
    const [a, b] = [
      await snapshot(page.locator(`#${id} .reference`)),
      await snapshot(page.locator(`#${id} .effect`)),
    ]
    let pairs
    if (a.map((e) => e.tag).join() === b.map((e) => e.tag).join()) pairs = a.map((e, i) => [e, b[i]])
    else {
      mismatches.push({
        theme,
        row: id,
        element: '(structure)',
        property: 'tags',
        react: a.map((e) => e.tag).join(' '),
        effect: b.map((e) => e.tag).join(' '),
      })
      pairs = a.filter((e) => e.probe).map((e) => [e, b.find((x) => x.probe === e.probe)])
    }
    compared += pairs.length
    for (const [x, y] of pairs) {
      if (!y) {
        mismatches.push({
          theme,
          row: id,
          element: x.label,
          property: '(missing)',
          react: 'present',
          effect: 'missing',
        })
        continue
      }
      for (const property of Object.keys(x.values))
        if (x.values[property] !== y.values[property])
          mismatches.push({
            theme,
            row: id,
            element: x.label,
            property,
            react: x.values[property],
            effect: y.values[property],
          })
    }
  }
  return mismatches
}

async function pixels(rows, theme) {
  await page.mouse.move(0, 0)
  await page.screenshot({ path: `${out}/${theme}.png`, fullPage: true, animations: 'disabled' })
  const results = {}
  for (const id of rows) {
    const images = []
    const boxes = []
    // Centred, so the sticky column titles never cover the row.
    await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: 'center' }))
    for (const side of ['reference', 'effect'])
      boxes.push(await page.locator(`#${id} .${side}`).boundingBox())
    const width = Math.floor(Math.min(...boxes.map((b) => b.width))) - 49
    const height = Math.ceil(boxes[0].height) - 36
    for (const { x, y } of boxes) {
      const clip = { x: x + 25, y: Math.floor(y) + 18, width, height }
      images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
    }
    const [a, b] = images
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.05,
      includeAA: true,
    })
    const total = a.width * a.height
    results[id] = { changed, pixels: total, percent: +((100 * changed) / total).toFixed(3) }
    writeFileSync(`${out}/${theme}-${id}.png`, PNG.sync.write(diff))
  }
  return results
}

const table = (mismatches) =>
  mismatches.length === 0
    ? '(no computed-style mismatches)'
    : ['| theme | row | element | property | React | Effect |', '|---|---|---|---|---|---|']
        .concat(
          mismatches.map(
            (m) => `| ${m.theme} | ${m.row} | ${m.element} | ${m.property} | ${m.react} | ${m.effect} |`,
          ),
        )
        .join('\n')

try {
  await page.goto(url, { waitUntil: 'networkidle' })
  const rows = await loaded()
  const report = { pixels: {}, mismatches: [] }
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.click('#theme')
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
    }
    report.pixels[theme] = await pixels(rows, theme)
    report.mismatches.push(...(await computed(rows, theme)))
  }
  console.log('\nPixel diff, percent of compared pixels over threshold 0.05:')
  console.table(
    Object.fromEntries(
      rows.map((id) => [
        id,
        { light: report.pixels.light[id].percent, dark: report.pixels.dark[id].percent },
      ]),
    ),
  )
  console.log('\nComputed-style mismatches:\n' + table(report.mismatches) + '\n')
  console.log(`Compared ${compared} element pairs × ${properties.length + 2} properties`)

  for (const side of ['effect', 'reference']) {
    const block = page.locator(`#block-clickable .${side} [data-probe=clickable]`)
    await block.click()
    await block.click()
    const text = await page.locator(`#block-clickable .${side} [data-probe=count]`).innerText()
    check(text === 'Clicked 2 times', `${side} clickable Block counts clicks ("${text}")`)
  }

  const title = (probe) => page.locator(`#ellipsis .effect [data-probe=${probe}]`)
  const overflowTitle = await page
    .waitForFunction(
      () => document.querySelector('#ellipsis .effect [data-probe=overflow]')?.getAttribute('title'),
      null,
      { timeout: 2000 },
    )
    .then((handle) => handle.jsonValue())
    .catch(() => null)
  check(
    !!overflowTitle && overflowTitle === (await title('overflow').innerText()),
    `tooltipWhenOverflow sets title on overflowing text (${JSON.stringify(overflowTitle)})`,
  )
  check(
    (await title('fits').getAttribute('title')) === null,
    'tooltipWhenOverflow leaves non-overflowing text without title',
  )
  check((await title('plain').getAttribute('title')) === null, 'plain ellipsis sets no title')

  await page.setViewportSize({ width: 420, height: 1200 })
  await page.screenshot({ path: `${out}/narrow.png`, fullPage: true, animations: 'disabled' })
  for (const id of ['header-full', 'header-title', 'header-mark'])
    for (const side of ['reference', 'effect']) {
      const direction = await page
        .locator(`#${id} .${side} > div`)
        .first()
        .evaluate((el) => getComputedStyle(el).flexDirection)
      check(direction === 'column', `${id} ${side} stacks at 420px (flex-direction ${direction})`)
    }
  const narrow = (await computed(['header-full', 'header-title', 'header-mark'], 'narrow')).filter(
    (m) => m.property !== 'width',
  )
  console.log('\nPageHeader computed-style mismatches at 420px (width excluded):\n' + table(narrow) + '\n')
  report.mismatches.push(...narrow)
  check(!report.mismatches.some((m) => m.property === '(missing)'), 'all reference probes present')
  await page.setViewportSize({ width: 1280, height: 1200 })

  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  await loaded()
  await page.screenshot({ path: `${out}/native.png`, fullPage: true, animations: 'disabled' })
  check((await page.locator('.reference > *').count()) === 0, '?native renders no reference cells')
  const leaked = scripts.filter((path) => path.includes('reference'))
  check(
    leaked.length === 0,
    `?native loads no reference script (${scripts.length} scripts${leaked.length ? ': ' + leaked.join(', ') : ''})`,
  )
  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)

  writeFileSync(`${out}/layout-diff.json`, JSON.stringify({ ...report, failures }, null, 2))
  console.log(
    `\n${failures.length ? `${failures.length} check(s) failed` : 'All layout checks passed'}; artifacts in ${out}`,
  )
  process.exitCode = failures.length ? 1 : 0
} finally {
  await browser.close()
  await server.close()
}
