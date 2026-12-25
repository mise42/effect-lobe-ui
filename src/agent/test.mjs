import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/agent/demo.html', server.resolvedUrls.local[0]).href

const settle = (page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    const transitions = document.getAnimations().filter((a) => a instanceof CSSTransition)
    const done = Promise.all(transitions.map((a) => a.finished.catch(() => {})))
    await Promise.race([done, new Promise((resolve) => setTimeout(resolve, 2000))])
  })

// The parts LobeChat styles itself, read from both columns in the same order.
async function appearance(page, side) {
  return page.locator(`#matrix .${side}`).evaluateAll((cells) =>
    cells.flatMap((cell) =>
      [
        ...cell.querySelectorAll(
          '.lobe-agent-status, .ref-agent-status, .lobe-agent-thinking__status, .ref-agent-thinking__status, .lobe-agent-thinking__latest, .ref-agent-thinking__latest, .lobe-agent-thinking__scroll, .ref-agent-thinking__scroll, .lobe-agent-tool__title, .ref-agent-tool__title, .lobe-agent-tool__label, .ref-agent-tool__label, .lobe-agent-tool__keyword, .ref-agent-tool__keyword, .lobe-agent-tool__time, .ref-agent-tool__time, .lobe-agent-tool__block, .ref-agent-tool__block, .lobe-agent-tool__block-head, .ref-agent-tool__block-head, .lobe-agent-tool__arg-key, .ref-agent-tool__arg-key, .lobe-agent-tool__arg-label, .ref-agent-tool__arg-label, .lobe-agent-tool__arg-text, .ref-agent-tool__arg-text, .lobe-agent-tool__note, .ref-agent-tool__note, .lobe-accordion__trigger',
        ),
      ].map((node) => {
        const s = getComputedStyle(node)
        const r = node.getBoundingClientRect()
        const name = [...node.classList].find((c) => /^(lobe|ref)-(agent|accordion)/.test(c))?.replace(/^ref-/, 'lobe-')
        return [
          name,
          s.color,
          s.backgroundColor,
          s.fontSize,
          s.fontWeight,
          s.fontFamily.split(',')[0],
          s.borderTopWidth,
          s.borderRadius,
          s.paddingLeft,
          s.paddingTop,
          s.whiteSpace,
          Math.round(r.height),
          // A running row's timer reads differently on each side, and its title shares the width.
          node.closest('[data-status="running"]') ? null : Math.round(r.width),
        ]
      }),
    ),
  )
}

