import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const home = server.resolvedUrls.local[0]
const path = 'src/console/demo.html'
const url = home + path
try {
  for (const name of (process.env.ENGINES ?? 'chromium,firefox,webkit').split(',')) {
    const browser = await { chromium, firefox, webkit }[name].launch()
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.setDefaultTimeout(5000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(home)
      assert.equal(await page.locator(`a[href="${path}"]`).count(), 1)
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      const button = (name) => page.getByRole('button', { name, exact: true })
      const current = (href) => page.locator(`nav a[aria-current=page][href="${href}"]`).waitFor()
      await current('/library/colors')
      assert.equal(await page.locator('nav [aria-current]').count(), 1)
      await page.getByRole('link', { name: 'Skip to content' }).press('Enter')
      await page.locator('main:focus').waitFor()
      await page.getByRole('textbox').press('Control+b')
      await button('Collapse sidebar').waitFor()
      await button('More').press('Enter')
      await page.getByText('Typography').click()
      await current('/type')
      await button('Help').click()
      const external = page.getByRole('link', { name: 'Documentation' })
      assert.equal(await external.getAttribute('target'), '_blank')
      assert.equal(await external.getAttribute('rel'), 'noreferrer')
      await button('Collapse sidebar').press('Control+b')
      await button('Expand sidebar').waitFor()
      await current('/library')
      assert.equal(await page.locator('nav a').count(), 2)
      await page.setViewportSize({ width: 991, height: 680 })
      const open = button('Open navigation')
      await open.press('Enter')
      const drawer = page.getByRole('dialog')
      await drawer.waitFor()
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'hidden' })
      await page.locator('[aria-label="Open navigation"]:focus').waitFor()
      await open.click()
      await drawer.getByText('Colors').click()
      await drawer.waitFor({ state: 'hidden' })
      await page.getByText('/library/colors', { exact: true }).waitFor()
      await open.click()
      await drawer.getByRole('link', { name: 'Studio' }).click()
      await drawer.waitFor({ state: 'hidden' })
      await page.setViewportSize({ width: 992, height: 680 })
      await current('/')
      await button('Expand sidebar').click()
      await button('Library').click()
      await page.getByText('Colors').click()
      await current('/library/colors')
      assert.equal(page.url(), url + '?native')
      await page.goto(url + '?native&loading')
      await page.locator('[data-console-nav-skeleton]').waitFor()
      await page.locator('main[aria-busy=true]').waitFor()
      await page.goto(url + '?native&auth')
      await page.getByText('Make it yours.').waitFor()
      await page.locator('[title=Dark]').click()
      await page.locator('html[data-theme=dark] [title=Dark][data-pressed]').waitFor()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Space')
      await page.locator('[title=System][data-pressed]').waitFor()
      await page.setViewportSize({ width: 390, height: 720 })
      assert(!(await page.getByText('Make it yours.').isVisible()))
      await page.goto(url + '?native&auth&loading')
      await page.getByRole('heading', { name: 'Welcome' }).waitFor()
      assert.equal(await page.getByRole('textbox').count(), 0)
      assert.equal(await page.locator('.lobe-loading-skeleton').count(), 3)
      assert(!requests.some((r) => /reference|react/i.test(r)))
      if (name === 'chromium') {
        await page.setViewportSize({ width: 1440, height: 760 })
        await page.goto(url)
        await page.locator('#reference nav a[aria-current=page]').waitFor()
        assert.deepEqual(
          await page
            .locator('nav a[aria-current=page]')
            .evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
          ['/library/colors', '/library/colors'],
        )
        await page.goto(url + '?auth')
        await page.locator('#reference h1').waitFor()
        assert.deepEqual(await page.locator('h1').allTextContents(), ['Welcome', 'Welcome'])
      }
      assert.deepEqual(errors, [])
      console.log(name + ': Console and Auth OK')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
