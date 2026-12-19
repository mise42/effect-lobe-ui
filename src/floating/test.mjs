import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/floating/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
      page.setDefaultTimeout(4000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      const trigger = page.locator('.effect').getByText('打开浮窗')
      const panel = page.getByRole('dialog', { name: '浮动面板' })
      const sheet = page.locator('.effect [data-floating-sheet]')
      const opener = page.locator('.effect').getByRole('button', { name: '打开底部面板' })
      const focused = async (locator) =>
        page.waitForFunction((el) => document.activeElement === el, await locator.elementHandle())
      const height = async (value) =>
        page.waitForFunction(
          (v) => document.querySelector('.effect [data-floating-sheet]').offsetHeight === v,
          value,
        )
      const drag = async (locator, dx, dy) => {
        const box = await locator.boundingBox()
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + dx, y + dy, { steps: 6 })
        await page.mouse.up()
      }
      await page.goto(url)
      await page.locator('.reference').getByText('打开底部面板').click()
      await page.locator('.reference [data-state=open][data-floating-sheet]').waitFor()
      await page.locator('#theme').click()
      await trigger.press('Enter')
      await focused(panel)
      await page.keyboard.press('Escape')
      await focused(trigger)
      await page.locator('.effect output').getByText('浮窗已关闭 1 次').waitFor()
      await trigger.press('Enter')
      await focused(panel)
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('.lobe-fp')).transform === 'none',
      )
      await drag(page.locator('.lobe-fp-resize[data-floating-panel-resize-handle=topLeft]'), -64, -40)
      assert.deepEqual(await panel.evaluate((el) => [el.offsetWidth, el.offsetHeight]), [424, 220])
      await panel.getByRole('button', { name: 'Close' }).click()
      await focused(trigger)
      await page.locator('.effect output').getByText('浮窗已关闭 2 次').waitFor()
      await trigger.press('Enter')
      await focused(panel)
      await opener.focus()
      await opener.click()
      await page.locator('.effect output').getByText('浮窗已关闭 3 次').waitFor()
      await height(120)
      // A non-modal outside press must not reclaim focus from another control.
      await focused(opener)
      for (const mode of ['mask', 'locked']) {
        await page.goto(`${url}?native&${mode}`)
        await trigger.press('Enter')
        await focused(panel)
        if (mode === 'locked') await page.keyboard.press('Escape')
        await page.mouse.click(30, 30)
        if (mode === 'locked') await panel.getByRole('button', { name: 'Close' }).click()
        await focused(trigger)
        await page.locator('.effect output').getByText('浮窗已关闭 1 次').waitFor()
        assert.equal(await page.locator('.reference button').count(), 0)
        await opener.press('Enter')
        await height(120)
        await focused(opener)
        const close = sheet.getByRole('button', { name: '关闭' })
        await close.focus()
        await page.keyboard.press('Escape')
        await focused(close)
        const handle = sheet.locator('.lobe-fs-handle')
        await drag(handle, 0, -100)
        await height(240)
        await drag(handle, 0, 110)
        await height(120)
        await drag(handle, 0, 110)
        if (mode === 'locked') {
          await height(120)
          await close.press('Enter')
        }
        await height(0)
        await focused(opener)
      }
      await page.goto(`${url}?native&inline`)
      await opener.press('Enter')
      await height(120)
      await drag(sheet.locator('.lobe-fs-handle'), 0, -70)
      await height(190)
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('.lobe-fs')).marginTop === '-70px',
      )
      await sheet.getByRole('button', { name: '关闭' }).press('Enter')
      await height(0)
      await focused(opener)
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'floating OK')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
