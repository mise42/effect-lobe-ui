import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/accordion/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function exercise(page, side) {
  const cell = (id) => page.locator(`#${id} .${side}`)
  const focused = (button) => button.evaluate((el) => document.activeElement === el)
  for (const mode of ['multiple', 'single']) {
    const group = cell(mode)
    const triggers = group.locator('.lobe-accordion__trigger')
    const first = triggers.first(),
      last = triggers.last()
    await first.focus()
    assert(await triggers.nth(1).isDisabled())
    await page.keyboard.press('Tab')
    assert(await focused(last))
    await page.keyboard.press('Enter')
    await group.getByRole('region', { name: '背景颜色' }).waitFor()
    assert(await focused(last))
    assert.equal(await first.getAttribute('aria-expanded'), String(mode === 'multiple'))
    assert.equal(
      await last.getAttribute('aria-controls'),
      await group.getByRole('region', { name: '背景颜色' }).getAttribute('id'),
    )
    await page.keyboard.press('Space')
    await group.getByRole('region', { name: '背景颜色' }).waitFor({ state: 'hidden' })
    assert.equal(await last.getAttribute('aria-expanded'), 'false')
    await page.keyboard.press('Shift+Tab')
    assert(await focused(first))
    if (mode === 'multiple') {
      await group.getByRole('button', { name: '全部收起' }).click()
      await group.locator('[role=region]').waitFor({ state: 'detached' })
    } else {
      // A closing panel becomes inert before Kit settles the transition and sets hidden.
      await group.locator('[role=region][hidden]').nth(2).waitFor({ state: 'attached' })
      assert.equal(await group.locator('[role=region][hidden]').count(), 3)
    }
  }
  const locked = cell('disabled').getByRole('button')
  assert(await locked.isDisabled())
  await locked.evaluate((el) => el.click())
  assert.equal(await locked.getAttribute('aria-expanded'), 'true')
}

try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch(
      name === 'chromium' ? { executablePath } : {},
    )
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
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
      console.log(`Accordion ${name} OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
