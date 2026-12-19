import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/auto-complete/demo.html', server.resolvedUrls.local[0]).href
const engines = { chromium, firefox, webkit }
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await engines[name].launch()
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.setDefaultTimeout(5000)
      const requests = [],
        errors = []
      page.on('request', (request) => requests.push(request.url()))
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(url + '?native', { waitUntil: 'networkidle' })
      assert(!requests.some((path) => /react|reference/i.test(path)))
      const cell = page.locator('#Controlled .effect')
      const input = cell.getByRole('combobox')
      const results = page.getByRole('option')
      const output = (n, text) => cell.getByText(`更改 ${n} · 搜索 ${n}：${text}`, { exact: true }).waitFor()
      await input.click()
      await results.first().waitFor()
      assert.equal(await results.count(), 4)
      await input.evaluate((el) => {
        el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
        el.value = 'jing'
        el.dispatchEvent(
          new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'insertCompositionText' }),
        )
        for (const key of ['ArrowDown', 'Enter', 'Escape']) {
          for (const type of ['keydown', 'keyup']) {
            const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true, isComposing: true })
            if (!el.dispatchEvent(event)) throw new Error(`IME key consumed: ${key}`)
          }
        }
      })
      await output(0, '')
      assert.equal(await input.inputValue(), 'jing')
      assert.equal(await input.getAttribute('aria-expanded'), 'true')
      await input.evaluate((el) => {
        el.value = '京'
        el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '京' }))
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '京' }))
      })
      await output(1, '京')
      assert.deepEqual(await results.allTextContents(), ['北京', '南京', '东京 · Tokyo'])
      await input.press('ArrowDown')
      await input.press('ArrowDown')
      await page.locator('[role=option][data-highlighted][aria-disabled=true]').waitFor()
      await input.press('Enter')
      assert.equal(await input.inputValue(), '京')
      await input.press('ArrowDown')
      await page.locator('[role=option][data-highlighted]').filter({ hasText: 'Tokyo' }).waitFor()
      await input.press('Enter')
      await output(2, '东京')
      assert.equal(await input.inputValue(), '东京')
      assert.equal(await input.getAttribute('aria-expanded'), 'false')
      await cell.getByRole('button', { name: 'Clear' }).click()
      await output(3, '')
      await input.and(page.locator(':focus')).waitFor()
      await input.fill('Tokyo')
      await page.getByText('无匹配城市').waitFor()
      await input.press('Escape')
      assert.equal(await input.inputValue(), 'Tokyo')
      await cell.getByText('设为上海').click()
      assert.equal(await input.inputValue(), '上海')
      await output(4, 'Tokyo')
      const states = page.locator('#States .effect input')
      assert(await states.last().isDisabled())
      assert(!(await states.nth(1).isEditable()))
      const free = states.first()
      assert.equal(await free.inputValue(), '北')
      await free.fill('上')
      await results.filter({ hasText: '上海' }).click()
      assert.equal(await free.inputValue(), '上海')
      await free.and(page.locator(':focus')).waitFor()
      if (name === 'chromium') {
        const out = 'test-results/screenshots/auto-complete'
        mkdirSync(out, { recursive: true })
        await page.goto(url, { waitUntil: 'networkidle' })
        const reference = page.locator('#Controlled .reference').getByRole('combobox')
        await reference.waitFor()
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') await page.locator('#theme').click()
          await page.screenshot({ path: `${out}/${theme}.png`, animations: 'disabled' })
          for (const [side, field] of [
            ['reference', reference],
            ['native', input],
          ]) {
            await field.click()
            await results.first().waitFor()
            await field.press('ArrowDown')
            await page.locator('[role=option][data-highlighted]').filter({ hasText: '北京' }).waitFor()
            await page.waitForFunction(() => {
              const popup = document.querySelector('.lobe-auto-complete__popup[data-open]')
              return popup && getComputedStyle(popup).opacity === '1'
            })
            await page.screenshot({ path: `${out}/${theme}-${side}.png` })
            await field.press('Escape')
            await page.locator('.lobe-auto-complete__popup:visible').waitFor({ state: 'hidden' })
          }
        }
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: AutoComplete IME, keyboard, controlled events and free text passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
