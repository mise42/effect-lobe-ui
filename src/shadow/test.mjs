import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/shadow/demo.html?native', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function check(page) {
  page.setDefaultTimeout(4000)
  await page.goto(url)
  const vertical = page.getByRole('region', { name: '纵向' })
  const horizontal = page.getByRole('region', { name: '横向' })
  const edge = async (root, name) => {
    const attribute = `data-${name}-scroll`
    await root.and(page.locator(`[${attribute}="true"]`)).waitFor()
    assert.deepEqual(
      await root.evaluate((el) => el.getAttributeNames().filter((a) => a.endsWith('-scroll'))),
      [attribute],
    )
    assert.notEqual(await root.evaluate((el) => getComputedStyle(el).maskImage), 'none')
  }
  await edge(vertical, 'bottom')
  await page.getByText('渐隐：下 · 变化 1 次').waitFor()
  await vertical.evaluate((el) => {
    el.scrollTop = 8
    el.dispatchEvent(new Event('scroll'))
  })
  assert.equal(await vertical.getAttribute('data-bottom-scroll'), 'true')
  await edge(vertical, 'bottom')
  await vertical.evaluate((el) => (el.scrollTop = 9))
  await edge(vertical, 'top-bottom')
  await page.getByText('渐隐：上、下 · 变化 2 次').waitFor()
  await vertical.focus()
  await vertical.press('End')
  await edge(vertical, 'top')
  await page.getByText('渐隐：上 · 变化 3 次').waitFor()
  assert(await vertical.evaluate((el) => el === document.activeElement))
  await vertical.evaluate((el) => (el.style.height = '900px'))
  await page.getByText('渐隐：无 · 变化 4 次').waitFor()
  assert.equal(await vertical.evaluate((el) => getComputedStyle(el).maskImage), 'none')
  await vertical.evaluate((el) => el.style.removeProperty('height'))
  await edge(vertical, 'bottom')
  await edge(horizontal, 'right')
  assert.equal(
    await horizontal.evaluate((el) => getComputedStyle(el).getPropertyValue('--scroll-shadow-size')),
    '24%',
  )
  assert.equal(await horizontal.evaluate((el) => getComputedStyle(el).scrollbarWidth), 'none')
  await horizontal.evaluate((el) => (el.scrollLeft = 1))
  await edge(horizontal, 'left-right')
  await horizontal.evaluate((el) => (el.scrollLeft = el.scrollWidth))
  await edge(horizontal, 'left')
  await horizontal.evaluate((el) => el.replaceChildren())
  await page.locator('[data-left-scroll]').waitFor({ state: 'detached' })
  const scroll = page.locator('.lobe-scroll-shadow')
  await edge(scroll.nth(2), 'top-bottom')
  for (const i of [3, 4])
    assert.equal(await scroll.nth(i).evaluate((el) => getComputedStyle(el).maskImage), 'none')
  await page.locator('#theme').click()
  const masks = await page
    .locator('.lobe-mask-shadow')
    .evaluateAll((nodes) => nodes.map((el) => [el.dataset.position, getComputedStyle(el).maskImage]))
  assert.deepEqual(
    masks.map(([side]) => side),
    ['bottom', 'top', 'left', 'right'],
  )
  assert.equal(new Set(masks.map(([, image]) => image)).size, 4)
  for (const [side, image] of masks) assert(image.includes(side === 'bottom' ? '60%' : '40%'), image)
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      await check(await browser.newPage())
      console.log(`${engine.name()}: ScrollShadow and MaskShadow passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
