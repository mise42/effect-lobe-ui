import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/counters/demo.html', server.resolvedUrls.local[0]).href
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'no-preference' })
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(url)
      for (const side of ['reference', 'effect']) {
        const spans = page.locator(`#Finished .${side} .samples > span`)
        await spans.first().waitFor()
        assert.deepEqual(await spans.allTextContents(), [
          '850ms',
          '12.3s',
          '1m 05s',
          '1h 02m',
          '1:02:03',
          '0 ms',
        ])
        assert.equal(await page.locator(`#Finished .${side} [data-running]`).count(), 0)
        assert.equal(
          await spans.first().evaluate((el) => getComputedStyle(el).fontVariantNumeric),
          'tabular-nums',
        )
      }
      await page.locator('#theme').click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
      const scripts = []
      page.on('request', (req) => {
        if (req.resourceType() === 'script') scripts.push(req.url())
      })
      await page.goto(`${url}?native`)
      const numbers = page.locator('#AnimatedNumber .effect .samples > span')
      const toggle = page.locator('#AnimatedNumber .effect button')
      await toggle.waitFor()
      assert.deepEqual(await numbers.allTextContents(), ['1,200', '1200.00'])
      assert.equal(await page.locator('.reference > *').count(), 0)
      assert(!scripts.some((src) => /react|reference/i.test(src)))
      const live = page.locator('#ElapsedTime .effect .lobe-elapsed-time')
      const pause = page.locator('#ElapsedTime .effect button')
      await toggle.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => {
        const n = Number(
          document.querySelector('#AnimatedNumber .effect .samples > span:nth-child(2)').textContent,
        )
        return n > 1200 && n < 4800.5
      })
      await page.keyboard.press('Enter')
      await page.waitForFunction(
        () =>
          document.querySelector('#AnimatedNumber .effect .samples > span:nth-child(2)').textContent ===
          '1200.00',
      )
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await toggle.press('Enter')
      await page.getByRole('button', { name: 'Decrease' }).waitFor()
      assert.deepEqual(await numbers.allTextContents(), ['4,801', '4800.50'])
      await page.keyboard.press('Tab')
      assert(await pause.evaluate((el) => el === document.activeElement))
      await pause.press('Enter')
      await page.getByRole('button', { name: 'Resume' }).waitFor()
      assert.equal(await live.getAttribute('data-running'), null)
      const held = await live.textContent()
      await page.waitForTimeout(250)
      assert.equal(await live.textContent(), held)
      await pause.press('Enter')
      await page.waitForFunction(
        (held) =>
          document.querySelector('#ElapsedTime .effect [data-running]')?.textContent !== held &&
          !!document.querySelector('#ElapsedTime .effect [data-running]'),
        held,
      )
      assert.deepEqual(errors, [])
      console.log(
        `${engine.name()}: elapsed formats, pause/resume, animation, reversal, reduced motion, keyboard and standalone passed`,
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
