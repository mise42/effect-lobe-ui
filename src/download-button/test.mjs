import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      const url = new URL('/src/download-button/demo.html', server.resolvedUrls.local[0])
      await page.goto(url.href)
      await page.locator('.reference button').first().waitFor()
      await page.locator('#theme').click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
      await page.goto(`${url}?native`)
      const svg = page.getByRole('button', { name: 'Download SVG' })
      await svg.waitFor()
      assert.equal(await page.locator('.reference button').count(), 0)
      for (const name of ['已禁用', '暂无文件']) {
        assert(await page.getByRole('button', { name }).isDisabled())
      }
      await svg.focus()
      const first = page.waitForEvent('download')
      await page.keyboard.press('Enter')
      assert.equal((await first).suggestedFilename(), 'download.svg')
      await page.keyboard.press('Tab')
      assert.equal(await page.locator(':focus').getAttribute('title'), '下载文本')
      const second = page.waitForEvent('download')
      await page.keyboard.press('Space')
      const text = await second
      assert.equal(text.suggestedFilename(), 'hello.v2.txt')
      assert.equal(await readFile(await text.path(), 'utf8'), 'Hello, Effect!')
      console.log(`${engine.name()}: DownloadButton OK`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
