import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const out = 'test-results/screenshots/search-bar'
mkdirSync(out, { recursive: true })
const rowIds = ['Basic', 'Variants', 'Loading']

const executablePath =
  process.env.CHROME_PATH
const browser = await chromium.launch({ executablePath })
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const url = server.resolvedUrls.local[0] + 'src/search-bar/demo.html'
const page = await browser.newPage({
  viewport: { width: 1280, height: 1200 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(4000)
const cdp = await page.context().newCDPSession(page)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

const cell = (id, side) => page.locator(`#${id} .${side}`)
const isNative = () => page.url().includes('?native')
const capture = (name) =>
  page.screenshot({
    path: `${out}/${isNative() && name !== 'native' ? 'native-' : ''}${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
const settle = () =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const waitAnimations = () =>
  page.evaluate(async () => {
    const running = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity)
    await Promise.allSettled(running.map((a) => a.finished))
  })
const blur = async () => {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.activeElement?.blur())
  await settle()
}
const focused = async (locator) =>
  locator.evaluate(
    (el) =>
      new Promise((resolve, reject) => {
        const start = performance.now()
        function check() {
          if (document.activeElement === el) return resolve(true)
          if (performance.now() - start > 1500)
            return reject(
              new Error(
                `Expected ${el.outerHTML.slice(0, 120)}, focused ${document.activeElement?.outerHTML.slice(0, 120)}`,
              ),
            )
          requestAnimationFrame(check)
        }
        check()
      }),
  )
const near = (actual, expected, message) =>
  assert(Math.abs(actual - expected) <= 1, `${message}: effect ${actual}px vs reference ${expected}px`)

const readBoxStyles = (locator) =>
  locator.evaluate((el) => {
    const cs = getComputedStyle(el)
    const rect = el.getBoundingClientRect()
    return {
      height: rect.height,
      fontSize: cs.fontSize,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      borderTopColor: cs.borderTopColor,
      borderTopWidth: cs.borderTopWidth,
      borderRadius: cs.borderRadius,
    }
  })

async function compareStyles(theme) {
  const basicRef = await readBoxStyles(cell('Basic', 'reference').locator('.lobe-search-bar__input'))
  const basicEff = await readBoxStyles(cell('Basic', 'effect').locator('.lobe-search-bar__input'))
  near(basicEff.height, basicRef.height, `${theme} Basic input height`)
  for (const prop of [
    'fontSize',
    'color',
    'backgroundColor',
    'borderTopColor',
    'borderTopWidth',
    'borderRadius',
  ]) {
    assert.equal(basicEff[prop], basicRef[prop], `${theme} Basic input ${prop}`)
  }

  const kbdRef = await readBoxStyles(cell('Basic', 'reference').locator('.lobe-hotkey__kbd'))
  const kbdEff = await readBoxStyles(cell('Basic', 'effect').locator('.lobe-hotkey__kbd'))
  near(kbdEff.height, kbdRef.height, `${theme} Basic kbd height`)
  for (const prop of ['fontSize', 'color', 'backgroundColor']) {
    assert.equal(kbdEff[prop], kbdRef[prop], `${theme} Basic kbd ${prop}`)
  }

  for (let i = 0; i < 3; i++) {
    const varRef = await readBoxStyles(
      cell('Variants', 'reference').locator('.lobe-search-bar__input').nth(i),
    )
    const varEff = await readBoxStyles(cell('Variants', 'effect').locator('.lobe-search-bar__input').nth(i))
    near(varEff.height, varRef.height, `${theme} Variants[${i}] height`)
    for (const prop of ['fontSize', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius']) {
      assert.equal(varEff[prop], varRef[prop], `${theme} Variants[${i}] ${prop}`)
    }
  }
}

async function compare(theme) {
  await blur()
  await page.evaluate(() => document.fonts.ready)
  await waitAnimations()
  await settle()
  await compareStyles(theme)
  await capture(theme)
  const results = {}
  const rows = await page.locator('#matrix > section').all()
  assert.equal(rows.length, rowIds.length)
  for (const row of rows) {
    const name = await row.getAttribute('id')
    const images = []
    for (const side of ['reference', 'effect']) {
      const c = row.locator(`.${side}`)
      await c.locator(':scope > *').first().waitFor()
      const { x, y, width, height } = await c.boundingBox()
      const clip = {
        x: x + 25,
        y: Math.floor(y) + 18,
        width: width - 49,
        height: Math.ceil(height) - 36,
      }
      images.push(PNG.sync.read(await page.screenshot({ clip, fullPage: true, animations: 'disabled' })))
    }
    const [a, b] = images
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: 0.05,
      includeAA: true,
    })
    const pixels = a.width * a.height
    results[name] = {
      changed,
      pixels,
      percent: +((100 * changed) / pixels).toFixed(3),
    }
    writeFileSync(`${out}/${theme}-${name}.png`, PNG.sync.write(diff))
  }
  console.log(theme, results)
  return results
}

async function testBasic(side, { testShortcut }) {
  const c = cell('Basic', side)
  const input = c.locator('input')
  const badge = c.locator('.lobe-search-bar__short-key')
  const clearBtn = c.getByRole('button', { name: 'Clear' })
  const output = c.locator('output')
  let clearCount = 0

  // 1. Shortcut badge visibility across focus/blur and empty/non-empty states.
  await blur()
  assert.equal(await badge.count(), 1, `${side} Basic: badge visible when empty & unfocused`)
  const badgeText = (await badge.textContent()) ?? ''
  assert(badgeText.includes('Ctrl') && badgeText.includes('K'), `${side} Basic: badge text "${badgeText}"`)
  assert.equal(await clearBtn.count(), 0, `${side} Basic: clear button hidden when empty`)

  await input.click()
  await focused(input)
  await settle()
  assert.equal(await badge.count(), 0, `${side} Basic: badge hidden on focus`)

  await blur()
  assert.equal(await badge.count(), 1, `${side} Basic: badge reappears on blur when empty`)

  // 2. Shortcut Control+k (run cleanly in ?native mode without competing listeners).
  if (testShortcut) {
    await page.keyboard.press('Control+k')
    await focused(input)
    await settle()
    assert.equal(await badge.count(), 0, `${side} Basic: badge hidden after Control+k focus`)

    // Verify whileTyping: focusing another input and pressing Control+k jumps back to Basic input.
    const otherInput = cell('Variants', side).locator('input').first()
    await otherInput.click()
    await focused(otherInput)
    await page.keyboard.press('Control+k')
    await focused(input)
  } else {
    await input.click()
    await focused(input)
  }

  // Typing shows Clear button and keeps badge hidden after blur.
  await page.keyboard.type('abc')
  await settle()
  assert.equal(await input.inputValue(), 'abc', `${side} Basic: typed text`)
  assert.equal(await clearBtn.count(), 1, `${side} Basic: clear button shown when non-empty`)
  assert.match(await output.textContent(), /输入：abc/, `${side} Basic: output updated`)

  await blur()
  assert.equal(await badge.count(), 0, `${side} Basic: badge stays hidden when blurred with text`)

  // Clear button removes value, increments clear count, keeps focus on input.
  await input.click()
  await focused(input)
  await clearBtn.click()
  clearCount += 1
  await settle()
  assert.equal(await input.inputValue(), '', `${side} Basic: cleared value`)
  assert.equal(await clearBtn.count(), 0, `${side} Basic: clear button hidden after clear`)
  await focused(input)
  assert.match(await output.textContent(), new RegExp(`清空：${clearCount} 次`), `${side} Basic: clear count`)

  // Immediate typing after clear works without clicking input again.
  await page.keyboard.type('x')
  await settle()
  assert.equal(await input.inputValue(), 'x', `${side} Basic: immediate typing after clear`)
  await clearBtn.click()
  clearCount += 1
  await settle()
  assert.equal(await input.inputValue(), '', `${side} Basic: cleared before IME`)
  await focused(input)

  // 4. Chinese IME composition: Enter while composing MUST NOT submit search.
  await cdp.send('Input.imeSetComposition', {
    text: 'zujian',
    selectionStart: 6,
    selectionEnd: 6,
  })
  await input.evaluate((el) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      isComposing: true,
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(event, 'keyCode', { value: 229 })
    el.dispatchEvent(event)
  })
  await settle()
  assert.match(
    await output.textContent(),
    /搜索：（空）（0 次）/,
    `${side} Basic: Enter during IME composition must not trigger search`,
  )

  // Commit Chinese IME text, then press Enter to search.
  await cdp.send('Input.insertText', { text: '前端组件' })
  await settle()
  assert.equal(await input.inputValue(), '前端组件', `${side} Basic: IME committed text`)
  assert.match(await output.textContent(), /输入：前端组件/, `${side} Basic: output reflects IME text`)

  await page.keyboard.press('Enter')
  await settle()
  assert.match(
    await output.textContent(),
    /搜索：前端组件（1 次）/,
    `${side} Basic: Enter after IME commit triggers search`,
  )

  // Final clear & blur restores shortcut badge.
  await clearBtn.click()
  clearCount += 1
  await settle()
  assert.equal(await input.inputValue(), '', `${side} Basic: final clear`)
  await blur()
  assert.equal(await badge.count(), 1, `${side} Basic: badge restored when empty & unfocused`)
}

async function testVariants(side) {
  const c = cell('Variants', side)
  const wrappers = c.locator('.lobe-search-bar__input')
  const middleWrapper = wrappers.nth(1)
  const middleInput = middleWrapper.locator('input')
  const clearBtn = middleWrapper.getByRole('button', { name: 'Clear' })

  // Verify initial defaultValue and unfocused Clear click behavior.
  await blur()
  assert.equal(await middleInput.inputValue(), '已有关键词', `${side} Variants: initial defaultValue`)
  assert.equal(
    await middleInput.evaluate((el) => el === document.activeElement),
    false,
    `${side} Variants: input initially unfocused`,
  )

  // Hover reveals Clear button without focusing input; clicking Clear clears text AND focuses input.
  await middleWrapper.hover()
  await settle()
  assert.equal(
    await middleInput.evaluate((el) => el === document.activeElement),
    false,
    `${side} Variants: hover does not focus input`,
  )
  await clearBtn.click()
  await settle()
  assert.equal(await middleInput.inputValue(), '', `${side} Variants: unfocused clear empties input`)
  assert.equal(await clearBtn.count(), 0, `${side} Variants: clear button disappears`)
  await focused(middleInput)

  await page.keyboard.type('聚焦继续输入')
  await settle()
  assert.equal(
    await middleInput.inputValue(),
    '聚焦继续输入',
    `${side} Variants: typing after unfocused clear`,
  )
  await blur()
}

async function testLoading(side) {
  const c = cell('Loading', side)
  const root = c.locator('.lobe-search-bar')
  const wrapper = c.locator('.lobe-search-bar__input')
  const input = wrapper.locator('input')
  const clearBtn = wrapper.getByRole('button', { name: 'Clear' })
  const prefixSvg = wrapper.locator('.lobe-input__prefix svg')
  const output = c.locator('output')
  const toggleBtn = c.getByRole('button', { name: /切换加载|停止加载/ })
  const presetBtn = c.getByRole('button', { name: '填入示例' })
  const resetBtn = c.getByRole('button', { name: '外部清空' })

  assert.equal(await root.getAttribute('data-loading'), null, `${side} Loading: initially not loading`)
  const initialSvg = await prefixSvg.innerHTML()

  // Toggle loading on -> data-loading set & prefix SVG switches to spinner icon.
  await toggleBtn.click()
  await settle()
  assert.equal(await root.getAttribute('data-loading'), '', `${side} Loading: data-loading present`)
  const loadingSvg = await prefixSvg.innerHTML()
  assert.notEqual(loadingSvg, initialSvg, `${side} Loading: prefix SVG switches in loading state`)

  // Controlled preset button fills value without stealing focus onto input.
  await presetBtn.click()
  await settle()
  assert.equal(await input.inputValue(), '样式令牌', `${side} Loading: preset value applied`)
  await wrapper.hover()
  await clearBtn.waitFor()
  assert.equal(await clearBtn.count(), 1, `${side} Loading: clear button shown for controlled value`)
  assert.match(
    await output.textContent(),
    /状态：加载中 · 当前值：样式令牌/,
    `${side} Loading: output updated`,
  )
  assert.equal(
    await input.evaluate((el) => el === document.activeElement),
    false,
    `${side} Loading: external preset does not steal focus`,
  )

  // Clear button resets controlled value and focuses input.
  await clearBtn.click()
  await settle()
  assert.equal(await input.inputValue(), '', `${side} Loading: clear resets controlled value`)
  assert.equal(await clearBtn.count(), 0, `${side} Loading: clear button removed`)
  assert.match(await output.textContent(), /当前值：（空）.*清空：1 次/, `${side} Loading: clear output`)
  await focused(input)

  // External reset clears controlled value without stealing focus or incrementing clear count.
  await presetBtn.click()
  await settle()
  assert.equal(await input.inputValue(), '样式令牌', `${side} Loading: preset applied again`)
  await resetBtn.click()
  await settle()
  assert.equal(await input.inputValue(), '', `${side} Loading: external reset empties value`)
  assert.match(
    await output.textContent(),
    /当前值：（空）.*清空：1 次/,
    `${side} Loading: external reset keeps clear count`,
  )

  // Toggle loading off -> data-loading removed & search icon restored.
  await toggleBtn.click()
  await settle()
  assert.equal(await root.getAttribute('data-loading'), null, `${side} Loading: data-loading cleared`)
  assert.equal(await prefixSvg.innerHTML(), initialSvg, `${side} Loading: prefix SVG restored`)
  await blur()
}

try {
  await page.goto(url, { waitUntil: 'networkidle' })
  assert.deepEqual(await page.locator('#matrix > section').evaluateAll((s) => s.map((e) => e.id)), rowIds)
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  const light = await compare('light')
  const startTheme = await theme()
  await page.click('#theme')
  assert.notEqual(await theme(), startTheme, '#theme toggles data-theme')
  const dark = await compare('dark')
  writeFileSync(`${out}/diff.json`, JSON.stringify({ light, dark }, null, 2))
  for (const result of [light, dark]) assert.deepEqual(Object.keys(result), rowIds)
  await page.click('#theme')
  await waitAnimations()

  // Interactive checks on both Lobe reference and native Effect sides.
  for (const side of ['reference', 'effect']) {
    await testBasic(side, { testShortcut: false })
    await testVariants(side)
    await testLoading(side)
  }
  await capture('interactive')

  // Native-only mode: zero React/Lobe scripts, plus clean Control+k shortcut test.
  const scripts = []
  page.on('request', (req) => {
    if (req.resourceType() === 'script') scripts.push(req.url())
  })
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.equal(await page.locator('.reference > *').count(), 0)
  const leaked = scripts.filter((path) => /reference|@lobehub|react-dom/i.test(path))
  assert.deepEqual(leaked, [], 'no reference scripts in ?native')
  await capture('native')

  await testBasic('effect', { testShortcut: true })
  await testVariants('effect')
  await testLoading('effect')
  assert.deepEqual(errors, [])

  console.log('Summary', {
    light: Object.fromEntries(Object.entries(light).map(([k, v]) => [k, v.changed])),
    dark: Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, v.changed])),
    nativeScripts: scripts.length,
  })
  console.log('SearchBar visual comparison, IME, shortcut, clear and loading checks passed')
} finally {
  await cdp.detach().catch(() => {})
  await browser.close()
  await server.close()
}
