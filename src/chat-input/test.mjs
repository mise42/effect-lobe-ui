import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/chat-input/demo.html', server.resolvedUrls.local[0]).href

const settle = (page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    const transitions = document.getAnimations().filter((a) => a instanceof CSSTransition)
    const done = Promise.all(transitions.map((a) => a.finished.catch(() => {})))
    await Promise.race([done, new Promise((resolve) => setTimeout(resolve, 2000))])
  })

async function appearance(page, side) {
  return page.locator(`#matrix .${side}`).evaluateAll((cells) =>
    cells.flatMap((cell) =>
      [
        ...cell.querySelectorAll(
          '.lobe-chat-chat-header, .lobe-chat-chat-header__title-text, .lobe-chat-chat-header__desc, .lobe-chat-chat-input-action-bar, .lobe-chat-chat-send-button__hint, .lobe-chat-chat-input-area__content, .lobe-chat-back-bottom',
        ),
      ].map((node) => {
        const s = getComputedStyle(node)
        const r = node.getBoundingClientRect()
        return [
          node.className.match(/lobe-chat-[\w-]+/g).at(-1),
          s.color,
          s.backgroundColor,
          s.fontSize,
          s.fontWeight,
          s.borderRadius,
          s.paddingLeft,
          Math.round(r.height),
          s.opacity,
        ]
      }),
    ),
  )
}

async function scrollTo(scroller, top) {
  await scroller.evaluate((n, top) => n.scrollTo({ top, behavior: 'instant' }), top)
}

async function behave(page, side, native) {
  const cell = (id) => page.locator(`#${id} .${side}`)

  const header = cell('header')
  await header.getByRole('button').first().click()
  await header.locator('output').filter({ hasText: 'back × 1' }).waitFor()

  // Enter sends, Shift+Enter starts a line, and a reply in progress blocks sending.
  const panel = cell('panel')
  const area = panel.locator('textarea')
  await area.fill('First line')
  await area.press('Shift+Enter')
  await area.pressSequentially('second')
  assert.equal(await area.inputValue(), 'First line\nsecond')
  await area.press('Enter')
  await panel.locator('output').filter({ hasText: 'First line\nsecond' }).waitFor()
  assert.equal(await area.inputValue(), '')
  const stop = panel.getByRole('button', { name: 'Stop' })
  await stop.waitFor()
  await area.fill('Queued')
  await area.press('Enter')
  assert.equal(await area.inputValue(), 'Queued\n')
  await stop.click()
  await panel.getByRole('button', { name: 'Send', exact: true }).click()
  await panel.locator('output').filter({ hasText: /\| Queued/ }).waitFor()
  assert.ok((await panel.locator('[data-placement="bottom"]').count()) >= 1)

  // Sending from the expanded area collapses it.
  const expand = cell('expand')
  assert.equal(await expand.locator('div.lobe-chat-chat-input-area[data-expand]').count(), 1)
  await expand.locator('textarea').fill('Collapse me')
  await expand.locator('textarea').press('Enter')
  await expand.locator('output').filter({ hasText: 'Collapse me' }).waitFor()
  await expand.locator('div.lobe-chat-chat-input-area[data-expand]').waitFor({ state: 'detached' })
  assert.equal(await expand.getByRole('button', { name: 'Expand' }).count(), 1)

  const send = cell('send')
  await send.getByRole('button', { name: 'Send', exact: true }).click()
  await send.locator('output').filter({ hasText: 'send' }).waitFor()
  await send.getByRole('button', { name: 'Stop' }).click()
  await send.locator('output').filter({ hasText: 'stop' }).waitFor()

  // BackBottom shows once the list is scrolled up past the threshold and returns to the end.
  const back = cell('back')
  const scroller = back.locator('.scroller')
  const button = back.getByRole('button', { name: 'Back to bottom' })
  const opacity = () => button.evaluate((n) => getComputedStyle(n).opacity)
  await settle(page)
  assert.equal(await opacity(), '0')
  await scrollTo(scroller, 120)
  await page.waitForFunction((n) => getComputedStyle(n).opacity === '1', await button.elementHandle())
  await button.click()
  await back.locator('output').filter({ hasText: 'clicked × 1' }).waitFor()
  await page.waitForFunction(
    (n) => Math.abs(n.scrollTop + n.clientHeight - n.scrollHeight) < 2,
    await scroller.elementHandle(),
  )
  await page.waitForFunction((n) => getComputedStyle(n).opacity === '0', await button.elementHandle())

  if (!native) return
  // A hidden BackBottom leaves the tab order; a shown one joins it.
  assert.equal(await button.getAttribute('tabindex'), '-1')
  await scrollTo(scroller, 0)
  await scrollTo(scroller, 60)
  await page.waitForFunction((n) => n.tabIndex === 0, await button.elementHandle())
  // Enter that confirms an input method's text does not send.
  await panel.getByRole('button', { name: 'Stop' }).click()
  await area.fill('拼音')
  await area.evaluate((n) =>
    n.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })),
  )
  assert.equal(await area.inputValue(), '拼音')
  assert.doesNotMatch(await panel.locator('output').innerText(), /拼音/)
  await area.press('Enter')
  await panel.locator('output').filter({ hasText: /拼音/ }).waitFor()
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
        page.setDefaultTimeout(10000)
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url())) errors.push(r.url())
        })
        await page.goto(url + (native ? '?native' : ''), { waitUntil: 'networkidle' })
        await page.locator('#panel .effect textarea').waitFor()
        if (native) assert.equal(await page.locator('.reference > *').count(), 0)
        else {
          await page.locator('#panel .reference textarea').waitFor()
          let light
          for (const theme of ['light', 'dark']) {
            if (theme === 'dark') await page.click('#theme')
            await settle(page)
            const effect = await appearance(page, 'effect')
            assert.ok(effect.length >= 10)
            assert.deepEqual(effect, await appearance(page, 'reference'))
            if (theme === 'light') light = effect
            else assert.notDeepEqual(effect, light)
            if (engine === chromium)
              await page.screenshot({ path: `test-results/screenshots/chat-input/${theme}.png`, fullPage: true })
          }
        }
        for (const side of native ? ['effect'] : ['reference', 'effect']) await behave(page, side, native)
        assert.deepEqual(errors, [])
        await page.close()
      }
      console.log(`${engine.name()}: chat input comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
