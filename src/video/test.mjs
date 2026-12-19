import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/video/demo.html'
try {
  for (const engine of [chromium, firefox, webkit]) {
    console.log(engine.name())
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 960 },
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      })
      page.setDefaultTimeout(7000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(() => {
        document.addEventListener('video-ref', (e) => {
          window.player = e.detail
        })
        const proto = HTMLVideoElement.prototype
        const cancel = proto.cancelVideoFrameCallback
        if (cancel)
          proto.cancelVideoFrameCallback = function (id) {
            this.cancelled = (this.cancelled ?? 0) + 1
            cancel.call(this, id)
          }
      })
      const playback = page.locator('#Playback .effect .lobe-video')
      const video = playback.locator('.lobe-video__video')
      const chapters = page.locator('#Chapters .effect')
      const embed = page.locator('#Embed .effect figure')
      const press = (key) => page.keyboard.press(key)
      await page.goto(url)
      await page.locator('#Playback .reference .lobe-video__center-play').waitFor()
      await playback.locator('.lobe-video__center-play').waitFor()
      await page.locator('#Error .effect [role=alert]').waitFor()
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.locator('#theme').click()
        if (engine === chromium)
          await page.screenshot({ path: `test-results/screenshots/video/${theme}.png`, fullPage: true })
      }
      await page.goto(url + '?native')
      await playback.locator('.lobe-video__center-play').waitFor()
      assert.equal(await page.locator('.reference > *').count(), 0)
      assert.equal(await video.evaluate((v) => v.duration), 8)
      await playback.focus()
      await press('k')
      await page.waitForFunction(() => window.player.getState().time > 0.1)
      await press('Space')
      await page.getByText('Paused', { exact: true }).waitFor()
      await press('m')
      await press('l')
      await page.waitForFunction(
        () => window.player.getState().rate === 1.5 && window.player.getState().muted,
      )
      await press('Shift+ArrowLeft')
      await press('.')
      await playback.getByText('Frame 1', { exact: true }).waitFor()
      await playback.getByLabel('Next frame').click()
      await playback.getByText('Frame 2', { exact: true }).waitFor()
      await playback.getByLabel('Playback speed').selectOption('2')
      await page.waitForFunction(() => window.player.video.playbackRate === 2)
      await playback.getByRole('slider').click()
      await page.waitForFunction(() => Math.abs(window.player.video.currentTime - 4) < 0.05)
      const probe = await playback.locator('.lobe-video__timeline video').elementHandle()
      await page.mouse.move(0, 0)
      await page.waitForFunction((v) => !v.hasAttribute('src'), probe)
      await page.getByText('无效视频').click()
      await playback.getByRole('alert').waitFor()
      await video.evaluate((v) =>
        v.addEventListener(
          'error',
          () => {
            v.dataset.retried = 'yes'
          },
          { once: true },
        ),
      )
      await playback.getByText('Reload').click()
      await page.waitForFunction(() => window.player.video.dataset.retried === 'yes')
      await page.getByText('恢复视频').click()
      await playback.locator('.lobe-video__center-play').waitFor()
      assert.deepEqual(await video.evaluate((v) => [v.muted, v.playbackRate]), [true, 2])
      if (engine === chromium) {
        await playback.getByLabel('Fullscreen').click()
        await page.waitForFunction(() => document.fullscreenElement === window.player.root)
        await playback.getByLabel('Exit fullscreen').click()
        await page.waitForFunction(() => !document.fullscreenElement)
      }
      await chapters.locator('.lobe-video__marker').click()
      await chapters.getByText('First pass', { exact: true }).waitFor()
      await chapters.getByLabel('Hide captions').click()
      await chapters.locator('.lobe-video__caption').waitFor({ state: 'detached' })
      await chapters.getByLabel('Sections').selectOption('4')
      await chapters.getByText('0:04 / 0:08').waitFor()
      await playback.locator('[data-video-surface]').click({ position: { x: 30, y: 30 } })
      await page.getByText('Playing', { exact: true }).waitFor()
      await page.evaluate(() => {
        window.old = window.player
        window.media = window.old.video
        window.media.cancelled = 0
        window.updates = 0
        window.old.subscribe(() => window.updates++)
      })
      await page.getByText('卸载').click()
      await page.waitForFunction(() => window.player === null)
      assert.ok(
        await page.evaluate(() => !window.media.cancelVideoFrameCallback || window.media.cancelled > 0),
      )
      assert.deepEqual(
        await page.evaluate(() => {
          const n = window.updates
          window.media.dispatchEvent(new Event('play'))
          window.old.toggle()
          return [
            window.old.video,
            window.old.root,
            window.media.paused,
            window.media.hasAttribute('src'),
            window.updates - n,
          ]
        }),
        [null, null, true, false, 0],
      )
      await page.getByText('挂载').click()
      await playback.locator('.lobe-video__center-play').waitFor()
      await page.evaluate(() => {
        window.player.seek(7.6)
        window.player.toggle()
      })
      await page.getByText('Ended', { exact: true }).waitFor()
      await playback.focus()
      await press('k')
      await page.waitForFunction(() => !window.player.video.paused && window.player.video.currentTime < 2)
      await press('k')
      assert.equal(await embed.getAttribute('data-source'), 'file')
      await embed.locator('.lobe-video__center-play').waitFor()
      assert.equal(await page.locator('#Unsupported .effect video,#Unsupported .effect iframe').count(), 0)
      await page.locator('#Unsupported .effect').getByText('Unsupported video URL').waitFor()
      await page.route(/^https:\/\//, (route) => route.fulfill({ contentType: 'text/html', body: '' }))
      for (const [input, expected] of [
        [' https://youtu.be/123456789_a?t=5 ', 'https://www.youtube-nocookie.com/embed/123456789_a'],
        ['https://vimeo.com/123456', 'https://player.vimeo.com/video/123456?dnt=1'],
      ]) {
        await page.goto(`${url}?native&url=${encodeURIComponent(input)}`)
        const frame = embed.locator('iframe')
        assert.equal(await frame.getAttribute('src'), expected)
        assert.equal(await frame.getAttribute('title'), 'Orbit · 8s')
        assert.equal(await frame.getAttribute('loading'), 'lazy')
        assert.equal(await frame.getAttribute('referrerpolicy'), 'strict-origin-when-cross-origin')
        assert.equal(await frame.getAttribute('allowfullscreen'), '')
        assert.equal(await embed.locator('figcaption').textContent(), 'Orbit · 8s')
      }
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
