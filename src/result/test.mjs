import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const slug = 'result'

async function check(page, native) {
  const results = page.locator('.effect section')
  assert.deepEqual(await results.evaluateAll((nodes) => nodes.map((n) => n.dataset.status)), [
    'info',
    'success',
    'warning',
    'error',
    'info',
  ])
  assert.deepEqual(await results.locator('h3').allTextContents(), [
    '已准备就绪',
    '已完成',
    '请检查输入',
    '未完成',
    '收藏夹',
  ])
  assert.deepEqual(await results.locator('p').allTextContents(), ['可以开始下一步。'])
  const marks = (side) =>
    page.locator(`.${side} section > div:first-child`).evaluateAll((nodes) =>
      nodes.map((n) => {
        const style = getComputedStyle(n)
        return [
          style.color,
          style.backgroundColor,
          style.width,
          style.height,
          n.querySelector('svg')?.getAttribute('stroke-width'),
          ...Array.from(n.querySelectorAll('path'), (p) => p.getAttribute('d')),
        ]
      }),
    )
  const icons = await marks('effect')
  assert.deepEqual(
    icons.map((i) => i[4]),
    ['2', '2.5', '2', '2.5', undefined],
  )
  assert.equal(new Set(icons.slice(0, 4).map((i) => i[0])).size, 4)
  if (!native) assert.deepEqual(icons, await marks('reference'))
  assert.equal(await results.last().locator('small:last-child').textContent(), '共 3 项')
  await page.locator('#theme').focus()
  await page.keyboard.press('Tab')
  if (!native) await page.keyboard.press('Tab')
  assert.equal(await results.last().locator('a:focus').count(), 1)
  return icons
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      for (const native of [false, true]) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } })
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url()))
            errors.push(r.url())
        })
        await page.goto(
          new URL(`/src/${slug}/demo.html${native ? '?native' : ''}`, server.resolvedUrls.local[0]).href,
          { waitUntil: 'networkidle' },
        )
        assert.deepEqual(errors, [])
        assert.equal((await page.locator('.reference > *').count()) === 0, native)
        let light
        for (const theme of ['light', 'dark']) {
          if (theme === 'dark') await page.click('#theme')
          const colors = await check(page, native)
          if (theme === 'light') light = colors
          else assert.notDeepEqual(colors, light)
          if (!native && engine === chromium)
            await page.screenshot({ path: `test-results/screenshots/${slug}/${theme}.png`, fullPage: true })
        }
        await page.close()
      }
      console.log(`${engine.name()}: ${slug} comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
