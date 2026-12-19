import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

assert.match(readFileSync('dist/index.html', 'utf8'), /src\/markdown\/demo.html/)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = server.resolvedUrls.local[0] + 'src/markdown/demo.html'
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1180, height: 960 } })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(url + '?native')
      const root = page.locator('.effect .lobe-markdown')
      await root.waitFor()
      assert.equal(await page.locator('.reference *').count(), 0)
      const scripts = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))
      assert.doesNotMatch(scripts.join('\n'), /\/assets\/(reference|react)-/)
      const link = root.locator('a')
      assert.equal(await link.getAttribute('href'), 'https://example.org/route')
      assert.equal(await link.getAttribute('title'), '地图')
      assert.equal(await link.getAttribute('target'), '_blank')
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer')
      await page.locator('#theme').focus()
      await page.keyboard.press('Tab')
      assert.ok(await link.evaluate((a) => a === document.activeElement))
      assert.equal(await root.locator('ol').getAttribute('start'), '3')
      assert.equal(await root.locator('ol > li').count(), 2)
      assert.equal(await root.locator('ol ul li').textContent(), '补充饮水')
      assert.deepEqual(
        await root.locator('input:disabled').evaluateAll((nodes) => nodes.map((n) => n.checked)),
        [true, false],
      )
      assert.equal(await root.locator('td').last().textContent(), '3 km')
      const stream = page.locator('#stream .lobe-markdown')
      const next = page.locator('#stream button')
      const fade = stream.locator('.el-markdown-fade')
      assert.equal(await root.locator('.el-markdown-fade').count(), 0)
      await stream.evaluate((node) => {
        window.fades = []
        node.addEventListener('animationstart', (event) => {
          if (event.animationName === 'el-markdown-fade') window.fades.push(event.target.textContent)
        })
      })
      await next.click()
      await page.waitForFunction(() => window.fades.length === 1)
      assert.equal(await fade.textContent(), '阅读')
      await next.click()
      await stream.getByText('阅读 [指南](/gu', { exact: true }).waitFor()
      await page.waitForFunction(() => window.fades.length >= 2)
      assert.deepEqual(await page.evaluate(() => window.fades), ['阅读', ' [指南](/gu'])
      assert.equal(await stream.locator('a').count(), 0)
      await next.click()
      assert.equal(await stream.locator('a').getAttribute('href'), '/guide')
      assert.equal(await stream.locator('a').getAttribute('target'), null)
      assert.equal(await fade.count(), 0)
      const code = stream.locator('pre > code.language-ts')
      assert.equal(await code.textContent(), 'const a = "<b>"')
      await next.click()
      assert.equal(await stream.locator('strong.emphasis .el-markdown-fade').textContent(), '完成')
      assert.equal(await code.textContent(), 'const a = "<b>"\n  // **text**')
      await next.click()
      await stream.getByText(/无效/).waitFor()
      assert.equal(await stream.locator('a, img, b').count(), 1)
      assert.match(await stream.textContent(), /<b>原文<\/b> :Note\[提示\]/)
      await next.click()
      await stream.locator('p').first().waitFor({ state: 'detached' })
      assert.equal(await stream.textContent(), '')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await next.click()
      assert.equal(await fade.evaluate((node) => getComputedStyle(node).animationName), 'none')
      assert.equal(await stream.textContent(), '阅读')
      await page.emulateMedia({ reducedMotion: 'no-preference' })

      await page.goto(url)
      await page.locator('.reference h3').waitFor()
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.locator('#theme').click()
        for (const selector of ['h3', 'blockquote', 'strong']) {
          const styles = await page.locator(`#matrix .lobe-markdown ${selector}`).evaluateAll((nodes) =>
            nodes.map((node) => {
              const { fontSize, color } = getComputedStyle(node)
              return [node.textContent.trim(), fontSize, color]
            }),
          )
          assert.equal(styles.length, 2)
          assert.deepEqual(styles[0], styles[1])
        }
        if (engine === chromium) {
          await page.evaluate(() =>
            Promise.all(
              document
                .getAnimations()
                .filter((a) => a instanceof CSSTransition)
                .map((a) => a.finished),
            ),
          )
          await page.screenshot({ path: `test-results/screenshots/markdown-${theme}.png`, fullPage: true })
        }
      }
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'Markdown passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
