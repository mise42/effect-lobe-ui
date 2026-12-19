import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/color/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch(
      name === 'chromium' ? { executablePath } : {},
    )
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } })
      page.setDefaultTimeout(4000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.addInitScript(() => {
        window.EyeDropper = class {
          async open() {
            return { sRGBHex: '#32a452' }
          }
        }
      })
      await page.goto(url + '?native', { waitUntil: 'networkidle' })
      const cell = (id) => page.locator(`#${id} .effect`)
      const swatches = cell('ColorSwatches'),
        alpha = cell('Alpha'),
        trigger = alpha.getByRole('button', { name: 'Pick colour' })
      const button = (name) => page.getByRole('button', { name, exact: true })
      const hex = page.getByRole('textbox', { name: 'HEX' })
      const press = (key) => page.keyboard.press(key)
      const focus = (loc) => loc.evaluate((el) => el === document.activeElement)
      const enter = async (loc, text) => {
        await loc.fill(text)
        await loc.press('Enter')
      }
      const output = () => alpha.locator('output').textContent()
      assert.equal(await cell('Disabled').locator('button:disabled').count(), 3)
      assert.equal(await swatches.locator('[aria-pressed=true]').getAttribute('aria-label'), 'Default')
      await swatches.getByRole('button', { name: 'Clear' }).press('Space')
      assert.equal(await swatches.locator('[aria-pressed=true]').getAttribute('aria-label'), 'Clear')
      await trigger.press('Enter')
      const area = page.getByRole('slider', { name: 'Saturation and brightness' })
      const panel = page.locator('[role=dialog][data-open]:not([data-starting-style])')
      await panel.waitFor()
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('aria-label') === 'Saturation and brightness',
      )
      assert.equal(await hex.inputValue(), '8555EB80')
      await enter(hex, 'invalid')
      assert.equal(await hex.inputValue(), '8555EB80')
      assert.equal(await output(), '#8555eb80 · 0')
      await enter(hex, '#F00')
      assert.equal(await output(), '#ff0000ff · 1')
      await area.press('Shift+ArrowLeft')
      assert.equal(await area.getAttribute('aria-valuenow'), '90')
      const box = await area.boundingBox()
      await page.mouse.move(box.x + 25, box.y + 20)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 })
      await page.waitForFunction(() => document.querySelector('input[title=HEX]')?.value === '804040FF')
      assert.match(await output(), / · 2$/)
      await page.mouse.up()
      await page.waitForFunction(() => document.querySelector('output').textContent === '#804040ff · 3')
      await button('Restore original colour').click()
      assert.equal(await output(), '#8555eb80 · 4')
      await enter(hex, '00FF0080')
      const format = page.getByRole('combobox')
      await format.selectOption('hsl')
      await enter(page.getByRole('textbox', { name: 'H' }), '240')
      assert.equal(await output(), '#0000ff80 · 6')
      await format.selectOption('rgb')
      await page.getByRole('textbox', { name: 'R' }).fill('400')
      await press('Tab')
      assert.equal(await output(), '#ff00ff80 · 7')
      await page.getByRole('spinbutton', { name: 'Alpha' }).fill('25')
      assert.match(await output(), /^#ff00ff40 /)
      await page.getByRole('group', { name: 'Presets' }).getByRole('button', { name: '#298df4' }).click()
      await page.getByRole('tab', { name: 'Recent' }).click()
      assert.equal(
        await page
          .getByRole('group', { name: 'Recent' })
          .locator('button')
          .first()
          .getAttribute('aria-label'),
        '#298df4ff',
      )
      await page.getByRole('slider', { name: 'Alpha' }).press('Home')
      assert.match(await output(), /^#298df400 /)
      await button('Pick from screen').click()
      await page.waitForFunction(() => document.querySelector('output').textContent.startsWith('#32a45200 '))
      await page.getByRole('slider', { name: 'Hue' }).press('Home')
      assert.match(await output(), /^#a4323200 /)
      await press('Escape')
      await area.waitFor({ state: 'hidden' })
      assert(await focus(trigger))
      await cell('Custom').getByRole('button', { name: 'Custom' }).click()
      await panel.waitFor()
      // Firefox fill() uses IME composition. Kit intentionally ignores Escape just after compositionend.
      await hex.selectText()
      await hex.pressSequentially('ABC')
      await hex.press('Enter')
      await press('Escape')
      await area.waitFor({ state: 'hidden' })
      await cell('Custom').getByRole('button', { name: '#aabbcc' }).waitFor()
      await cell('Standalone').getByRole('button').click()
      await page.getByRole('tab', { name: 'Recent' }).click()
      assert.equal(await page.getByRole('group', { name: 'Recent' }).locator('button').count(), 9)
      await page.locator('#theme').click()
      await area.waitFor({ state: 'hidden' })
      await cell('ColorPicker').locator('button').first().click()
      await panel.waitFor()
      assert.equal(await page.getByRole('group', { name: 'Recent' }).count(), 0)
      await press('Escape')
      await area.waitFor({ state: 'hidden' })
      await cell('ColorPicker').getByRole('button', { name: 'Pick colour' }).last().click()
      assert.equal(await page.getByRole('textbox', { name: 'G' }).inputValue(), '185')
      assert(!requests.some((r) => /react|reference/i.test(r)))
      assert.deepEqual(errors, [])
      console.log(`${name}: swatches, controlled picker, drag, channels, recent and focus passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
