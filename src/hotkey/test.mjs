import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const out = 'test-results/screenshots/hotkey'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/hotkey/demo.html', server.resolvedUrls.local[0]).href

try {
  for (const [userAgent, apple] of [
    ['Windows NT 10.0', false],
    ['Macintosh', true],
    ['iPhone', true],
    ['Linux', false],
  ]) {
    const page = await browser.newPage({ userAgent })
    const native = userAgent === 'Linux'
    const scripts = []
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(request.url())
    })
    await page.goto(url + (native ? '?native' : ''))
    await page.locator('#Inverse .effect kbd').first().waitFor()
    if (native) {
      assert.equal(await page.locator('.reference kbd').count(), 0)
      assert(!scripts.some((url) => /react|reference/i.test(new URL(url).pathname)))
    } else {
      await page.locator('#Inverse .reference kbd').first().waitFor()
    }
    const names = {
      Auto: apple ? 'Command + Shift + K' : 'Ctrl + Shift + K',
      Apple: 'Command + Option + Shift + Enter',
      Windows: 'Ctrl + Alt + Shift + Enter',
      Compact: 'Control + Command + Tab + Backspace',
      Borderless: 'Meta + Left + Up + Right + Down + Space',
      Plus: 'Ctrl + Plus',
      Mouse: '左键、滚轮键、右键双击',
      Inverse: 'Alt + ?',
    }
    for (const [id, name] of Object.entries(names)) {
      const cell = page.locator(`#${id} .effect`)
      assert.equal(await cell.getByRole('img', { name, exact: true }).count(), 1, `${userAgent}: ${id}`)
      if (!native) {
        const caps = (side) =>
          page
            .locator(`#${id} .${side} kbd`)
            .evaluateAll((nodes) =>
              nodes.map((el) => [
                el.textContent,
                ...Array.from(el.querySelectorAll('svg'), (svg) =>
                  Array.from(svg.children, (child) => [
                    child.localName,
                    child.getAttribute('d'),
                    child.getAttribute('points'),
                  ]),
                ),
              ]),
            )
        assert.deepEqual(await caps('effect'), await caps('reference'), `${userAgent}: ${id}`)
      }
    }
    assert.equal(await page.locator('#Auto .effect').textContent(), apple ? 'K' : 'CtrlShiftK')
    assert.equal(await page.locator('#Auto .effect svg').count(), apple ? 2 : 0)
    await page.locator('#theme').focus()
    await page.keyboard.press('Tab')
    assert(await page.locator('footer a').evaluate((el) => el === document.activeElement))
    if (userAgent === 'Macintosh') {
      await page.locator('#matrix').screenshot({ path: `${out}/light.png` })
      await page.locator('#theme').click()
      await page.locator('#matrix').screenshot({ path: `${out}/dark.png` })
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
