import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/slider/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const step = page.locator(`#Step .${side}`)
  const input = step.getByRole('slider')
  const track = step.locator('.lobe-slider__track')
  const expectValue = async (value) => {
    await step.getByText(`${value} s`, { exact: true }).waitFor()
    assert.equal(await input.inputValue(), String(value))
  }
  await expectValue(0)
  const { x, y, width, height } = await track.boundingBox()
  const move = (fraction) => page.mouse.move(x + width * fraction, y + height / 2, { steps: 6 })
  await move(0.25)
  await page.mouse.down()
  await move(0.66)
  await expectValue(2)
  assert.equal(await step.locator('output').textContent(), 'Committed: 0 (0)')
  await move(1.05)
  await expectValue(3.75)
  await move(-0.05)
  await expectValue(-1.25)
  await page.mouse.up()
  await step.getByText('Committed: -1.25 (1)', { exact: true }).waitFor()
  assert(await input.evaluate((el) => el === document.activeElement))
  for (const [key, value] of [
    ['ArrowRight', -1],
    ['ArrowUp', -0.75],
    ['PageUp', 0.25],
    ['PageDown', -0.75],
    ['End', 3.75],
    ['ArrowLeft', 3.5],
    ['Home', -1.25],
  ]) {
    await page.keyboard.press(key)
    await expectValue(value)
  }
  await step.getByText('Committed: -1.25 (8)', { exact: true }).waitFor()
  const disabled = page.locator(`#Disabled .${side}`)
  assert(await disabled.getByRole('slider').isDisabled())
  await disabled.locator('.lobe-slider__track').click()
  assert.equal(await disabled.getByRole('slider').inputValue(), '75')
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      page.setDefaultTimeout(4000)
      const errors = []
      const requests = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('request', (request) => requests.push(request.url()))
      await page.goto(url + '?native')
      await page.locator('#theme').focus()
      await page.locator('#Basic .effect .lobe-slider__thumb').waitFor()
      await page.keyboard.press('Tab')
      await page.locator('#Basic .effect input:focus-visible').waitFor({ state: 'attached' })
      assert.equal(
        await page
          .locator('#Basic .effect .lobe-slider__thumb')
          .evaluate((el) => getComputedStyle(el).outlineStyle),
        'solid',
      )
      await exercise(page, 'effect')
      assert(!requests.some((path) => /react|reference/i.test(path)))
      if (name === 'chromium') {
        await page.goto(url)
        await exercise(page, 'reference')
      }
      assert.deepEqual(errors, [])
      console.log(`${name}: Slider OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
