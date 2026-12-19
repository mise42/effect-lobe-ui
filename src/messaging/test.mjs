import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

// Hover, focus, Escape, queue and timer checks for src/messaging/demo.html. Tooltip
// steps run on the Lobe reference and the native side; toast steps run on the
// native side, whose timers come from the kit.
const out = 'test-results/screenshots/messaging'
mkdirSync(out, { recursive: true })
const server = await preview({
  configFile: false,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const url = new URL('/src/messaging/demo.html', server.resolvedUrls.local[0]).href
const executablePath =
  process.env.CHROME_PATH

async function check(engine) {
  const browser = await engine.launch(engine === chromium ? { executablePath } : {})
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1100 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const wait = (ms) => page.waitForTimeout(ms)
  const away = () => page.mouse.move(4, 4)
  const capture = (name) =>
    engine === chromium && page.screenshot({ path: `${out}/${name}.png`, animations: 'disabled' })
  const focused = (locator) =>
    locator.evaluate(
      (el) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          ;(function poll() {
            if (document.activeElement === el) return resolve(true)
            if (performance.now() - start > 1500)
              return reject(
                new Error(
                  `Expected focus on ${el.outerHTML.slice(0, 100)}, got ${document.activeElement?.outerHTML.slice(0, 100)}`,
                ),
              )
            requestAnimationFrame(poll)
          })()
        }),
    )

  async function load(search = '') {
    await page.goto(url + search, { waitUntil: 'networkidle' })
    await page.locator('#Toast .effect button').first().waitFor()
    if (!search) await page.locator('#Tooltip .reference button').first().waitFor()
    await away()
  }

  async function tooltip(side) {
    const cell = page.locator(`#Tooltip .${side}`)
    const trigger = (name) => cell.getByRole('button', { name, exact: true })
    const shown = () =>
      page.locator(side === 'effect' ? '#Tooltip .effect .el-tooltip:visible' : '.lobe-tooltip:visible')
    const hidden = () => shown().first().waitFor({ state: 'hidden' })
    const opensWithin = async (ms, text) => {
      await shown().filter({ hasText: text }).waitFor({ timeout: ms })
      assert.equal(await shown().count(), 1, `${side}: one tooltip at a time`)
    }

    // A short rest is cut off: its wait sends nothing once the pointer leaves.
    await trigger('保存').hover()
    await wait(150)
    assert.equal(await shown().count(), 0, `${side}: opens before the delay`)
    await away()
    await wait(700)
    assert.equal(await shown().count(), 0, `${side}: a cut hover opened the tooltip`)

    // Lobe's 400 ms delay, then the group opens neighbours at once.
    await trigger('保存').hover()
    await opensWithin(1200, '保存')
    await trigger('编辑').hover()
    await opensWithin(250, '编辑')
    await capture(`tooltip-${side}`)
    await trigger('删除').hover()
    await opensWithin(250, '删除')
    if (side === 'effect') assert.equal(await cell.locator('.el-tooltip-arrow:visible').count(), 1)
    // Escape closes a hovered tooltip without moving the pointer.
    await page.keyboard.press('Escape')
    await hidden()
    await away()
    await wait(600)

    // Keyboard focus opens at once; Escape closes it and focus stays put.
    await page.keyboard.press('Shift')
    await trigger('保存').focus()
    await opensWithin(250, '保存')
    await page.keyboard.press('Escape')
    await hidden()
    await focused(trigger('保存'))
    await page.keyboard.press('Tab')
    await focused(trigger('删除'))
    await opensWithin(400, '删除')
    await trigger('删除').blur()
    await hidden()

    if (side === 'effect') {
      // The long hint adds to the button's name, as its description.
      const exportButton = cell.getByRole('button', { name: '导出' })
      const describedBy = await exportButton.getAttribute('aria-describedby')
      assert.ok(describedBy, 'export trigger has a description')
      assert.match(await page.locator(`[id="${describedBy}"]`).textContent(), /最多 5000 行/)

      const layout = cell.locator('div.el-tooltip-trigger')
      assert.equal(await layout.evaluate((el) => el.tabIndex), -1)
      await layout.locator('span').hover()
      await opensWithin(1200, '所有更改已保存')
      await away()
      await hidden()

      const link = cell.getByRole('link', { name: '通知' })
      await exportButton.focus()
      await page.keyboard.press('Tab')
      await focused(link)
      await opensWithin(400, '查看通知示例')
      assert.equal(await link.getAttribute('aria-describedby'), await shown().getAttribute('id'))
      await page.keyboard.press('Escape')
      await hidden()
      await focused(link)
      await link.hover()
      await opensWithin(1200, '查看通知示例')
      await link.click()
      await hidden()
      assert.equal(new URL(page.url()).hash, '#Toast')
    }
  }

  const stage = page.locator('#Toast .effect')
  const button = (name) => stage.getByRole('button', { name, exact: true })
  const toasts = () => stage.locator('.el-toast')
  const toast = (text) => toasts().filter({ hasText: text })
  const log = () => stage.locator('output').textContent()

  async function toastQueue() {
    await load('?native')
    await button('成功').click()
    await toast('已保存').waitFor()
    assert.equal(await toast('已保存').getAttribute('data-type'), 'success')
    await button('错误').click()
    // High priority is an alert dialog, announced at once.
    assert.equal(await toast('提交失败').getAttribute('role'), 'alertdialog')

    // The same id replaces the toast in place.
    await button('同 ID 刷新').click()
    const first = await toast('第 1 次提醒').elementHandle()
    await button('同 ID 刷新').click()
    await toast('第 2 次提醒').waitFor()
    assert.equal(await toast('空间不足').count(), 1)
    assert.equal(await toast('第 2 次提醒').evaluate((node, old) => node === old, first), true)

    // Six more pass the limit of 5: the oldest wait hidden and inert.
    await button('连发 6 条').click()
    await toast('通知 6').waitFor()
    assert.equal(await toasts().count(), 9)
    const limited = stage.locator('.el-toast[data-limited]')
    assert.equal(await limited.count(), 4)
    assert.deepEqual(await limited.evaluateAll((list) => list.map((el) => el.inert)), [
      true,
      true,
      true,
      true,
    ])
    await capture('toast-limit')

    // F6 enters the stack; Escape closes the focused toast and focus moves on.
    await button('连发 6 条').focus()
    await page.keyboard.press('F6')
    await page.keyboard.press('Tab')
    await focused(toast('通知 6'))
    // Focus reaches the toast before the provider renders its expanded state.
    await stage.locator('.el-toast-viewport[data-expanded]').waitFor({ state: 'attached' })
    await page.keyboard.press('Escape')
    await toast('通知 6').waitFor({ state: 'detached' })
    await focused(toast('通知 5'))
    assert.equal(await limited.count(), 3, 'a waiting toast moves up')
    assert.equal(await log(), 'burst-6')
    // Toasts never time out while focus is in the stack.
    await wait(5600)
    assert.equal(await toasts().count(), 8)
    await page.keyboard.press('F6')
    await focused(button('连发 6 条'))
  }

  async function toastTimers() {
    await load('?native')
    // Times out after 5 s and reports it.
    await button('成功').click()
    await wait(3500)
    assert.equal(await toast('已保存').count(), 1, 'closed early')
    await toast('已保存').waitFor({ state: 'detached', timeout: 3000 })
    assert.equal(await log(), 'saved')

    // Hovering pauses the timer; leaving starts the full timeout again.
    await button('成功').click()
    await wait(1000)
    await toast('已保存').hover()
    await wait(5500)
    assert.equal(await toast('已保存').count(), 1, 'closed while hovered')
    await away()
    await wait(3500)
    assert.equal(await toast('已保存').count(), 1, 'kept the old timer after hover')
    await toast('已保存').waitFor({ state: 'detached', timeout: 3000 })
    assert.equal(await log(), 'saved saved')

    // Loading never times out; its update gives it a type and a timer.
    await button('加载→完成').click()
    assert.equal(await toast('同步中').getAttribute('data-type'), 'loading')
    assert.equal(await toast('同步中').locator('[data-spin]').count(), 1)
    await toast('同步完成').waitFor({ timeout: 2500 })
    assert.equal(await toast('同步完成').getAttribute('data-type'), 'success')
    await toast('同步完成').waitFor({ state: 'detached', timeout: 4000 })

    // A dismissed toast stays closed when its pending update lands, and reports nothing.
    await button('加载→完成').click()
    await toast('同步中').waitFor()
    await button('关闭同步').click()
    await toast('同步中').waitFor({ state: 'detached' })
    await wait(2000)
    assert.equal(await toasts().count(), 0)
    assert.equal(await log(), 'saved saved sync')

    // Unmounting the host drops its timers: nothing reports or throws later.
    await button('成功').click()
    await button('加载→完成').click()
    await toast('同步中').waitFor()
    await button('卸载容器').click()
    await stage.getByText('通知容器已卸载').waitFor()
    await wait(5500)
    assert.equal(await log(), 'saved saved sync')
    await button('重新挂载').click()
    await button('成功').waitFor()
    await wait(300)
    assert.equal(await toasts().count(), 0, 'a toast survived unmounting')
  }

  try {
    await load()
    await tooltip('reference')
    await tooltip('effect')
    await load('?native')
    await tooltip('effect')
    await toastQueue()
    await toastTimers()
    assert.deepEqual(errors, [])
    console.log(`${engine.name()}: tooltip and toast checks passed`)
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) await check(engine)
} finally {
  await server.close()
}
