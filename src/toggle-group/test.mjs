import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/toggle-group/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH
const engines = { chromium, firefox, webkit }
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await engines[name].launch(name === 'chromium' ? { executablePath } : {})
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(4000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native', { waitUntil: 'networkidle' })
      assert(!requests.some((path) => /react|reference/i.test(path)))
      const button = (name) => page.getByRole('button', { name, exact: true })
      const press = (key) => page.keyboard.press(key)
      const focus = (name) => button(name).and(page.locator(':focus')).waitFor()
      const output = (id, text) => page.locator(`#${id} .effect`).getByText(text, { exact: true }).waitFor()
      await button('Left').waitFor()
      assert.equal(await page.locator('.effect button[tabindex="0"]').count(), 2)
      for (const label of ['Center', 'Grid', 'List']) {
        assert(await button(label).isDisabled())
        await button(label).evaluate((el) => el.click())
      }
      await page.locator('#theme').focus()
      await press('Tab')
      await focus('Left')
      await press('ArrowRight')
      await focus('Right')
      await output('Single', 'left · 0 changes')
      await press('Space')
      await output('Single', 'right · 1 changes')
      await focus('Right')
      await press('Enter')
      await press('End')
      await focus('Justify')
      await press('ArrowRight')
      await focus('Left')
      await output('Single', 'right · 1 changes')
      assert.equal(await button('Right').getAttribute('aria-pressed'), 'true')
      assert.equal(await button('Left').getAttribute('aria-pressed'), 'false')
      await press('Tab')
      await focus('Bold')
      await press('Enter')
      await output('Multiple', 'italic, bold · 1 changes')
      await focus('Bold')
      await button('Italic').click()
      await output('Multiple', 'bold · 2 changes')
      await button('Bold').click()
      await output('Multiple', 'none · 3 changes')
      assert.equal(await page.locator('#Multiple [aria-pressed=true]').count(), 0)
      await output('Disabled', 'grid · 0 changes')
      if (name === 'chromium') {
        const out = 'test-results/screenshots/toggle-group'
        mkdirSync(out, { recursive: true })
        await page.goto(url)
        await page.locator('#Disabled .reference output').waitFor()
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') await page.locator('#theme').click()
          await page.locator('#matrix').screenshot({ path: `${out}/${theme}.png` })
        }
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: ToggleGroup OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
