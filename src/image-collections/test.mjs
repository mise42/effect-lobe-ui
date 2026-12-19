import assert from 'node:assert/strict'
import { Effect, Schema } from 'effect'
import { Html } from 'effect/ui/html'
import { Locator, Play, TestHost } from 'effect/ui/testing'
import { ImageSelect } from 'effect-lobe-ui'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

// The parent receives the request but deliberately keeps its previous value.
const Controlled = Html.component({ name: 'Controlled', model: Schema.String, message: Schema.String }).make({
  init: () => '',
  update: (_, value) => value,
  view: (h, requested) =>
    h.div(
      ImageSelect(h, {
        props: {
          options: ['a', 'b'].map((value) => ({ value, label: value, img: `${value}.png` })),
          value: 'a',
          defaultValue: 'b',
        },
        onEmit: { Picked: ({ value }) => value },
      }),
      h.output(requested),
    ),
})
await Effect.gen(function* () {
  const play = yield* Play.make(Controlled, {})
  yield* play.click(Locator.attr('aria-label', 'b'))
  yield* play.expect(Locator.tag('output')).toHaveText('b')
  yield* play.expect(Locator.attr('aria-label', 'a')).toHaveAttribute('aria-checked', 'true')
}).pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.runPromise)

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/image-collections/demo.html'
const executablePath =
  process.env.CHROME_PATH
async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1240 } })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0])
    await page.locator('a[href="src/image-collections/demo.html"]').first().waitFor({ state: 'attached' })
    await page.goto(url)
    await page.locator('#ImageSelect .reference img').first().waitFor()
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.locator('#theme').click()
      for (const id of ['ImageGrid', 'ImageGallery', 'ImageSelect', 'Below', 'PreviewGroup']) {
        const sizes = (side) =>
          page
            .locator(`#${id} .${side} img`)
            .evaluateAll((images) => images.map((img) => [img.offsetWidth, img.offsetHeight]))
        const native = await sizes('effect'),
          reference = await sizes('reference')
        assert.equal(native.length, reference.length)
        assert(
          native.every(
            ([w, h], i) => Math.abs(w - reference[i][0]) <= 2 && Math.abs(h - reference[i][1]) <= 2,
          ),
          JSON.stringify({ id, native, reference }),
        )
      }
    }
    await page.goto(url + '?native')
    const grid = page.locator('#ImageGrid .effect')
    const opener = grid.getByRole('button', { name: '预览图片 晨光中的山峰' })
    await opener.focus()
    assert.equal(await page.locator('.reference > *').count(), 0)
    assert.equal(await grid.locator('figure').count(), 3)
    assert.equal(await grid.locator('a').getAttribute('href'), 'https://example.org')
    assert.equal(await grid.locator('a').getAttribute('rel'), 'noopener noreferrer')
    assert.equal(await page.locator('#Below button').count(), 0)
    const press = (key) => page.keyboard.press(key)
    await press('Enter')
    const dialog = page.getByRole('dialog')
    await dialog.getByText('晨光中的山峰 1 / 2').waitFor()
    await press('ArrowRight')
    await dialog.getByText('山谷 2 / 2').waitFor()
    assert(await dialog.getByText('下一张').isDisabled())
    await press('Escape')
    await dialog.waitFor({ state: 'detached' })
    await page.waitForFunction((el) => document.activeElement === el, await opener.elementHandle())
    const galleryOpener = page.locator('#ImageGallery button').nth(3)
    await galleryOpener.click()
    await dialog.getByText('暮色 4 / 6').waitFor()
    await dialog.getByText('上一张').click()
    await dialog.getByText('山谷 3 / 6').waitFor()
    await page.mouse.move(800, 500)
    await page.mouse.down()
    await page.mouse.move(600, 500, { steps: 10 })
    await page.mouse.up()
    await dialog.getByText('暮色 4 / 6').waitFor()
    assert.equal(
      await dialog.locator('a').getAttribute('href'),
      await dialog.locator('img').getAttribute('src'),
    )
    await press('Escape')
    await dialog.waitFor({ state: 'detached' })
    await galleryOpener.and(page.locator(':focus')).waitFor()
    const group = page.locator('#PreviewGroup .effect')
    assert.equal(await group.locator('button').count(), 2)
    const last = group.getByRole('button', { name: '预览图片 山谷' })
    const thumb = last.locator('img')
    assert.deepEqual(await thumb.evaluate((el) => [el.clientHeight, getComputedStyle(el).objectFit]), [
      96,
      'contain',
    ])
    assert.equal(
      await thumb.evaluate((el) => el.clientWidth),
      await group
        .locator('small')
        .last()
        .evaluate((el) => el.parentElement.clientWidth),
    )
    await last.focus()
    await press('Enter')
    await dialog.getByText('山谷 2 / 2').waitFor()
    assert.equal(
      await dialog.locator('img').getAttribute('src'),
      (await thumb.getAttribute('src')) + '#original',
    )
    await press('ArrowLeft')
    await dialog.getByText('朝霞 1 / 2').waitFor()
    assert.equal(
      await dialog.locator('a').getAttribute('href'),
      await group.locator('img').first().getAttribute('src'),
    )
    await press('Escape')
    await last.and(page.locator(':focus')).waitFor()
    const radios = page.getByRole('radio')
    assert(await radios.first().isChecked())
    await radios.first().focus()
    await press('ArrowRight')
    await page.getByRole('radio', { name: '薄雾', checked: true }).waitFor()
    await radios.first().click()
    assert(await radios.first().isChecked())
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    await check(engine)
    console.log(engine.name(), 'image collections passed')
  }
} finally {
  await server.close()
}
