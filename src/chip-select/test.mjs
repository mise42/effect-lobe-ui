import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/chip-select/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH
const engines = { chromium, firefox, webkit }
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await engines[name].launch(name === 'chromium' ? { executablePath } : {})
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native', { waitUntil: 'networkidle' })
      assert(!requests.some((path) => /react|reference/i.test(path)))
      const button = (name) => page.getByRole('button', { name, exact: true })
      const focus = (name) => button(name).and(page.locator(':focus')).waitFor()
      const output = (id, text) => page.locator(`#${id} .effect`).getByText(text, { exact: true }).waitFor()
      const count = (id) => page.locator(`#${id} .effect .lobe-chip-select__count`)
      const pressed = async (name, on) => {
        assert.equal(await button(name).getAttribute('aria-pressed'), String(on))
        assert.equal(await button(name).getAttribute('data-checked'), on ? '' : null)
        assert.equal(await button(name).locator('svg[aria-hidden=true]').count(), Number(on))
      }
      await page.getByRole('group', { name: 'Days' }).waitFor()
      await pressed('Fri', true)
      await pressed('Mon', false)
      assert.equal(await count('Controlled').textContent(), '1 selected')
      for (const label of ['Tue', 'Red', 'Green', 'Blue']) {
        assert(await button(label).isDisabled())
        await button(label).evaluate((el) => el.click())
      }
      await output('Disabled', 'Green, Blue · 0 changes')
      await page.locator('#theme').focus()
      await page.keyboard.press('Tab')
      await focus('Mon')
      await page.keyboard.press('Tab')
      await focus('Wednesday')
      await page.keyboard.press('Space')
      await output('Controlled', 'Wed, Fri · 1 changes')
      await focus('Wednesday')
      await page.keyboard.press('Shift+Tab')
      await focus('Mon')
      await page.keyboard.press('Enter')
      await output('Controlled', 'Mon, Wed, Fri · 2 changes')
      await pressed('Mon', true)
      assert.equal(await count('Controlled').textContent(), '3 selected')
      await button('Wednesday').click()
      await output('Controlled', 'Mon, Fri · 3 changes')
      await pressed('Wednesday', false)

      await button('Square').focus()
      await page.keyboard.press('Space')
      await output('Uncontrolled', 'none · 1 changes')
      await focus('Square')
      assert.equal(await count('Uncontrolled').count(), 0)
      await page.keyboard.press('Enter')
      await output('Uncontrolled', 'Square · 2 changes')
      await focus('Square')
      await button('Circle').click()
      await output('Uncontrolled', 'Circle, Square · 3 changes')
      assert.equal(await count('Uncontrolled').textContent(), 'Picked: 2')
      await button('Small').click()
      await output('Fixed', 'Small, Medium · 1 changes')
      await pressed('Small', false)
      await pressed('Medium', true)
      assert.equal(await count('Fixed').count(), 0)

      if (name === 'chromium') {
        const out = 'test-results/screenshots/chip-select'
        mkdirSync(out, { recursive: true })
        await page.goto(url)
        await page.locator('#Disabled .reference output').waitFor()
        await page.locator('#Disabled .effect output').waitFor()
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') await page.locator('#theme').click()
          await page.locator('#matrix').screenshot({ path: `${out}/${theme}.png`, animations: 'disabled' })
        }
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: ChipSelect OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
