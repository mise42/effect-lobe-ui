import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(engine === chromium ? { executablePath } : {})
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(4000)
      await page.goto(new URL('/src/display/demo.html?native', server.resolvedUrls.local[0]).href)
      const button = (name) => page.getByRole('button', { name, exact: true })
      const focused = (locator) => locator.and(page.locator(':focus')).waitFor()
      const outer = page.getByRole('dialog', { name: '键盘操作' })
      const inner = page.getByRole('dialog', { name: '继续？' })
      await button('打开说明').click()
      await focused(outer)
      assert.equal(await outer.getAttribute('aria-describedby'), null)
      assert.deepEqual(
        await outer.locator('article p').evaluateAll((ps) =>
          ps.map((p) => {
            const style = getComputedStyle(p)
            return [style.padding, style.marginTop]
          }),
        ),
        [
          ['0px', '10px'],
          ['0px', '10px'],
        ],
      )
      assert.equal(await outer.locator('article h2').evaluate((el) => getComputedStyle(el).fontSize), '18px')
      for (const tag of ['header', 'footer'])
        assert.equal(
          await outer.locator(`article ${tag}`).evaluate((el) => getComputedStyle(el).padding),
          '0px',
        )
      await page.keyboard.press('Tab')
      await focused(button('Close'))
      // Kit removes the temporary Tab boundary on the next animation frame.
      await outer.locator(':scope > span[tabindex="0"][aria-hidden="true"]').waitFor({ state: 'detached' })
      await page.keyboard.press('Shift+Tab')
      await focused(button('完成'))
      await page.keyboard.press('Tab')
      await focused(button('Close'))
      for (const action of ['Escape', '确认', '取消']) {
        await button('打开确认框').click()
        await focused(button('取消'))
        const description = await inner.locator('p').getAttribute('id')
        assert.ok(description)
        assert.equal(await inner.getAttribute('aria-describedby'), description)
        if (action === 'Escape') await page.keyboard.press('Escape')
        else await button(action).click()
        await inner.waitFor({ state: 'detached' })
        await focused(button('打开确认框'))
        assert.equal(await outer.locator('output').textContent(), action === '确认' ? '已确认' : '已取消')
      }
      await button('完成').click()
      await focused(button('打开说明'))
      await outer.waitFor({ state: 'detached' })
      await button('打开说明').click()
      await focused(outer)
      await page.keyboard.press('Escape')
      await focused(button('打开说明'))
      await button('试用确认按钮').click()
      const ok = button('清空')
      const cancel = button('返回')
      await focused(cancel)
      assert.equal(await cancel.getAttribute('data-variant'), 'text')
      assert.equal(await ok.getAttribute('data-danger'), '')
      assert.ok(await ok.isDisabled())
      await page.getByRole('dialog').getByRole('checkbox').check()
      await ok.focus()
      await page.keyboard.press('Enter')
      await ok.and(page.locator('[aria-busy="true"]')).waitFor()
      await focused(ok)
      await page.keyboard.press('Space')
      await ok.dispatchEvent('click')
      const finish = button('模拟加载结束')
      await finish.focus()
      await page.keyboard.press('Enter')
      await ok.and(page.locator(':not([aria-busy])')).waitFor()
      await focused(finish)
      assert.equal(await page.getByRole('dialog').locator('output').textContent(), '已提交 1 次')
      await ok.click()
      await page.getByText('已提交 2 次').waitFor()
      await cancel.click()
      await focused(button('试用确认按钮'))

      const first = page.locator('tr.record.even').first()
      const second = page.locator('tr.record.odd').first()
      const selected = page.locator('#records output')
      const details = page.locator('tr.lobe-display-detail')
      await page.setViewportSize({ width: 780, height: 720 })
      for (const virtual of [false, true]) {
        if (virtual) {
          await page.getByLabel('虚拟滚动').check()
          await page.locator('.lobe-display-viewport').waitFor()
        }
        assert.equal(await first.evaluate((el) => el.style.fontWeight), '600')
        const number = first.locator('td').nth(1)
        assert.deepEqual(await number.evaluate((el) => [el.offsetWidth, getComputedStyle(el).textAlign]), [
          104,
          'right',
        ])
        const note = second.locator('td').last()
        assert.ok(
          await note.evaluate(
            (el) =>
              el.title === el.textContent &&
              el.scrollWidth > el.clientWidth &&
              getComputedStyle(el).textOverflow === 'ellipsis',
          ),
        )
        const toggle = second.getByRole('button')
        const before = await selected.textContent()
        await toggle.focus()
        await page.keyboard.press('Enter')
        await details.waitFor()
        await focused(toggle)
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
        assert.equal(await details.locator('td').getAttribute('colspan'), '4')
        assert.equal(await selected.textContent(), before)
        if (virtual) {
          assert.equal(await page.locator('#records table').getAttribute('aria-rowcount'), '26')
          assert.equal(await details.getAttribute('aria-rowindex'), '4')
          assert.equal(await first.getByRole('button').count(), 0)
          const viewport = page.locator('.lobe-display-viewport')
          await viewport.evaluate((el) => (el.scrollTop = el.scrollHeight))
          await page.locator('tr.record[aria-rowindex="26"]').waitFor()
          await viewport.evaluate((el) => (el.scrollTop = 0))
          await details.waitFor()
          await toggle.focus()
        }
        await page.keyboard.press('Space')
        await details.waitFor({ state: 'detached' })
        await focused(toggle)
        await second.locator('td').nth(1).click()
        await details.filter({ hasText: `示例 ${virtual ? 2 : 23} 的完整说明` }).waitFor()
        await selected.filter({ hasText: `第 2 行：示例 ${virtual ? 2 : 23}` }).waitFor()
        await number.click()
        const expected = `第 1 行：示例 ${virtual ? 1 : 24}`
        await selected.filter({ hasText: new RegExp(`^${expected}$`) }).waitFor()
        await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search))
        await page.locator('tr.record.odd a span').first().click()
        await page.waitForURL('**#rows')
        assert.equal(await selected.textContent(), expected)
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
        assert.equal(await details.count(), virtual ? 1 : 2)
        await button('编号').click()
        const id = virtual ? 24 : 1
        if (!virtual) {
          await page.locator('tr.record').nth(22).locator('button[aria-expanded="true"]').waitFor()
          assert.equal(await details.first().locator('strong').textContent(), '示例 23')
          await button('Collapse').first().click()
          await button('Collapse').click()
          await details.waitFor({ state: 'detached' })
        }
        await first.getByRole('cell', { name: String(id), exact: true }).click()
        await selected.filter({ hasText: new RegExp(`^第 1 行：示例 ${id}$`) }).waitFor()
      }
      console.log(
        `${engine.name()}: Modal focus/loading and Table layout, expansion, links, sorting and virtual scrolling passed`,
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
