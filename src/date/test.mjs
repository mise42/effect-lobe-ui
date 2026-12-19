import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'

const { outputFiles } = await build({
  entryPoints: ['src/date/demo/picker.ts'],
  bundle: true,
  outdir: 'dist',
  write: false,
})
const executablePath =
  process.env.CHROME_PATH
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  try {
    const page = await browser.newPage({ timezoneId: 'America/Los_Angeles' })
    page.setDefaultTimeout(3000)
    await page.setContent('<!doctype html><html data-theme="light"><main></main></html>')
    await page.addStyleTag({ content: outputFiles.find((f) => f.path.endsWith('.css')).text })
    await page.addScriptTag({ content: outputFiles.find((f) => f.path.endsWith('.js')).text })
    const input = page.getByRole('textbox', { name: '日期' })
    const trigger = page.getByRole('button', { name: '选择日期' })
    const grid = page.getByRole('grid')
    const count = page.locator('output')
    const press = (key) => page.keyboard.press(key)
    const day = (n) =>
      grid.locator('button:not([data-outside-month])').filter({ hasText: new RegExp(`^${n}$`) })
    const iso = page.getByRole('textbox', { name: 'Date', exact: true })
    assert.equal(await iso.inputValue(), '2028-02-27')
    const disabled = page.getByRole('textbox', { name: 'Disabled' })
    assert.equal(await disabled.inputValue(), '27/02/2028')
    assert(await disabled.isDisabled())
    assert(await page.getByRole('button', { name: 'Choose Disabled' }).isDisabled())

    await trigger.press('Enter')
    await grid.locator('[data-selected]:focus').waitFor()
    assert.match(await page.getByRole('heading').textContent(), /2028年2月/)
    assert.equal(await grid.locator('th').first().textContent(), '周一')
    assert(await page.getByRole('button', { name: '上个月' }).isDisabled())
    assert(await day(26).isDisabled())
    await press('ArrowRight')
    await grid.locator('[data-unavailable]:focus').waitFor()
    assert.equal(await day(28).getAttribute('aria-disabled'), 'true')
    await press('Enter')
    await day(28).click({ force: true })
    await grid.waitFor()
    assert.equal(await count.textContent(), '0')
    await day(29).click()
    await trigger.and(page.locator(':focus')).waitFor()
    assert.equal(await iso.inputValue(), '2028-02-29')
    assert.equal(await count.textContent(), '1')

    await input.click()
    await page.getByRole('button', { name: '下个月' }).click()
    await page.getByRole('heading', { name: /3月/ }).waitFor()
    assert(await page.getByRole('button', { name: '下个月' }).isDisabled())
    assert(await day(3).isDisabled())
    await day(2).click()
    await grid.waitFor({ state: 'hidden' })
    assert.equal(await iso.inputValue(), '2028-03-02')

    const original = await input.inputValue()
    for (const text of ['2028/02/28', '2028-02-26', '2028-03-03']) {
      await input.fill(text)
      await input.press('Enter')
      await input.blur()
      assert.equal(await input.inputValue(), original)
      assert.equal(await count.textContent(), '2')
    }
    await input.fill('2028/02/27')
    await input.press('Enter')
    await count.filter({ hasText: '3' }).waitFor()
    assert.equal(await iso.inputValue(), '2028-02-27')
    await input.fill('')
    await input.blur()
    await count.filter({ hasText: '4' }).waitFor()
    assert.equal(await iso.inputValue(), '')
    console.log('PASS DatePicker', engine.name())
  } finally {
    await browser.close()
  }
}
