// Run after npm run build. Exercise the compiled comparison and standalone package demo.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const out = 'test-results/screenshots/image'
mkdirSync(out, { recursive: true })
const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/image/demo.html'

async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1024 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const press = (key) => page.keyboard.press(key)
    const focused = async (locator) =>
      page.waitForFunction((el) => document.activeElement === el, await locator.elementHandle())
    const loaded = async (image) =>
      page.waitForFunction((el) => el.complete && el.naturalWidth > 0, await image.elementHandle())
    const capture = (name) =>
      engine === chromium && page.screenshot({ path: `${out}/${name}.png`, animations: 'disabled' })
    const trigger = (name) => page.getByRole('button', { name: `预览图片 ${name}` })
    const dialog = page.getByRole('dialog')
    const close = dialog.getByRole('button', { name: '关闭' })
    const save = dialog.getByRole('link', { name: '下载图片' })
    const dismiss = async (key, opener) => {
      await press(key)
      await dialog.waitFor({ state: 'detached' })
      await focused(opener)
    }

    await page.goto(url)
    const sunrise = trigger('日出')
    const reference = page.locator('#Preview .reference img')
    await loaded(reference)
    await loaded(sunrise.locator('img'))
    await trigger('远山').getByText('图片加载失败').waitFor()
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.locator('#theme').click()
      const measure = (img) =>
        img.evaluate((el) => [el.clientWidth, el.clientHeight, getComputedStyle(el).objectFit])
      assert.deepEqual(await measure(sunrise.locator('img')), await measure(reference))
      await capture(theme)
    }
    const sunriseSrc = await sunrise.locator('img').getAttribute('src')
    await sunrise.click()
    await page.getByRole('dialog', { name: '日出' }).waitFor()
    await save.waitFor()
    await focused(close)
    assert.equal(await save.getAttribute('href'), sunriseSrc)
    await capture('preview')
    await dismiss('Escape', sunrise)

    await page.goto(`${url}?native`)
    const original = trigger('暮色')
    const thumbSrc = await original.locator('img').getAttribute('src')
    assert.equal(await original.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(await page.locator('.reference > *').count(), 0)
    await original.focus()
    await press('Enter')
    await page.getByRole('dialog', { name: '暮色' }).waitFor()
    const large = dialog.locator('img[alt="暮色"]')
    await loaded(large)
    await save.waitFor()
    await focused(close)
    assert.equal(await large.getAttribute('loading'), 'eager')
    assert.equal(await large.evaluate((img) => img.naturalWidth), 1440)
    assert.notEqual(await large.getAttribute('src'), thumbSrc)
    assert.equal(await save.getAttribute('href'), await large.getAttribute('src'))
    assert.equal(await save.getAttribute('download'), '')
    assert.equal(await dialog.locator('[aria-busy=true]').count(), 0)
    await press('Tab')
    await focused(save)
    await press('Tab')
    await focused(close)
    await dismiss('Enter', original)

    const failed = trigger('远山')
    await failed.getByText('图片加载失败').waitFor()
    await failed.focus()
    await press('Space')
    await dialog.getByText('图片加载失败').waitFor()
    assert.equal(await save.count(), 0)
    await dismiss('Escape', failed)
    const restore = page.getByRole('button', { name: '恢复图片' })
    await restore.focus()
    await press('Enter')
    await loaded(failed.locator('img'))
    await failed.locator('[aria-busy=true]').waitFor({ state: 'detached' })
    await focused(page.getByRole('button', { name: '图片失效' }))
    await press('Enter')
    await failed.getByText('图片加载失败').waitFor()
    await focused(restore)
    assert.deepEqual(errors, [])
    console.log(`${engine.name()}: ImagePreview comparison, keyboard, focus and recovery passed`)
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) await check(engine)
} finally {
  await server.close()
}
