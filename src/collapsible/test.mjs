import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/collapsible/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function exercise(page, side) {
  for (const mode of ['remove', 'keep']) {
    const group = page.locator(`#${mode} .${side}`)
    const input = group.getByPlaceholder('未命名')
    const button = group.getByRole('button')
    await input.fill('画板')
    await button.press('Space')
    await input.waitFor({ state: mode === 'keep' ? 'hidden' : 'detached' })
    assert.equal(await input.count(), mode === 'keep' ? 1 : 0)
    assert(await button.evaluate((el) => document.activeElement === el))
    await page.keyboard.press('Enter')
    await input.waitFor()
    assert.equal(await input.inputValue(), mode === 'keep' ? '画板' : '')
  }
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch(
      name === 'chromium' ? { executablePath } : {},
    )
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert.equal(await page.locator('.reference > *').count(), 0)
      if (name === 'chromium') {
        await page.goto(url)
        await exercise(page, 'reference')
      }
      assert.deepEqual(errors, [])
      console.log(`Collapsible ${name} OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
