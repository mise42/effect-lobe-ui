// Browser test for Tag and Alert on src/feedback/demo.html: pixel diff against Lobe 6.31 plus interactions.
// Run after pnpm run build.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/feedback'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/feedback/demo.html'
async function suite(browser, engine) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const native = (id) => page.locator(`#${id} .effect`)
  const press = (key) => page.keyboard.press(key)
  const capture = (name) =>
    page.screenshot({ path: `${out}/${name}.png`, fullPage: true, animations: 'disabled' })
  const focused = async (locator) =>
    locator.evaluate(
      (el) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          function check() {
            if (document.activeElement === el) return resolve(true)
            if (performance.now() - start > 1500)
              return reject(new Error(`Expected ${el.outerHTML.slice(0, 120)} to be focused`))
            requestAnimationFrame(check)
          }
          check()
        }),
    )

  const compared = ['Tag', 'Alert']

  async function compare(theme) {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    await capture(theme)
    const results = {}
    for (const name of compared) {
      const row = page.locator(`#${name}`)
      const images = []
      for (const side of ['reference', 'effect']) {
        const cell = row.locator(`.${side}`)
        await cell.locator(':scope > *').first().waitFor()
        const { x, y, width, height } = await cell.boundingBox()
        const clip = { x: x + 25, y: Math.floor(y) + 18, width: width - 49, height: Math.ceil(height) - 36 }
        images.push(PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' })))
      }
      const [a, b] = images
      const diff = new PNG({ width: a.width, height: a.height })
      const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.05,
        includeAA: true,
      })
      const pixels = a.width * a.height
      results[name] = { changed, pixels, percent: +((100 * changed) / pixels).toFixed(3) }
      writeFileSync(`${out}/${theme}-${name}.png`, PNG.sync.write(diff))
    }
    console.log(theme, results)
    return results
  }

  async function tagAlertChecks() {
    const tags = native('Tag').locator('.lobe-feedback-tag')
    assert.equal(await tags.count(), 7)
    const code = tags.locator('.lobe-feedback-tag-text > span')
    assert.equal(await code.textContent(), 'A-12')
    assert.match(await code.evaluate((el) => getComputedStyle(el).fontFamily), /monospace/)
    const failedTag = tags.filter({ hasText: '上传失败' })
    assert.equal(await failedTag.getAttribute('title'), '文件过大')
    assert.equal(await failedTag.getAttribute('data-color'), 'error')
    assert.equal(await failedTag.getAttribute('data-size'), 'small')
    assert.equal(await tags.filter({ hasText: '已收藏' }).getAttribute('data-variant'), 'outlined')

    const alerts = native('Alert').getByRole('alert')
    assert.equal(await alerts.count(), 5)
    const failed = alerts.filter({ hasText: '图片加载失败' })
    assert.match(await failed.textContent(), /请检查网络后重试。/)
    assert.equal(await failed.locator('[aria-hidden="true"] svg').count(), 1)
    const refresh = native('Alert').getByRole('button', { name: '刷新页面' })
    assert.equal(await refresh.getAttribute('type'), 'button')
    assert.equal(await failed.locator('svg').getAttribute('width'), '18')
    assert.equal(await alerts.nth(1).locator('svg').getAttribute('width'), '16')
    const banner = alerts.filter({ hasText: '可以添加新项目' })
    const close = banner.getByRole('button', { name: 'Close alert' })
    assert.equal(await close.getAttribute('type'), 'button')
    assert.equal(await banner.locator('.lobe-feedback-alert-icon path').first().getAttribute('d'), 'M5 12h14')
    assert.equal(await banner.evaluate((el) => getComputedStyle(el).borderRadius), '0px')
    if (!page.url().includes('?native')) {
      const reference = page.locator('#Alert .reference [role=alert]').filter({ hasText: '可以添加新项目' })
      const shadow = (row) => row.evaluate((el) => getComputedStyle(el).boxShadow)
      assert.equal(await shadow(banner), await shadow(reference))
    }
    const disabled = alerts.getByRole('button', { name: '关闭提示' })
    assert.ok(await disabled.isDisabled())
    assert.equal(await disabled.textContent(), '×')
    assert.equal(await alerts.last().locator('svg').count(), 0)
    await disabled.evaluate((el) => el.click())
    await native('Alert').evaluate((cell) => {
      const start = document.createElement('button')
      start.id = 'alert-tab-start'
      cell.before(start)
      start.focus()
    })
    await press('Tab')
    await focused(refresh)
    await page.locator('#alert-tab-start').evaluate((start) => start.remove())
    await press('Enter')
    const log = native('Alert').locator('output')
    await log.waitFor()
    assert.equal(await log.textContent(), '1 ')
    await press('Tab')
    await focused(close)
    if (page.url().includes('?native')) await close.click()
    else await press('Space')
    await banner.waitFor({ state: 'detached' })
    await log.filter({ hasText: 'after' }).waitFor()
    assert.equal(await log.textContent(), '1 close after')
    await refresh.click()
    await log.filter({ hasText: '2 close after' }).waitFor()
    assert.equal(await alerts.count(), 4)
  }

  await page.goto(url, { waitUntil: 'networkidle' })
  if (engine === chromium) {
    const light = await compare('light')
    await page.click('#theme')
    const dark = await compare('dark')
    await page.click('#theme')
    writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
  }
  await tagAlertChecks()

  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.reference > *').count(), 0)
  assert(
    scripts.every((path) => !/reference|react/.test(path)),
    'Standalone page loaded React modules',
  )
  if (engine === chromium) await capture('native')
  await tagAlertChecks()
  assert.deepEqual(errors, [])
  console.log(`${engine.name()}: Tag and Alert passed in comparison and standalone modes`)
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      await suite(browser, engine)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
