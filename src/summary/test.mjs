// Descriptions, Statistic and Divider on src/summary/demo.html, checked against Lobe 6.31:
// value formatting, empty values, layout and colours in both themes, and responsive columns.
// Run npm run build first to preview the latest dist.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { formatStatisticValue as lobeFormat } from '@lobehub/ui/es/Statistic/formatValue'
import { formatStatisticValue } from './index.ts'

// Formatting: the same output as Lobe on inputs where a plausible rewrite would differ.
const cases = [
  [0],
  [-0.5],
  [999],
  [1000],
  [-1234567.891],
  [1280000, 2],
  [7.125, 2],
  [0.1 + 0.2],
  [1e21],
  [1.5e-7],
  [Infinity],
  [NaN],
  ['1234.50'],
  ['-0042'],
  ['12,800'],
  ['进行中'],
  [' 12'],
  ['1e3'],
  [42, 0],
  [undefined],
  [null],
]
for (const [value, precision] of cases)
  assert.equal(
    formatStatisticValue(value, precision),
    lobeFormat(value, precision),
    `${value} / ${precision}`,
  )

for (const engine of [chromium, firefox, webkit]) {
  const out = `test-results/screenshots/summary/${engine.name()}`
  mkdirSync(out, { recursive: true })
  const executablePath =
    process.env.CHROME_PATH
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  const url = server.resolvedUrls.local[0] + 'src/summary/demo.html'
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const cell = (id, side) => page.locator(`#${id} .${side}`)
  const settle = () =>
    page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const capture = (name) =>
    page.screenshot({ path: `${out}/${name}.png`, fullPage: true, animations: 'disabled' })
  const texts = (locator) => locator.evaluateAll((els) => els.map((el) => el.textContent))

  async function load(query = '') {
    await page.goto(url + query, { waitUntil: 'networkidle' })
    await cell('Divider', 'effect').locator('[role="separator"]').first().waitFor()
    if (!query) await cell('Divider', 'reference').locator('[role="separator"]').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
  }

  // Each label and value sits at the same place in its cell on both sides.
  async function sameLayout(id) {
    const boxes = (side) =>
      cell(id, side)
        .locator('dt, dd')
        .evaluateAll((els) => {
          const list = els[0].closest('dl').getBoundingClientRect()
          return els.map((el) => {
            const box = el.getBoundingClientRect()
            return [
              el.tagName,
              Math.round(box.left - list.left),
              Math.round(box.top - list.top),
              Math.round(box.width),
            ]
          })
        })
    const [reference, effect] = [await boxes('reference'), await boxes('effect')]
    assert.equal(effect.length, reference.length, `${id}: cell count`)
    for (const [i, [tag, x, y, w]] of reference.entries()) {
      const [, ex, ey, ew] = effect[i]
      assert(
        Math.abs(ex - x) <= 1 && Math.abs(ey - y) <= 1 && Math.abs(ew - w) <= 1,
        `${id} ${tag} #${i}: effect ${[ex, ey, ew]} vs reference ${[x, y, w]}`,
      )
    }
  }

  // Computed colours and type of matching parts, which carry the light and dark look.
  const parts = {
    Descriptions: [
      ['.lobe-summary-descriptions__title', '.lobe-descriptions__title'],
      ['.lobe-summary-descriptions__label', '.lobe-descriptions__label'],
      ['.lobe-summary-descriptions__content', '.lobe-descriptions__content'],
      ['.lobe-summary-descriptions__hint', '.lobe-descriptions__hint'],
    ],
    DescriptionsBordered: [
      ['.lobe-summary-descriptions__list', '.lobe-descriptions__list'],
      ['.lobe-summary-descriptions__label', '.lobe-descriptions__label'],
      ['.lobe-summary-descriptions__content', '.lobe-descriptions__content'],
    ],
    Statistic: [
      ['.lobe-summary-statistic__title', '.lobe-statistic__title'],
      ['.lobe-summary-statistic__value', '.lobe-statistic__value'],
      ['.lobe-summary-statistic__prefix', '.lobe-statistic__prefix'],
      ['.lobe-summary-statistic__suffix', '.lobe-statistic__suffix'],
      ['.lobe-summary-statistic__skeleton', '.lobe-statistic__skeleton'],
    ],
    Divider: [
      ['[role="separator"]:not([data-text])', '.lobe-divider:not(:has(span))'],
      ['.lobe-summary-divider__text', '.lobe-divider__text'],
    ],
  }
  const looks = [
    'color',
    'backgroundColor',
    'borderTopColor',
    'borderTopWidth',
    'borderInlineEndColor',
    'borderInlineEndWidth',
    'borderRadius',
    'fontSize',
    'fontWeight',
    'lineHeight',
    'fontVariantNumeric',
    'gap',
    'paddingTop',
    'paddingLeft',
  ]
  async function sameLook(theme) {
    for (const [id, pairs] of Object.entries(parts))
      for (const [native, lobe] of pairs) {
        const read = (locator) =>
          locator.first().evaluate((el, keys) => {
            const style = getComputedStyle(el)
            const look = Object.fromEntries(keys.map((key) => [key, style[key]]))
            // A border with no width has no visible colour.
            if (look.borderTopWidth === '0px') delete look.borderTopColor
            if (look.borderInlineEndWidth === '0px') delete look.borderInlineEndColor
            return look
          }, looks)
        const [reference, effect] = [
          await read(cell(id, 'reference').locator(lobe)),
          await read(cell(id, 'effect').locator(native)),
        ]
        assert.deepEqual(effect, reference, `${theme} ${id} ${native}`)
      }
  }

  async function compare(theme) {
    await page.mouse.move(0, 0)
    await capture(theme)
    const results = {}
    for (const id of ['Descriptions', 'DescriptionsBordered', 'Statistic', 'Divider']) {
      const images = []
      for (const side of ['reference', 'effect']) {
        const { x, y, width, height } = await cell(id, side).boundingBox()
        const clip = { x: x + 25, y: Math.floor(y) + 18, width: width - 49, height: Math.ceil(height) - 36 }
        images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
      }
      const [a, b] = images
      const diff = new PNG({ width: a.width, height: a.height })
      const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.05,
        includeAA: true,
      })
      results[id] = +((100 * changed) / (a.width * a.height)).toFixed(3)
      writeFileSync(`${out}/${theme}-${id}.png`, PNG.sync.write(diff))
    }
    // A triage signal, not a gate: empty values and Lobe's boxed dashed text divider differ on purpose.
    console.log(theme, 'changed pixels %', results)
    return results
  }

  try {
    await load()
    // Descriptions: colon after each label, grouped numbers, hint, and a mark for empty values.
    const effect = cell('Descriptions', 'effect')
    assert.deepEqual(await texts(effect.locator('dt')), [
      '编号:',
      '名称:',
      '总容量:',
      '张数:',
      '位置:',
      '备注:',
      '相册说明:',
    ])
    const values = await texts(effect.locator('dd'))
    assert.equal(values[2], '1,280,000KB · 原图')
    assert.deepEqual([values[4], values[5]], ['—', '—'])
    assert.equal(await effect.locator('[data-empty]').count(), 2)
    assert.deepEqual(await texts(cell('DescriptionsBordered', 'effect').locator('[data-empty]')), [
      '暂无',
      '暂无',
    ])
    assert.deepEqual(await texts(cell('Descriptions', 'reference').locator('dd').nth(4)), [''])
    // A two-column value spans its own track, the next label and that label's value.
    assert.equal(
      await effect
        .locator('dd')
        .nth(6)
        .evaluate((el) => getComputedStyle(el).gridColumn),
      '2 / span 3',
    )
    await sameLayout('Descriptions')
    await sameLayout('DescriptionsBordered')

    // Statistic: Lobe's numbers; an empty value shows the mark and drops its suffix; loading is busy.
    const stats = cell('Statistic', 'effect')
    assert.deepEqual(await texts(stats.locator('.lobe-summary-statistic__number')), [
      '1,280,000.00',
      '3',
      '-1,234.5',
      '—',
      '7.12',
    ])
    assert.deepEqual(await texts(cell('Statistic', 'reference').locator('.lobe-statistic__value')), [
      '≈1,280,000.00',
      '3/ 11',
      '-1,234.5',
      '天',
      '7.12',
    ])
    assert.equal(await stats.locator('.lobe-summary-statistic__suffix').count(), 1)
    const loading = stats.locator('[aria-busy="true"]')
    assert.equal(await loading.count(), 1)
    assert.equal(await loading.locator('.lobe-summary-statistic__value').count(), 0)
    assert.equal(
      await loading.locator('.lobe-summary-statistic__skeleton').getAttribute('aria-hidden'),
      'true',
    )

    // Divider: separators with their orientation; text dividers draw two 1px lines, dashed when asked.
    const dividers = cell('Divider', 'effect').locator('[role="separator"]')
    assert.deepEqual(
      await dividers.evaluateAll((els) => els.map((el) => el.getAttribute('aria-orientation'))),
      ['horizontal', 'horizontal', 'horizontal', 'horizontal', 'vertical', 'vertical'],
    )
    const lines = (locator, pseudo = null) =>
      locator.evaluateAll(
        (els, pseudo) =>
          els.map((el) => {
            const style = getComputedStyle(el, pseudo)
            return `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderInlineStartWidth} ${style.borderInlineStartStyle}`
          }),
        pseudo,
      )
    assert.deepEqual(await lines(dividers), [
      '1px solid 0px solid',
      '1px dashed 0px dashed',
      '0px solid 0px solid',
      '0px dashed 0px dashed',
      '0px solid 1px solid',
      '0px dashed 1px dashed',
    ])
    const texted = dividers.filter({ hasText: /导出设置|分享/ })
    for (const pseudo of ['::before', '::after'])
      assert.deepEqual(await lines(texted, pseudo), ['1px solid 0px none', '1px dashed 0px none'])
    for (const height of await texted.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().height),
    ))
      assert(height >= 18, `text divider is ${height}px high`)
    // Lobe 6.31 bug, kept out: its dashed text divider also gets a 3px dashed border on the root.
    assert.equal(
      await cell('Divider', 'reference')
        .locator('[role="separator"]')
        .nth(3)
        .evaluate((el) => getComputedStyle(el).borderTopWidth),
      '3px',
    )

    await sameLook('light')
    await compare('light')
    await page.locator('#theme').click()
    await settle()
    await sameLook('dark')
    await compare('dark')
    await page.locator('#theme').click()

    // Responsive: the component's own width picks the column count and each item's place.
    const frame = page.locator('#Responsive .lobe-summary-descriptions')
    const layout = () =>
      frame.evaluate((root) => {
        const list = root.querySelector('dl')
        const top = list.getBoundingClientRect().top
        return {
          tracks: getComputedStyle(list).gridTemplateColumns.split(' ').length,
          overflow: list.scrollWidth > list.clientWidth,
          rows: [...list.querySelectorAll('dt')].map((dt) =>
            Math.round(dt.getBoundingClientRect().top - top),
          ),
        }
      })
    const rowsOf = (tops) => tops.map((top) => [...new Set(tops)].indexOf(top))
    const expected = {
      // 编号, 名称, 总容量, 张数, 位置, 备注 (span 2), 相册说明 (span 2), 创建日期
      360: { tracks: 2, rows: [0, 1, 2, 3, 4, 5, 6, 7] },
      640: { tracks: 4, rows: [0, 0, 1, 1, 2, 3, 4, 5] },
      900: { tracks: 6, rows: [0, 0, 0, 1, 1, 2, 3, 3] },
    }
    for (const [width, want] of Object.entries(expected)) {
      await page.getByRole('button', { name: `${width}px` }).click()
      assert.equal(
        await page.getByRole('button', { name: `${width}px` }).getAttribute('aria-pressed'),
        'true',
      )
      await settle()
      const got = await layout()
      assert.equal(got.tracks, want.tracks, `${width}px tracks`)
      assert.equal(got.overflow, false, `${width}px overflows`)
      assert.deepEqual(rowsOf(got.rows), want.rows, `${width}px rows`)
      await page.locator('#Responsive').screenshot({ path: `${out}/responsive-${width}.png` })
    }

    // Effect only: no React module requested.
    const requests = []
    page.on('request', (request) => requests.push(request.url()))
    await load('?native')
    assert.equal(await page.locator('.reference > *').count(), 0)
    assert.deepEqual(
      requests.filter((r) => /reference|react|@lobehub/.test(r)),
      [],
      'React loaded on ?native',
    )
    await page.locator('#theme').click()
    await capture('native-dark')

    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'summary: formatting, empty values, layout, light and dark look, responsive columns ok',
    )
  } finally {
    await browser.close()
    await server.close()
  }
}
