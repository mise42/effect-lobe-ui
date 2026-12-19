// Checks src/controls/demo.html: each step runs on the Lobe reference and on the native Effect side,
// in Chromium, Firefox and WebKit. Chromium also compares computed styles and captures both themes.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const out = 'test-results/screenshots/controls'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/controls/demo.html', server.resolvedUrls.local[0]).href

const looks = [
  'color',
  'background-color',
  'border-top-color',
  'border-top-style',
  'border-top-left-radius',
  'height',
  'padding-left',
  'font-size',
  'font-weight',
  'opacity',
  'cursor',
]

async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1300 },
    deviceScaleFactor: 2,
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const passed = []
  const ok = (name) => passed.push(name)
  const settle = () => page.waitForTimeout(350)

  async function load(search = '') {
    await page.goto(url + search)
    await page.locator('#search .effect input').waitFor()
    if (!search) await page.locator('#search .reference input').waitFor()
  }
  const focused = (locator) => locator.evaluate((el) => el === document.activeElement)
  const style = (locator) =>
    locator.evaluate((el, props) => {
      const s = getComputedStyle(el)
      return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)]))
    }, looks)

  async function side(cell) {
    const row = (id) => page.locator(`#${id} ${cell}`)
    const tag = `${engine.name()} ${cell}`

    // Loading: busy, still focusable, presses and form submits ignored until it settles.
    const save = row('loading').getByRole('button', { name: '保存' })
    assert.equal(await save.getAttribute('aria-busy'), 'true', `${tag}: 保存 is busy`)
    assert.equal(await save.getAttribute('aria-disabled'), 'true', `${tag}: 保存 is aria-disabled`)
    await row('loading').getByRole('button', { name: '切换加载' }).focus()
    await page.keyboard.press('Tab')
    assert.ok(await focused(save), `${tag}: Tab reaches the loading button`)
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await settle()
    assert.match(
      await row('loading').locator('output').textContent(),
      /已保存 0 次/,
      `${tag}: loading press ignored`,
    )
    const spinner = save.locator('.lobe-button__spinner')
    assert.equal(Math.round((await spinner.boundingBox()).width), 12, `${tag}: spinner shows`)
    const toggle = row('loading').getByRole('button', { name: '切换加载' })
    await toggle.dispatchEvent('click')
    await settle()
    assert.ok(await focused(save), `${tag}: completion preserves focus`)
    assert.equal(await save.getAttribute('aria-busy'), null, `${tag}: 保存 no longer busy`)
    assert.equal(Math.round((await spinner.boundingBox()).width), 0, `${tag}: spinner slot collapses`)
    await save.click()
    assert.match(
      await row('loading').locator('output').textContent(),
      /已保存 1 次/,
      `${tag}: press after loading`,
    )
    ok('loading')

    await save.focus()
    await toggle.dispatchEvent('click')
    await settle()
    assert.ok(await focused(save), `${tag}: entering loading preserves focus`)
    await toggle.focus()
    await toggle.dispatchEvent('click')
    await settle()
    assert.ok(await focused(toggle), `${tag}: completion does not steal focus`)

    // Icon: Lobe's small icon before the label; an empty label makes a 32px square.
    const iconOnly = row('icon').getByRole('button', { name: '修改' })
    const box = await iconOnly.boundingBox()
    assert.deepEqual([Math.round(box.width), Math.round(box.height)], [32, 32], `${tag}: icon-only square`)
    const glyph = await row('icon').getByRole('button', { name: '新建' }).locator('svg').boundingBox()
    assert.equal(Math.round(glyph.width), 14, `${tag}: icon is Lobe small (14px)`)
    ok('icon')

    // Text and block: fills the cell, toggles aria-expanded by mouse and keyboard.
    const collapse = row('collapse').getByRole('button', {
      name: /更多选项/,
    })
    const cellBox = await row('collapse').locator('.controls-collapse').boundingBox()
    assert.equal(
      Math.round((await collapse.boundingBox()).width),
      Math.round(cellBox.width),
      `${tag}: block width`,
    )
    assert.equal(await collapse.getAttribute('aria-expanded'), 'false')
    await collapse.click()
    assert.equal(await collapse.getAttribute('aria-expanded'), 'true', `${tag}: opens on click`)
    await row('collapse').locator('.controls-panel').waitFor()
    await collapse.focus()
    await page.keyboard.press('Space')
    await settle()
    assert.equal(await collapse.getAttribute('aria-expanded'), 'false', `${tag}: closes on Space`)
    ok('text block')

    const links = row('links')
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      links.getByRole('link', { name: '下载' }).click(),
    ])
    assert.equal(file.suggestedFilename(), 'example.txt')
    assert.equal(await file.failure(), null)
    const route = links.getByRole('link', { name: '预览' })
    assert.equal(await route.getAttribute('href'), '#preview')
    await route.press('Enter')
    await links.getByRole('link', { name: '等待' }).press('Enter')
    assert.equal(await links.locator('output').textContent(), '1')
    assert.equal(new URL(page.url()).hash, '')
    assert.equal(await links.locator('a', { hasText: '禁用' }).getAttribute('href'), null)
    ok('download, custom anchor')

    const rich = row('rich')
    const album = rich.getByRole('button', { name: /相册\s*12 张/ })
    await album.locator('strong').click()
    await album.press('Space')
    assert.equal(await rich.locator('output').textContent(), '2')
    assert.equal(await rich.getByRole('link', { name: '回收站' }).getAttribute('href'), '#trash')
    ok('rich label, link appearance and semantics')

    const compact = row('compact')
    const input = compact.getByLabel('关键词')
    await input.focus()
    for (const [event, suffix] of [
      ['compositionstart', '输入中'],
      ['compositionend', '2 字'],
    ]) {
      await input.evaluate(
        (el, type) => el.dispatchEvent(new CompositionEvent(type, { bubbles: true })),
        event,
      )
      await compact.getByText(suffix, { exact: true }).waitFor()
    }
    const clear = compact.locator('[data-lobe-input-clear]')
    await clear.click()
    await clear.waitFor({ state: 'detached' })
    assert.ok(await focused(input))
    assert.equal(await input.inputValue(), '')
    assert.equal(await compact.locator('output').textContent(), '已清空 1 次')
    await input.pressSequentially('abc')
    await compact.getByText('3 字').waitFor()
    await clear.waitFor()
    ok('composition, suffix, clear')

    const password = row('password').getByLabel('密码', { exact: true })
    assert.equal(await password.getAttribute('type'), 'password')
    await password.fill('Example-123')
    for (const [name, type] of [
      ['显示密码', 'text'],
      ['隐藏密码', 'password'],
    ]) {
      const toggle = row('password').getByRole('button', { name })
      assert.equal(await toggle.getAttribute('title'), name)
      await toggle.click()
      assert.equal(await password.getAttribute('type'), type)
      assert.equal(await password.inputValue(), 'Example-123')
    }
    ok('password visibility')

    // Search: large (40px) with a prefix icon, named by aria-label.
    const search = row('search').getByRole('textbox', { name: '搜索' })
    const frame = search.locator('xpath=..')
    if (cell === '.effect') {
      assert.equal(await search.getAttribute('autocomplete'), 'off')
      assert.equal(await search.getAttribute('data-field'), 'search')
      assert.equal(await frame.getAttribute('data-field'), null)
      assert.equal(await frame.getAttribute('aria-label'), null)
    }
    assert.equal(Math.round((await frame.boundingBox()).height), 40, `${tag}: large input`)
    assert.equal(await frame.locator('svg').count(), 1, `${tag}: prefix icon`)
    await search.fill('example')
    assert.equal(await search.inputValue(), 'example')
    ok('search')

    // Number with bounds: above max blocks the submit button and Enter; within it submits.
    const qty = row('submit').getByLabel(/数值/)
    if (cell === '.effect') {
      assert.equal(await qty.getAttribute('id'), 'native-qty')
      assert.equal(await qty.getAttribute('aria-label'), null)
      await row('submit').locator('label').click()
      assert.ok(await focused(qty), `${tag}: label focuses the input`)
      assert.equal(await qty.evaluate((el) => el.required), true)
    }
    assert.equal(await qty.getAttribute('type'), 'number')
    assert.deepEqual([await qty.getAttribute('min'), await qty.getAttribute('max')], ['0', '100'])
    await qty.fill('200')
    assert.equal(await qty.evaluate((el) => el.validity.rangeOverflow), true, `${tag}: 200 overflows`)
    await row('submit').getByRole('button', { name: '提交' }).click()
    await qty.press('Enter')
    await settle()
    assert.match(
      await row('submit').locator('output').textContent(),
      /已提交 0 次/,
      `${tag}: invalid blocked`,
    )
    await qty.fill('90')
    if (cell === '.effect') {
      assert.equal(await qty.evaluate((el) => new FormData(el.form).get('quantity')), '90')
    }
    await qty.press('Enter')
    await row('submit').getByRole('button', { name: '提交' }).click()
    await settle()
    assert.match(
      await row('submit').locator('output').textContent(),
      /已提交 2 次/,
      `${tag}: Enter and click submit`,
    )
    ok('number + submit')

    // Segmented: one pressed option, arrows move focus, Space picks, pressing the picked one keeps it.
    const preview = row('segmented').getByRole('button', { name: '预览' })
    const edit = row('segmented').getByRole('button', {
      name: /编辑/,
    })
    assert.equal(await preview.getAttribute('aria-pressed'), 'true')
    assert.equal(await edit.getAttribute('aria-pressed'), 'false')
    assert.ok(await row('segmented').getByRole('button', { name: '禁用' }).isDisabled())
    await preview.focus()
    await page.keyboard.press('ArrowRight')
    assert.ok(await focused(edit), `${tag}: ArrowRight moves focus`)
    await page.keyboard.press('Space')
    await settle()
    assert.equal(await edit.getAttribute('aria-pressed'), 'true', `${tag}: Space picks`)
    await edit.click()
    await settle()
    assert.equal(await edit.getAttribute('aria-pressed'), 'true', `${tag}: picked stays picked`)
    const to = row('segmented').getByRole('textbox', { name: '标题' })
    assert.equal(await to.getAttribute('maxlength'), '500', `${tag}: maxLength`)
    await to.fill('x'.repeat(520))
    assert.equal((await to.inputValue()).length, 500, `${tag}: maxLength stops typing`)
    await preview.click()
    await settle()
    assert.equal(await to.count(), 0, `${tag}: back to 预览 hides the field`)
    ok('segmented')
    return passed.splice(0)
  }

  await load()
  const reference = await side('.reference')
  const native = await side('.effect')
  assert.deepEqual(native, reference)

  if (engine === chromium) {
    // Same look as Lobe in both themes: every button and the segmented items, at rest.
    for (const theme of ['light', 'dark']) {
      await load()
      if (theme === 'dark') await page.locator('#theme').click()
      await page.mouse.move(0, 0)
      await settle()
      assert.equal(
        await page.locator('#search .reference .lobe-input').getAttribute('data-variant'),
        theme === 'dark' ? 'filled' : 'outlined',
      )
      assert.equal(await page.locator('#submit .effect .lobe-input').getAttribute('data-variant'), 'outlined')
      for (const id of [
        'loading',
        'icon',
        'danger',
        'collapse',
        'links',
        'rich',
        'compact',
        'password',
        'search',
        'submit',
        'segmented',
      ]) {
        const pick = (cell) =>
          page.locator(`#${id} ${cell}`).locator('button, a, .lobe-input, [data-segmented-item]')
        const count = await pick('.reference').count()
        assert.equal(await pick('.effect').count(), count, `${id}: same number of controls`)
        for (let i = 0; i < count; i++) {
          const [a, b] = [await style(pick('.reference').nth(i)), await style(pick('.effect').nth(i))]
          if (
            id === 'segmented' &&
            (await pick('.reference').nth(i).getAttribute('aria-pressed')) === 'true'
          ) {
            // The reference paints its active surface on a separate sliding indicator.
            a['background-color'] = (
              await style(page.locator('#segmented .reference .lobe-segmented__indicator'))
            )['background-color']
          }
          const diff = looks.filter((p) => a[p] !== b[p]).map((p) => `${p}: ${a[p]} ≠ ${b[p]}`)
          assert.deepEqual(diff, [], `${theme} ${id} #${i + 1} differs from Lobe`)
        }
      }
      await page.screenshot({ path: `${out}/${theme}.png`, fullPage: true })
    }
    // States the page starts without: loading off, panel open, out of range, second segment.
    await load('?native')
    await page.locator('#loading').getByRole('button', { name: '切换加载' }).click()
    await page
      .locator('#collapse')
      .getByRole('button', { name: /更多选项/ })
      .click()
    await page.locator('#submit').getByLabel(/数值/).fill('200')
    await page.locator('#segmented').getByRole('button', { name: /编辑/ }).click()
    await page.locator('#segmented').getByRole('button', { name: /编辑/ }).focus()
    await settle()
    await page.screenshot({ path: `${out}/native-states.png`, fullPage: true })
  }
  assert.deepEqual(errors, [], `${engine.name()}: page errors`)
  console.log(`PASS ${engine.name()}: ${native.join(', ')}`)
  await browser.close()
}

try {
  for (const engine of [chromium, firefox, webkit]) await check(engine)
} finally {
  await server.close()
}
