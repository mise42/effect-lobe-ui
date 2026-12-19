// Browser test for Avatar, GroupAvatar and Badge on src/identity/demo.html: geometry and colors against
// Lobe 6.31 in both themes, image fallback, folded tiles and counts, then the standalone page.
// Run npm run build first to preview the latest dist.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

for (const engine of [chromium, firefox, webkit]) {
  const out = `test-results/screenshots/identity/${engine.name()}`
  mkdirSync(out, { recursive: true })
  const executablePath =
    process.env.CHROME_PATH
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  const url = server.resolvedUrls.local[0] + 'src/identity/demo.html'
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

  // Matching parts on each side, in document order.
  const parts = [
    ['.lobe-avatar', '.lobe-identity-avatar'],
    ['.lobe-group-avatar', '.lobe-identity-group'],
    ['.lobe-badge__count', '.lobe-identity-badge-count'],
    ['.lobe-badge__dot', '.lobe-identity-badge-dot'],
    ['.lobe-badge__text', '.lobe-identity-badge-text'],
  ]
  const compared = ['AvatarImage', 'AvatarText', 'GroupAvatar', 'Badge', 'BadgeStatus']

  // Boxes relative to the sample's own origin, plus text and the colors a reader sees.
  const measure = (cell, selector) =>
    cell.evaluate((cell, selector) => {
      const origin = cell.firstElementChild.getBoundingClientRect()
      return [...cell.querySelectorAll(selector)].map((el) => {
        const r = el.getBoundingClientRect()
        const s = getComputedStyle(el)
        return {
          x: r.x - origin.x,
          y: r.y - origin.y,
          width: r.width,
          height: r.height,
          text: el.innerText.replace(/\s/g, ''),
          color: s.color,
          background: s.backgroundColor,
          radius: s.borderRadius,
        }
      })
    }, selector)

  async function compare(theme) {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${out}/${theme}.png`, fullPage: true, animations: 'disabled' })
    const results = {}
    for (const name of compared) {
      const row = page.locator(`#${name}`)
      const [reference, effect] = [row.locator('.reference'), row.locator('.effect')]
      await effect.locator(':scope > *').first().waitFor()
      await reference.locator(':scope > *').first().waitFor()
      for (const [lobe, ours] of parts) {
        const [a, b] = [await measure(reference, lobe), await measure(effect, ours)]
        assert.equal(b.length, a.length, `${theme} ${name} ${ours} count`)
        a.forEach((want, i) => {
          const got = b[i]
          const where = `${theme} ${name} ${ours}[${i}]`
          for (const key of ['x', 'y', 'width', 'height'])
            assert(Math.abs(got[key] - want[key]) <= 1, `${where} ${key}: ${got[key]} vs Lobe ${want[key]}`)
          assert.equal(got.text, want.text, `${where} text`)
          assert.equal(got.color, want.color, `${where} color`)
          assert.equal(got.background, want.background, `${where} background`)
        })
      }
      // Pixel difference is a signal for review only, not a pass mark.
      const images = []
      for (const cell of [reference, effect]) {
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
      results[name] = { changed, percent: +((100 * changed) / (a.width * a.height)).toFixed(3) }
      writeFileSync(`${out}/${theme}-${name}.png`, PNG.sync.write(diff))
    }
    console.log(theme, results)
    return results
  }

  async function avatarChecks() {
    const avatars = native('AvatarImage').locator('.lobe-identity-avatar')
    const [ok, broken, brokenText] = [avatars.nth(0), avatars.nth(1), avatars.nth(3)]
    await broken.and(page.locator('[data-image-failed]')).waitFor()
    assert.equal(await ok.getAttribute('data-image-failed'), null)
    assert(await ok.locator('img').evaluate((img) => img.naturalWidth > 0))
    assert.equal(await ok.getByRole('img', { name: '蓝星云' }).count(), 1)
    // A failed image leaves one named fallback: the initials of the title, or its first two letters.
    assert(await broken.locator('img').isHidden())
    assert.equal(await broken.getByRole('img').count(), 1)
    assert.equal(await broken.getByRole('img', { name: '蓝星云' }).textContent(), '蓝')
    assert.equal(await brokenText.getByRole('img', { name: 'Arctic Sky' }).textContent(), 'AR')
    assert.equal(await native('AvatarImage').locator('[data-image-failed]').count(), 3)

    const groups = native('GroupAvatar').locator('.lobe-identity-group')
    const shown = await groups.evaluateAll((all) =>
      all.map((g) => g.querySelectorAll('.lobe-identity-avatar').length),
    )
    assert.deepEqual(shown, [1, 3, 4, 5, 9, 4, 4])
    // Folded tiles still name the group: 7 tiles in a 2 × 2 grid hide 3, 12 in 3 × 3 hide 3.
    const seven = groups.nth(2)
    assert.equal(await seven.getAttribute('data-hidden-count'), '3')
    assert.equal(
      await seven.getAttribute('aria-label'),
      '蓝星云, Arctic Sky, 流星, Cosmic Jet, 月光, Lunar Lake, 彗星',
    )
    assert.equal(await groups.nth(4).getAttribute('data-hidden-count'), '3')
    assert.match(await groups.nth(4).getAttribute('aria-label'), /, Twin Hills$/)
    assert.equal(await page.getByRole('img', { name: /^蓝星云, Arctic Sky, 流星$/ }).count(), 1)
  }

  const pills = (cell) => cell.locator('.lobe-badge__count, .lobe-identity-badge-count')
  const counts = (cell) => pills(cell).evaluateAll((all) => all.map((p) => p.textContent))

  async function badgeChecks() {
    assert.deepEqual(await counts(native('Badge')), ['5', '99+', '10+', '0', '', '8', '999+', '3'])
    const statuses = native('BadgeStatus').locator('.lobe-identity-badge-status')
    assert.deepEqual(await statuses.evaluateAll((all) => all.map((s) => s.dataset.status)), [
      'success',
      'processing',
      'warning',
      'error',
      'default',
      'processing',
      'default',
    ])
  }

  // Live row on one side: swap the image back and forth, then count up past 99 and clear.
  // Lobe 6.31 keeps its image error after `avatar` changes, so it stays on the fallback; ours reloads.
  async function liveChecks(side) {
    const cell = page.locator(`#Live .${side}`)
    const button = (name) => cell.getByRole('button', { name, exact: true })
    const avatar = cell.locator('.lobe-avatar, .lobe-identity-avatar')
    const shows = async (text) =>
      page.waitForFunction(
        ([el, text]) =>
          [...el.querySelectorAll('img, span')].some(
            (n) =>
              n.checkVisibility() &&
              (n instanceof HTMLImageElement ? n.naturalWidth > 0 && n.alt === text : n.textContent === text),
          ),
        [await avatar.elementHandle(), text],
      )
    await shows('蓝星云')
    await button('图片失效').focus()
    await press('Enter')
    await button('恢复图片').waitFor()
    await shows('蓝')
    assert(await button('恢复图片').evaluate((el) => el === document.activeElement))
    await press('Enter')
    await button('图片失效').waitFor()
    await shows(side === 'effect' ? '蓝星云' : '蓝')
    if (side === 'effect') assert.equal(await avatar.getAttribute('data-image-failed'), null)
    assert.deepEqual(await counts(cell), ['98'])
    await button('+1').click()
    assert.deepEqual(await counts(cell), ['99'])
    await button('+1').focus()
    await press('Enter')
    assert.deepEqual(await counts(cell), ['99+'])
    await button('清零').click()
    assert.deepEqual(await counts(cell), [])
  }

  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    const light = await compare('light')
    await page.click('#theme')
    const dark = await compare('dark')
    await page.click('#theme')
    writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
    await avatarChecks()
    await badgeChecks()
    await liveChecks('reference')
    await liveChecks('effect')

    const scripts = []
    page.on('request', (req) => {
      if (req.resourceType() === 'script') scripts.push(req.url())
    })
    await page.goto(url + '?native', { waitUntil: 'networkidle' })
    assert.equal(await page.locator('.reference > *').count(), 0)
    assert(
      scripts.every((path) => !/reference|react|@lobehub/.test(path)),
      'Standalone page loaded React or Lobe modules',
    )
    await page.screenshot({ path: `${out}/native.png`, fullPage: true, animations: 'disabled' })
    await avatarChecks()
    await badgeChecks()
    await liveChecks('effect')
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Avatar, GroupAvatar and Badge passed in comparison and standalone modes')
  } finally {
    await browser.close()
    await server.close()
  }
}
