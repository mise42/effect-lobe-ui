import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/code-editor/demo.html'

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const native = page.locator('.effect')
  const [code, plain, readOnly] = ['JavaScript', 'Plain text', 'Read only'].map((name) =>
    native.getByRole('textbox', { name }),
  )
  const pre = native.locator('pre').first()
  const settle = () =>
    page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  if (browser.browserType() === chromium) {
    await page.goto(url)
    await page.locator('.reference textarea').first().waitFor()
    await page.locator('.reference code').first().waitFor()
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.click('#theme')
      await settle()
      await page.locator('#matrix').screenshot({ path: `test-results/screenshots/code-editor/${theme}.png` })
    }
  }
  await page.goto(url + '?native')
  await code.waitFor()
  assert.equal(await page.locator('.reference textarea').count(), 0)
  assert.equal(await native.getByRole('textbox').count(), 3)
  const initial = await code.inputValue()
  assert.equal(await pre.textContent(), initial)
  assert.equal(await pre.locator('.editor-keyword').count(), 2)
  assert.equal(await pre.getAttribute('aria-hidden'), 'true')
  await code.focus()
  await code.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    el.value = 'zhong'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
  })
  await settle()
  assert.equal(await code.inputValue(), 'zhong')
  assert.equal(await pre.isVisible(), false)
  assert.match(await native.innerText(), /0 edits/)
  await code.evaluate((el) => {
    el.value = '中文'
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: el.value }))
    el.dispatchEvent(new InputEvent('input', { bubbles: true }))
  })
  await settle()
  assert.equal(await pre.textContent(), '中文')
  assert.equal(await pre.isVisible(), true)
  assert.match(await native.innerText(), /1 edits/)
  await code.press('ArrowLeft')
  await code.press('Enter')
  await code.press('x')
  await settle()
  assert.equal(await code.inputValue(), '中\nx文')
  assert.equal(await pre.textContent(), '中\nx文')
  assert.equal(await code.evaluate((el) => el.selectionStart), 3)
  await code.press('Tab')
  assert(await plain.evaluate((el) => el === document.activeElement))
  const height = (await plain.boundingBox()).height
  await plain.fill('第一行\n第二行\n')
  await settle()
  assert((await plain.boundingBox()).height > height)
  await plain.press('Shift+Tab')
  assert(await code.evaluate((el) => el === document.activeElement))
  const long = 'const x = "<b>中文</b>"\n'.repeat(50)
  await code.fill(long)
  await settle()
  assert.equal(await pre.textContent(), long)
  assert.equal(await pre.locator('b').count(), 0)
  for (const top of [143, 10000, 0]) {
    await code.evaluate((el, y) => {
      el.scrollTop = y
    }, top)
    await settle()
    const actual = await code.evaluate((el) => el.scrollTop)
    assert(top === 0 ? actual === 0 : actual > 100)
    assert(Math.abs((await pre.evaluate((el) => el.scrollTop)) - actual) <= 1)
  }
  await native.getByRole('button', { name: 'Reset' }).click()
  await settle()
  assert.equal(await code.inputValue(), initial)
  assert.equal(await pre.textContent(), initial)
  assert.equal(await plain.inputValue(), '第一行\n第二行\n')
  if (browser.browserType() === chromium) {
    const session = await page.context().newCDPSession(page)
    await code.selectText()
    await session.send('Input.imeSetComposition', { text: 'nihao', selectionStart: 5, selectionEnd: 5 })
    await settle()
    assert.equal(await code.inputValue(), 'nihao')
    assert.match(await native.innerText(), /0 edits/)
    await session.send('Input.insertText', { text: '你好' })
    await settle()
    assert.equal(await pre.textContent(), '你好')
    assert.match(await native.innerText(), /1 edits/)
  }
  await readOnly.press('x')
  assert.equal(await readOnly.inputValue(), 'const answer = 42')
  assert.deepEqual(errors, [])
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    console.log(engine.name())
    const browser = await engine.launch()
    try {
      await check(browser)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
