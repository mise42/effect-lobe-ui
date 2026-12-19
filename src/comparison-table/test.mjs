import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/comparison-table/demo.html', server.resolvedUrls.local[0]).href

async function exercise(page, side) {
  const table = page.locator(`#Highlight .${side}`)
  assert.equal(await table.locator('h3').textContent(), 'Audio formats')
  assert.deepEqual(await table.locator('th[scope=col]').allTextContents(), [
    'Feature',
    'MP3',
    'RecommendedFLAC',
    'WAV',
  ])
  assert.equal(await table.locator('tr > :nth-child(3)[data-highlighted=true]').count(), 4)
  assert.equal(await table.locator('[data-highlighted]').count(), 4)
  assert.deepEqual(
    await table.locator('svg').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label'))),
    ['No', 'Yes', 'Yes'],
  )
  assert.deepEqual(await table.locator('tbody tr:nth-child(2) td').allTextContents(), [
    'Size (KB)',
    '0',
    '1,234.57',
    '2400',
  ])
  assert.deepEqual(await table.locator('tbody tr:last-child td').allTextContents(), ['Notes', '-', '-', '-'])
  const custom = page.locator(`#Custom .${side} .custom`)
  assert.equal(await custom.locator('h3, .lobe-tag').count(), 0)
  assert.equal(await custom.locator('.settings th[data-highlighted] em').textContent(), 'Default')
  assert.equal(await custom.locator('th').first().textContent(), 'Setting')
  assert.equal(await custom.locator('td').count(), 3)
  assert.equal(await custom.evaluate((el) => getComputedStyle(el).borderRadius), '8px')

  const selector = `#Scroll .${side} table`
  const wide = page.locator(selector)
  assert.equal(await wide.locator('[data-highlighted]').count(), 0)
  const mask = async (previous) => {
    const result = await page.waitForFunction(
      ([selector, previous]) => {
        const image = getComputedStyle(document.querySelector(selector).parentElement).maskImage
        return image !== previous && image
      },
      [selector, previous],
    )
    return result.jsonValue()
  }
  const right = await mask('none')
  await wide.evaluate((el) => (el.parentElement.scrollLeft = 48))
  const both = await mask(right)
  assert.match(both, /36px/)
  await wide.evaluate((el) => (el.parentElement.scrollLeft = el.scrollWidth))
  const left = await mask(both)
  assert.notEqual(left, right)
  assert.match(left, /36px/)
  await wide.evaluate((el) => (el.parentElement.style.width = '900px'))
  assert.equal(await mask(left), 'none')
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(6000)
      const errors = [],
        requests = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(url + '?native')
      await exercise(page, 'effect')
      assert(!requests.some((path) => /react|reference/i.test(path)))
      await page.goto(url)
      await exercise(page, 'reference')
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.locator('#theme').click()
        const colors = (side) =>
          page.locator(`#Highlight .${side} :is(h3, th, .lobe-tag, svg, td)`).evaluateAll((nodes) =>
            nodes.map((node) => {
              const { color, backgroundColor, fontSize } = getComputedStyle(node)
              return [color, backgroundColor, fontSize]
            }),
          )
        assert.deepEqual(await colors('effect'), await colors('reference'))
      }
      assert.deepEqual(errors, [])
      console.log(`${engine.name()}: ComparisonTable passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
