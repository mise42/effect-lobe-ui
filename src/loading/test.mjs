// Browser test for Spin, Skeleton, Progress and Empty on src/loading/demo.html: accessibility, keyboard,
// unknown progress and reduced motion in Chromium, Firefox and WebKit, then a Chromium pixel diff
// against Lobe 6.31 as a signal only. Run after npm run build.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/loading'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/loading/demo.html', server.resolvedUrls.local[0]).href

async function checks(page) {
  const native = (id) => page.locator(`#${id} .effect`)
  const button = (cell, name) => cell.getByRole('button', { name, exact: true })
  const running = (locator) =>
    locator.evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    )

  // Spin: a polite status that reads its label; the glyph is hidden; aria-busy stays off the status.
  const spins = native('Spin').locator('[role="status"]')
  assert.equal(await spins.count(), 4)
  assert.equal(await spins.first().textContent(), '加载中')
  // The network glyph: a 3×3 node grid joined layer to layer, drawn instead of the turning arc.
  const network = spins.nth(3)
  assert.equal(await network.locator('i').count(), 12)
  assert.equal(await network.locator('line').count(), 18)
  assert.equal(await network.locator('.lobe-loading-spin-glyph[data-spinning]').count(), 0)
  assert.equal(await spins.first().getAttribute('aria-busy'), null)
  assert.equal(
    await spins
      .first()
      .locator('svg')
      .first()
      .evaluate((el) => !!el.closest('[aria-hidden="true"]')),
    true,
  )
  const ring = native('Spin').getByRole('progressbar', { name: '加载中' })
  assert.equal(await ring.getAttribute('aria-valuenow'), '60')

  // Overlay: the wrapped content is busy, the overlay status reads the tip.
  const overlay = native('SpinOverlay')
  assert.equal(await overlay.locator('.lobe-loading-spin-content').getAttribute('aria-busy'), 'true')
  assert.equal(await overlay.locator('[role="status"]').textContent(), '正在保存…')

  // Skeleton: hidden from assistive technology, except the label of the one wrapped in a status.
  const skeleton = native('Skeleton')
  const status = skeleton.locator('[role="status"]')
  assert.equal(await status.count(), 1)
  assert.equal(await status.textContent(), '正在加载照片摘要')
  const exposed = await skeleton.evaluate(
    (cell) =>
      [...cell.querySelectorAll('.lobe-loading-skeleton')].filter((el) => !el.closest('[aria-hidden="true"]'))
        .length,
  )
  assert.equal(exposed, 0)
  const blocks = skeleton.locator('.lobe-loading-skeleton-block')
  const row = blocks.first().locator('..')
  for (const width of [312, 137]) {
    await row.evaluate((el, width) => (el.style.width = `${width}px`), width)
    assert.equal((await blocks.first().boundingBox()).width, 32)
    assert.equal((await blocks.last().boundingBox()).width, width - 32 - 12)
    assert.equal((await blocks.last().boundingBox()).height, 16)
  }
  await row.evaluate((el) => el.style.removeProperty('width'))
  assert.equal(
    await native('SkeletonChart').locator('[aria-hidden="true"] .lobe-loading-skeleton-bar').count(),
    7,
  )

  // Progress: named by its label, value text from format, the status icon hidden.
  const progress = native('Progress')
  assert.deepEqual(
    await progress.locator('.lobe-loading-progress-track').evaluateAll((tracks) =>
      tracks.map((track) => track.getBoundingClientRect().height),
    ),
    [6, 4, 9, 6, 2],
  )
  const upload = progress.getByRole('progressbar', { name: '上传照片' })
  assert.equal(await upload.getAttribute('aria-valuenow'), '40')
  assert.equal(await upload.getAttribute('aria-valuetext'), '40%')
  assert.equal(
    await progress.getByRole('progressbar', { name: '相册' }).getAttribute('aria-valuetext'),
    '3/11 项',
  )
  const done = progress.getByRole('progressbar', { name: '导出完成' })
  assert.equal(await done.getAttribute('aria-valuenow'), '100')
  assert.equal(await done.getAttribute('data-complete'), '')
  assert.equal(await done.locator('.lobe-loading-progress-icon').getAttribute('aria-hidden'), 'true')
  const circles = native('ProgressCircle')
  const custom = circles.getByRole('progressbar', { name: '自定义进度' })
  assert.equal((await custom.locator('svg').boundingBox()).width, 56)
  assert.equal(await custom.locator('circle').first().getAttribute('stroke-width'), '4')
  assert.equal(await custom.locator('circle').first().getAttribute('r'), '24')
  assert.equal(await custom.getByText('45%').evaluate((el) => getComputedStyle(el).fontSize), '14px')
  assert.equal(
    await circles.getByRole('progressbar', { name: '环形进度', exact: true }).getAttribute('aria-valuenow'),
    '75',
  )
  assert.equal(await circles.getByRole('progressbar', { name: '处理' }).getAttribute('aria-valuenow'), '100')
  // Every bar, labelled or not, points at text that exists: a hidden Kit label when none is shown.
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('.effect [role="progressbar"]')].map(
      (bar) => document.getElementById(bar.getAttribute('aria-labelledby'))?.textContent,
    ),
  )
  assert(names.length >= 9 && names.every(Boolean), `Unnamed bars: ${JSON.stringify(names)}`)

  // Empty: the pressable dashed frame is one button (no nested controls); Tab, Enter and Space press it.
  const empty = native('Empty')
  const add = empty.getByRole('button', { name: /添加相册/ })
  assert.equal(await add.evaluate((el) => el.tagName), 'BUTTON')
  assert.equal(await add.locator('button, a, [tabindex]').count(), 0)
  await empty.getByText('还没有相册').click()
  await page.keyboard.press('Tab')
  await page.waitForFunction((el) => document.activeElement === el, await add.elementHandle())
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await empty.getByText('Add ×2 · Browse ×1').waitFor()

  // Unknown progress: no value is reported until one is known, then it follows the model.
  const live = native('Live')
  const line = live.getByRole('progressbar', { name: '导入照片' })
  const circle = live.getByRole('progressbar', { name: '同步进度' })
  for (const bar of [line, circle]) {
    assert.equal(await bar.getAttribute('aria-valuenow'), null)
    assert.equal(await bar.getAttribute('aria-valuetext'), null)
    assert.equal(await bar.getAttribute('data-indeterminate'), '')
  }
  assert.equal(await line.locator('.lobe-loading-progress-info').textContent(), '')
  await button(live, '显示进度').click()
  await page.waitForFunction((el) => el.getAttribute('aria-valuenow') === '20', await line.elementHandle())
  await button(live, '前进 20%').click()
  await page.waitForFunction((el) => el.getAttribute('aria-valuenow') === '40', await line.elementHandle())
  assert.equal(await circle.getAttribute('aria-valuenow'), '40')
  assert.equal(await line.locator('.lobe-loading-progress-bar').evaluate((el) => el.style.width), '40%')
  assert.equal(await line.getAttribute('data-indeterminate'), null)

  // Stopping the overlay leaves the content in place and no longer busy.
  await live.getByText('旅行相册').evaluate((el) => (el.dataset.mark = 'kept'))
  await button(live, '停止保存').click()
  await button(live, '开始保存').waitFor()
  assert.equal(await live.locator('.lobe-loading-spin-overlay').count(), 0)
  assert.equal(await live.getByText('旅行相册').count(), 1)
  assert.equal(await live.locator('[aria-busy]').count(), 0)
  await button(live, '开始保存').click()
  await live.locator('.lobe-loading-spin-overlay').waitFor()
  assert.equal(
    await live.locator('[data-mark="kept"]').count(),
    1,
    'Toggling the overlay remounted the content',
  )
  await button(live, '未知进度').click()
  await page.waitForFunction((el) => !el.hasAttribute('aria-valuenow'), await line.elementHandle())

  // Motion: turning, fading, sweeping and sliding run by default and stop with reduced motion,
  // where the unknown bar fills the track with stripes instead.
  const moving = {
    dots: native('LoadingDots'),
    spin: native('Spin').locator('.lobe-loading-spin-glyph').first(),
    network: native('Spin').locator('[role="status"]').nth(3),
    fade: native('Skeleton').locator('[data-animated="fade"]').first(),
    sweep: native('Skeleton').locator('[data-animated="sweep"]'),
    slide: line.locator('.lobe-loading-progress-bar'),
    ring: circle.locator('.lobe-loading-ring'),
    shimmer: progress.getByRole('progressbar', { name: '同步照片' }).locator('.lobe-loading-progress-bar'),
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const variants = moving.dots.locator('.lobe-chat-loading-dots')
  assert.deepEqual(await variants.evaluateAll((els) => els.map((el) => el.dataset.variant)), [
    'dots',
    'typing',
    'wave',
    'pulse',
    'orbit',
  ])
  assert.deepEqual(await Promise.all((await variants.all()).map(running)), [3, 3, 3, 1, 3])
  const sizes = await variants.evaluateAll((els) =>
    els.slice(0, 2).map((el) => {
      const dot = getComputedStyle(el.firstElementChild)
      return [dot.width, getComputedStyle(el).gap, dot.backgroundColor]
    }),
  )
  assert.deepEqual(sizes[0].slice(0, 2), ['8px', '6px'])
  assert.deepEqual(sizes[1], ['6px', '0px', 'rgb(82, 139, 255)'])
  for (const [name, locator] of Object.entries(moving))
    assert((await running(locator)) > 0, `${name} should move`)
  const slideWidth = await moving.slide.evaluate(
    (el) => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width,
  )
  assert(slideWidth > 0.3 && slideWidth < 0.5, `Sliding bar covers ${slideWidth} of the track`)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [name, locator] of Object.entries(moving))
    assert.equal(await running(locator), 0, `${name} should stand still`)
  const still = await moving.slide.evaluate((el) => ({
    share: el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width,
    image: getComputedStyle(el).backgroundImage,
  }))
  assert.equal(still.share, 1)
  assert.match(still.image, /repeating-linear-gradient/)
}