async function behave(page, side, native) {
  const cell = (id) => page.locator(`#${id} .${side}`)
  const p = side === 'reference' ? 'ref' : 'lobe'

  // Thinking: the fold toggles, the duration shows, retry reaches the parent.
  const thinking = cell('thinking')
  const folds = thinking.locator(`.${p}-agent-thinking`)
  await folds.nth(0).getByText('Deep thinking...').waitFor()
  await folds.nth(0).locator(`.${p}-agent-thinking__scroll`).waitFor()
  const timed = folds.nth(1)
  await timed.getByText('Deeply thought (in 3.2 seconds)').waitFor()
  assert.equal(await timed.locator(`.${p}-agent-thinking__scroll`).count(), 0)
  await timed.locator('.lobe-accordion__trigger').click()
  await timed.getByText('so I will plan the north trail').waitFor()
  assert.equal(await timed.locator('.lobe-accordion__trigger').getAttribute('aria-expanded'), 'true')
  await timed.locator('.lobe-accordion__trigger').click()
  await timed.locator(`.${p}-agent-thinking__scroll`).waitFor({ state: 'detached' })
  assert.equal(await folds.nth(3).locator('.lobe-loading-skeleton, .ant-skeleton, [class*="skeleton"]').count() > 0, true)
  await folds.nth(4).getByRole('button', { name: 'Retry' }).click()
  await thinking.locator('output').filter({ hasText: 'retry × 1' }).waitFor()

  // ToolCall: open rows show their arguments and result; closed rows open on click.
  const tools = cell('tools')
  const rows = tools.locator(`.${p}-agent-tool`)
  const search = rows.nth(2)
  await search.locator(`.${p}-agent-tool__keyword`).filter({ hasText: 'trail conditions north ridge' }).waitFor()
  await search.locator(`.${p}-agent-tool__arg-label`).filter({ hasText: 'region' }).waitFor()
  await search.locator(`.${p}-agent-tool__code`).filter({ hasText: '"north": "open"' }).waitFor()
  const shell = rows.nth(1)
  await shell.locator(`.${p}-agent-tool__keyword`).filter({ hasText: 'gpx export --trail north' }).waitFor()
  await shell.locator(`.${p}-agent-tool__time`).waitFor()
  assert.equal(await shell.locator(`.${p}-agent-tool__block`).count(), 0)
  await shell.locator('.lobe-accordion__trigger').click()
  await shell.locator(`.${p}-agent-tool__arg-label`).filter({ hasText: 'timeout' }).waitFor()
  // Streaming arguments are cut off: the partial values still show.
  const fetch = rows.nth(0)
  await fetch.locator(`.${p}-agent-tool__keyword`).filter({ hasText: 'weather.example.org' }).waitFor()
  await fetch.locator(`.${p}-agent-tool__arg-text`).filter({ hasText: 'met' }).waitFor()
  await rows.nth(3).getByText('Request failed with status 503').first().waitFor()
  // Word wrap toggles in place.
  const wrap = search.locator(`.${p}-agent-tool__block-head button`)
  const white = () => search.locator(`.${p}-agent-tool__arg-text`).first().evaluate((n) => getComputedStyle(n).whiteSpace)
  assert.equal(await white(), 'nowrap')
  await wrap.click()
  assert.equal(await white(), 'pre-wrap')
  await wrap.click()
  assert.equal(await white(), 'nowrap')
  // Hover actions: debug and delete.
  await search.locator('.lobe-accordion__header').hover()
  await search.locator('.lobe-accordion__action button').nth(0).click()
  await search.locator('xpath=..').locator('output').filter({ hasText: 'debug on' }).waitFor()
  await search.locator('.lobe-accordion__header').hover()
  await search.locator('.lobe-accordion__action button').nth(1).click()
  await search.locator('xpath=..').locator('output').filter({ hasText: 'delete' }).waitFor()

  // Approval and the calls that did not run.
  const intervention = cell('intervention')
  const pending = intervention.locator(`.${p}-agent-tool`).nth(0)
  await pending.getByText('This tool call needs your approval').waitFor()
  await pending.getByRole('button', { name: 'Approve' }).click()
  await pending.locator('xpath=..').locator('output').filter({ hasText: 'approve' }).waitFor()
  await pending.getByRole('button', { name: 'Reject' }).click()
  await pending.locator('xpath=..').locator('output').filter({ hasText: 'reject' }).waitFor()
  await intervention.getByText('This tool call was rejected: Use the cached forecast instead').waitFor()
  await intervention.getByText('You skipped this step').waitFor()
  await intervention.getByText('You canceled this tool call').waitFor()

  if (!native) return
  // Native-only: status icons are named, the debug panel lists the raw call, and a custom view
  // switches with the arguments.
  await search.getByRole('tab', { name: 'Function call' }).click()
  await search.locator(`.${p}-agent-tool__debug .lobe-agent-tool__code`).filter({ hasText: '"apiName": "search_trails"' }).waitFor()
  await search.getByRole('button', { name: 'Debug off' }).click({ force: true })
  await search.locator(`.${p}-agent-tool__debug`).waitFor({ state: 'detached' })
  assert.equal(await search.getByRole('img', { name: 'Done' }).count(), 1)
  assert.equal(await rows.nth(3).getByRole('img', { name: 'Failed' }).count(), 1)
  assert.equal(await pending.getByRole('img', { name: 'Waiting for approval' }).count(), 1)
  assert.equal(await shell.getByRole('status').filter({ hasText: 'Running' }).count(), 1)

  const custom = page.locator('#custom .lobe-agent-tool')
  await custom.locator('.trail-card').waitFor()
  await custom.locator('.lobe-accordion__header').hover()
  await custom.getByRole('button', { name: 'View arguments' }).click()
  await custom.locator(`.${p}-agent-tool__arg-label`).filter({ hasText: 'query' }).waitFor()
  assert.equal(await custom.locator('.trail-card').count(), 0)
  await custom.locator('.lobe-accordion__header').hover()
  await custom.getByRole('button', { name: 'View tool UI' }).click()
  await custom.locator('.trail-card').waitFor()
  await custom.getByText('Search trails').waitFor()
  const fold = page.locator('#custom .lobe-agent-thinking')
  await fold.locator('.lobe-accordion__trigger').click()
  await fold.getByText('Compare both trails').waitFor()
}

// Reasoning keeps following its end while streamed into, until the reader scrolls up.
async function follow(page) {
  const scroll = page.locator('#thinking .effect .lobe-agent-thinking__scroll').first()
  const gap = () => scroll.evaluate((n) => n.scrollHeight - n.scrollTop - n.clientHeight)
  const grow = () =>
    scroll.evaluate((n) => {
      const p = document.createElement('p')
      p.textContent = 'More reasoning. '.repeat(40)
      n.querySelector('article, div')?.append(p)
    })
  for (let i = 0; i < 6; i++) await grow()
  await page.waitForFunction((n) => n.scrollHeight > n.clientHeight + 200, await scroll.elementHandle())
  await page.waitForFunction((n) => n.scrollHeight - n.scrollTop - n.clientHeight < 2, await scroll.elementHandle())
  await scroll.evaluate((n) => n.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(50)
  await grow()
  await page.waitForTimeout(50)
  assert.ok((await gap()) > 120)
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
        await page.locator('#tools .effect .lobe-agent-tool').first().waitFor()
        if (native) assert.equal(await page.locator('.reference > *').count(), 0)
        else {
          await page.locator('#tools .reference .ref-agent-tool').first().waitFor()
          let light
          for (const theme of ['light', 'dark']) {
            if (theme === 'dark') await page.click('#theme')
            await settle(page)
            const effect = await appearance(page, 'effect')
            assert.ok(effect.length >= 60)
            assert.deepEqual(effect, await appearance(page, 'reference'))
            if (theme === 'light') light = effect
            else assert.notDeepEqual(effect, light)
            if (engine === chromium)
              await page.screenshot({ path: `test-results/screenshots/agent/${theme}.png`, fullPage: true })
          }
          await page.click('#theme')
        }
        for (const side of native ? ['effect'] : ['reference', 'effect']) await behave(page, side, native)
        if (native) await follow(page)
        assert.deepEqual(errors, [])
        await page.close()
      }
      console.log(`${engine.name()}: agent steps comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
