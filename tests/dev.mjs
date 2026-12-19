// Run with node tests/dev.mjs. Edit a disposable checkout, never a contributor's working files.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { appendFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { Effect, Layer } from 'effect'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { values } from '../components.mjs'
import { launch } from '../demo/launch.ts'

// A replacement must wait for every old row's asynchronous finalizer.
const live = new Set()
const ready = Promise.withResolvers()
const layers = ['first', 'last'].map((id) =>
  Layer.effectDiscard(
    Effect.acquireRelease(
      Effect.sync(() => {
        live.add(id)
        if (live.size === 2) ready.resolve()
      }),
      () =>
        Effect.promise(async () => {
          await delay(10)
          live.delete(id)
        }),
    ),
  ),
)
const registered = Promise.withResolvers()
launch({ dispose: registered.resolve }, layers)
await ready.promise
const dispose = await registered.promise
await dispose()
assert.equal(live.size, 0)

const root = process.cwd()
const scratch = resolve('.dev-fixtures')
await mkdir(scratch, { recursive: true })
const workspace = await mkdtemp(`${scratch}/dev-`)
let server, browser
try {
  for (const file of [
    'src',
    'demo',
    'components.mjs',
    'index.html',
    'package.json',
    'vite.config.mjs',
    'vite.dev.mjs',
  ])
    await cp(file, `${workspace}/${file}`, { recursive: true })
  process.chdir(workspace)
  let starts = 0
  server = await createServer({
    configFile: 'vite.dev.mjs',
    plugins: [
      {
        name: 'count-starts',
        configureServer() {
          starts++
        },
      },
    ],
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, fs: { allow: [workspace, resolve(root, 'node_modules')] } },
  })
  await server.listen()
  const executablePath =
    process.env.CHROME_PATH
  browser = await chromium.launch({ executablePath })
  const context = await browser.newContext({ baseURL: server.resolvedUrls.local[0] })
  const errors = []
  context.on('weberror', (event) => errors.push(event.error().message))
  const compare = await browser.newPage({ baseURL: server.resolvedUrls.local[0] })
  compare.on('pageerror', (error) => errors.push(error.message))
  await compare.goto('/src/slider/demo.html')
  const reference = compare.locator('#Step .reference input')
  await reference.press('ArrowRight')
  await compare.getByText('Committed: 0.25 (1)').waitFor()
  const referenceNode = await reference.elementHandle()
  context.on('request', (request) => {
    if (/react\b|stylexjs|\/lib\/|@lobehub\/ui\/es\/(?!.*\.css)/i.test(request.url()))
      errors.push(request.url())
  })
  const page = await context.newPage()
  await page.goto('/src/controls/demo.html?native')
  const row = page.locator('#loading .effect')
  await row.locator('form').waitFor()
  const origin = await page.evaluate(() => performance.timeOrigin)
  assert.deepEqual(await page.evaluate(async () => Object.keys(await import('/src/index.ts')).sort()), values)
  await page.click('#theme')
  await row.getByText('切换加载').click()
  await appendFile('src/controls/style.css', '\n:root { --hmr-probe: ready }')
  await page.waitForFunction(
    () => getComputedStyle(document.documentElement).getPropertyValue('--hmr-probe').trim() === 'ready',
  )
  assert(await row.locator('button[type=submit]').isEnabled())

  const slider = await context.newPage()
  await slider.goto('/src/slider/demo.html?native')
  const step = slider.locator('#Step .effect input')
  await step.press('ArrowRight')
  await slider.getByText('Committed: 0.25 (1)').waitFor()
  const sliderOrigin = await slider.evaluate(() => performance.timeOrigin)
  const fallback = await context.newPage()
  await fallback.goto('/src/rate/demo.html?native')
  await fallback.locator('#Whole .effect [role=slider]').waitFor()
  const previous = await fallback.evaluate(() => performance.timeOrigin)
  const ts = 'src/controls/index.ts'
  const source = await readFile(ts, 'utf8')
  const edit = (value) =>
    writeFile(
      ts,
      source.replace("'data-variant': variant", `'data-hmr': '${value}', 'data-variant': variant`),
    )
  await edit('first')
  await row.locator('[data-hmr=first]').first().waitFor()
  assert(await row.locator('button[type=submit]').isDisabled())
  await fallback.waitForFunction(
    (time) => performance.timeOrigin !== time && document.querySelector('#Whole .effect [role=slider]'),
    previous,
  )
  await fallback.close()
  await page.bringToFront()
  for (const value of ['start', 'middle', 'final']) await edit(value)
  await row.locator('[data-hmr=final]').first().waitFor()
  await edit('again')
  await row.locator('[data-hmr=again]').first().waitFor()
  const recipe = 'src/controls/stylex.mjs'
  await writeFile(recipe, (await readFile(recipe, 'utf8')).replace('lobe-button ', 'lobe-button hmr-recipe '))
  await row.locator('.hmr-recipe').first().waitFor()
  assert.equal(await page.evaluate(() => performance.timeOrigin), origin)
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark')
  assert.equal(await row.locator('form').count(), 1)
  await row.getByText('切换加载').click()
  await row.locator('button[type=submit]').click()
  await row.getByText('已保存 1 次').waitFor()
  const sliderFile = 'src/slider/index.ts'
  await writeFile(
    sliderFile,
    (await readFile(sliderFile, 'utf8')).replace('effect-slider ', 'effect-slider edited '),
  )
  for (const tab of [slider, compare]) {
    await tab.locator('#Step .effect .edited').waitFor()
    assert.equal(await tab.locator('#matrix section').count(), 4)
    assert.equal(await tab.locator('.effect .edited').count(), 4)
    assert.equal(await tab.locator('#Step .effect input').inputValue(), '0')
  }
  assert.equal(await slider.evaluate(() => performance.timeOrigin), sliderOrigin)
  assert(await referenceNode.evaluate((node) => node.isConnected))
  assert.equal(await reference.inputValue(), '0.25')
  await step.press('ArrowLeft')
  await slider.getByText('Committed: -0.25 (1)').waitFor()
  assert.equal(starts, 1)
  await compare.close()
  await slider.close()

  const dir = 'src/hmr-probe'
  let originBefore = origin
  const checkSnapshot = async (expectedStarts, title, style) => {
    await page.waitForFunction(
      (time) => performance.timeOrigin !== time && document.querySelector('#loading form'),
      originBefore,
    )
    originBefore = await page.evaluate(() => performance.timeOrigin)
    assert.equal(starts, expectedStarts)
    const html = await (await fetch(server.resolvedUrls.local[0])).text()
    assert.equal(html.includes(`${dir}/demo.html`), Boolean(title))
    if (title) assert(html.includes(`>${title}</a>`))
    assert.equal(
      await page.evaluate(async () => (await import('/src/index.ts')).HmrProbe),
      title ? 42 : undefined,
    )
    assert.equal(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--probe').trim(),
      ),
      style,
    )
  }
  await mkdir(dir)
  const manifest = (title) =>
    writeFile(`${dir}/component.json`, JSON.stringify({ title, exports: ['HmrProbe'] }))
  await manifest('Probe')
  await writeFile(`${dir}/stylex.mjs`, 'export default { probe: 42 }')
  await writeFile(
    `${dir}/index.ts`,
    `import { classes } from '../../lib/styles/hmr-probe'
    export const HmrProbe = classes.probe`,
  )
  await writeFile(`${dir}/demo.html`, '<main>Probe</main>')
  await writeFile(`${dir}/test.mjs`, '')
  await writeFile(`${dir}/style.css`, ':root { --probe: added }')
  await checkSnapshot(2, 'Probe', 'added')
  await manifest('Renamed')
  await checkSnapshot(3, 'Renamed', 'added')
  await rm(`${dir}/style.css`)
  await checkSnapshot(4, 'Renamed', '')
  await rm(dir, { recursive: true })
  await checkSnapshot(5, null, '')
  assert.deepEqual(errors, [])
  assert(!existsSync('lib'))
} finally {
  await browser?.close()
  await server?.close()
  process.chdir(root)
  await rm(workspace, { recursive: true, force: true })
}