async function compare(page, theme) {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: `${out}/${theme}.png`,
    fullPage: true,
    animations: 'disabled',
  })
  const results = {}
  for (const name of ['Spin', 'SpinOverlay', 'Skeleton', 'SkeletonChart', 'Progress', 'ProgressCircle']) {
    const images = []
    for (const side of ['reference', 'effect']) {
      const cell = page.locator(`#${name} .${side}`)
      await cell.locator(':scope > *').first().waitFor()
      const { x, y, width, height } = await cell.boundingBox()
      const clip = {
        x: x + 25,
        y: Math.floor(y) + 18,
        width: width - 49,
        height: Math.ceil(height) - 36,
      }
      images.push(PNG.sync.read(await page.screenshot({ clip, fullPage: true, animations: 'disabled' })))
    }
    const [a, b] = images
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.05,
      includeAA: true,
    })
    results[name] = {
      changed,
      percent: +((100 * changed) / (a.width * a.height)).toFixed(3),
    }
    writeFileSync(`${out}/${theme}-${name}.png`, PNG.sync.write(diff))
  }
  return results
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1200 },
      deviceScaleFactor: 2,
    })
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.text().includes('ERROR') && errors.push(m.text()))
    try {
      await page.goto(url, { waitUntil: 'networkidle' })
      if (engine === chromium) {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const light = await compare(page, 'light')
        await page.click('#theme')
        const dark = await compare(page, 'dark')
        await page.click('#theme')
        writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
        console.log('pixel signal (not a gate):', JSON.stringify({ light, dark }))
        // Playwright resumes infinite animations after screenshots, overriding CSS play-state.
        await page.reload({ waitUntil: 'networkidle' })
      }
      await checks(page)
      if (engine === chromium)
        await page.screenshot({
          path: `${out}/reduced-motion.png`,
          fullPage: true,
        })

      const scripts = []
      page.on('request', (req) => req.resourceType() === 'script' && scripts.push(req.url()))
      await page.goto(url + '?native', { waitUntil: 'networkidle' })
      assert.equal(await page.locator('.reference > *').count(), 0)
      assert(
        scripts.length > 0 && scripts.every((path) => !/reference|react/.test(path)),
        'Standalone page loaded React',
      )
      await checks(page)
      assert.deepEqual(errors, [])
      console.log(
        `${engine.name()}: Spin, Skeleton, Progress and Empty passed in comparison and standalone modes`,
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
