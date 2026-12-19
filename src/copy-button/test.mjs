import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = new URL('/src/copy-button/demo.html', server.resolvedUrls.local[0]).href
  await page.goto(url)
  await page.locator('.reference button').first().waitFor()
  await page.goto(url + '?native')
  const button = page.locator('.effect button').first()
  const state = (name) => page.locator(`.effect button:not(:disabled)[data-copy-state=${name}]`).waitFor()
  await state('idle')
  assert(await page.locator('.effect button').last().isDisabled())
  await page.evaluate(() => {
    window.writes = []
    navigator.clipboard.writeText = (text) =>
      new Promise((resolve, reject) => {
        window.writes.push(text)
        window.finish = resolve
        window.fail = () => reject(new Error('denied'))
      })
    document.execCommand = (command) => {
      window.fallback = [command, document.activeElement.value]
      return false
    }
  })
  await button.press('Enter')
  await state('pending')
  await page.keyboard.press('Space')
  assert.deepEqual(await page.evaluate(() => window.writes), ['Hello, 世界!'])
  assert(await button.evaluate((b) => b === document.activeElement))
  await page.locator('#theme').focus()
  await page.evaluate(() => window.fail())
  await state('failed')
  assert.deepEqual(await page.evaluate(() => window.fallback), ['copy', 'Hello, 世界!'])
  assert.equal(await page.locator('output').textContent(), 'Copy failed')
  assert.equal(await page.locator('textarea').count(), 0)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'theme')
  await state('idle')
  await button.click()
  await page.evaluate(() => window.finish())
  await state('copied')
  assert.equal(await page.locator('output').textContent(), 'Copied')
  await state('idle')
  assert.equal(await button.getAttribute('aria-label'), 'Copy')
  await button.click()
  await page.evaluate(() => {
    document.execCommand = () => {
      throw new Error('blocked')
    }
    window.fail()
  })
  await state('failed')
  assert.equal(await page.locator('textarea').count(), 0)
  await button.click()
  // The previous failure's reset must not clear a newer write still in progress.
  await state('pending')
  await page.waitForTimeout(2100)
  assert.equal(await button.getAttribute('data-copy-state'), 'pending')
  await page.evaluate(() => {
    document.execCommand = () => true
    window.fail()
  })
  await state('copied')
  assert(await button.evaluate((b) => b === document.activeElement))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
