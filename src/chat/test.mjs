import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('/src/chat/demo.html', server.resolvedUrls.local[0]).href
const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

const settle = (page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    // Spinners and loading dots loop forever; wait for transitions only.
    const transitions = document.getAnimations().filter((a) => a instanceof CSSTransition)
    const done = Promise.all(transitions.map((a) => a.finished.catch(() => {})))
    await Promise.race([done, new Promise((resolve) => setTimeout(resolve, 2000))])
  })

// Lobe's own rules reach both sides through the same StyleX classes; compare what a reader sees.
async function appearance(page, side) {
  return page.locator(`#matrix .${side}`).evaluateAll((cells) =>
    cells.flatMap((cell) =>
      [
        ...cell.querySelectorAll(
          '.lobe-chat-chat-item__message, .lobe-chat-chat-item__title, .lobe-chat-chat-item__avatar, .lobe-chat-chat-item__body, .lobe-chat-chat-list__history-divider',
        ),
      ].map((node) => {
        const s = getComputedStyle(node)
        return [
          node.className.match(/lobe-chat-chat-[\w-]+__[\w-]+/)[0],
          s.color,
          s.backgroundColor,
          s.borderTopColor,
          s.borderRadius,
          s.paddingTop,
          s.paddingLeft,
          s.fontSize,
          node.closest('.lobe-chat-item')?.dataset.placement,
        ]
      }),
    ),
  )
}

async function editMessage(page, cell, text, key, side) {
  await cell.getByRole('button', { name: 'Edit', exact: true }).click()
  const editor = cell.locator('.lobe-chat-chat-item__message textarea')
  await editor.waitFor()
  assert.equal(await editor.inputValue(), 'Can you plan the hike for tomorrow?')
  // Lobe leaves focus on the Edit button; the native editor takes it.
  if (side === 'effect')
    assert.ok(await editor.evaluate((n) => n === document.activeElement), 'the editor takes focus')
  await editor.fill(text)
  // Lobe's react-hotkeys-hook reads Mod as Meta in WebKit, so the comparison confirms by click.
  if (side === 'effect') await editor.press(key)
  else await cell.getByRole('button', { name: 'Confirm' }).click()
  await editor.waitFor({ state: 'detached' })
}

async function checkEditing(page, side) {
  const cell = page.locator(`#editing .${side}`)
  await editMessage(page, cell, 'Leave at dawn', `${mod}+Enter`, side)
  await cell.locator('output').filter({ hasText: 'Leave at dawn' }).waitFor()
  assert.equal(await cell.locator('.lobe-chat-chat-item__message').innerText(), 'Leave at dawn')
  // Cancel keeps the message.
  await cell.getByRole('button', { name: 'Edit', exact: true }).click()
  await cell.locator('.lobe-chat-chat-item__message textarea').fill('discarded')
  await cell.getByRole('button', { name: 'Cancel' }).click()
  await cell.locator('.lobe-chat-chat-item__message textarea').waitFor({ state: 'detached' })
  assert.equal(await cell.locator('output').innerText(), 'Leave at dawn')
}

async function checkNative(page, engine) {
  // Editing: Mod+Enter confirms, Escape cancels.
  const editing = page.locator('#editing .effect')
  await checkEditing(page, 'effect')
  await editing.getByRole('button', { name: 'Edit', exact: true }).click()
  const editor = editing.locator('textarea')
  await editor.fill('also discarded')
  await editor.press('Escape')
  await editor.waitFor({ state: 'detached' })
  assert.equal(await editing.locator('output').innerText(), 'Leave at dawn')
  assert.equal(await editing.locator('.lobe-chat-item').getAttribute('data-editing'), null)

  // Loading and error states.
  const states = page.locator('#states .effect .lobe-chat-item')
  assert.equal(await states.first().getAttribute('aria-busy'), 'true')
  assert.equal(await states.first().locator('.lobe-chat-chat-item__loading .el-icon[data-spin]').count(), 1)
  assert.equal(await states.first().locator('.lobe-chat-chat-item__message').innerText(), '')
  const error = states.nth(1)
  assert.equal(await error.getAttribute('data-error'), '')
  assert.equal(await error.getByRole('alert').innerText(), 'The model is overloaded')
  const detail = error.getByText('Retry in a few seconds.')
  assert.equal(await detail.isVisible(), false)
  await error.getByText('Show Details').click()
  await detail.waitFor({ state: 'visible' })

  // Hidden actions appear on hover and on keyboard focus.
  const bubble = page.locator('#bubble .effect .lobe-chat-item').first()
  const menubar = bubble.getByRole('menubar')
  assert.equal(await menubar.evaluate((n) => getComputedStyle(n).opacity), '0')
  await bubble.getByRole('button', { name: 'Regenerate' }).focus()
  await settle(page)
  assert.equal(await menubar.evaluate((n) => getComputedStyle(n).opacity), '1')
  await page.locator('#theme').focus()

  // ChatList: history divider, loading item, actions, editing and Alt + double-click.
  const list = page.locator('#list .effect')
  const items = list.locator('.lobe-chat-chat-list__item')
  assert.equal(await items.count(), 4)
  assert.deepEqual(
    await items.evaluateAll((nodes) => nodes.map((n) => !!n.querySelector('.lobe-chat-chat-list__history-divider'))),
    [false, false, true, false],
  )
  assert.equal(await list.locator('.lobe-chat-item[aria-busy]').count(), 1)
  assert.equal(await items.nth(3).locator('.lobe-chat-item').getAttribute('aria-busy'), 'true')
  assert.deepEqual(
    await list.locator('.lobe-chat-item').evaluateAll((n) => n.map((x) => x.dataset.placement)),
    ['right', 'left', 'right', 'left'],
  )
  const first = items.first()
  await first.hover()
  await first.getByRole('button', { name: 'More' }).click()
  const menu = page.getByRole('menu')
  await menu.waitFor()
  assert.deepEqual(await menu.getByRole('menuitem').allInnerTexts(), ['Edit', 'Copy', 'Regenerate', 'Delete'])
  assert.equal(await menu.getByRole('separator').count(), 1)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await list.locator('output').filter({ hasText: 'del · q1' }).waitFor()
  await menu.waitFor({ state: 'detached' })

  await items.nth(1).hover()
  await items.nth(1).getByRole('button', { name: 'Regenerate' }).click()
  await list.locator('output').filter({ hasText: 'regenerate · a1' }).waitFor()

  // Copy writes the message and toasts; engines without clipboard access report the failure.
  await items.nth(1).hover()
  await items.nth(1).getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Copy' }).click()
  await list.locator('output').filter({ hasText: 'copy · a1' }).waitFor()
  const toastTitle = page.locator('.lobe-toast-title, [data-toast-title]').or(page.getByText(/Copy (Success|failed)/))
  await toastTitle.first().waitFor()
  if (engine === chromium) {
    assert.equal(await page.getByText('Copy Success').count(), 1)
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'About **12 km** with 600 m of climbing.')
  }

  // Edit from the bar, then confirm the change into the list's data.
  await items.nth(1).hover()
  await items.nth(1).getByRole('button', { name: 'Edit', exact: true }).click()
  const listEditor = items.nth(1).locator('textarea')
  await listEditor.waitFor()
  assert.equal(await items.nth(1).locator('.lobe-chat-item').getAttribute('data-editing'), '')
  await listEditor.fill('About **13 km**.')
  await items.nth(1).getByRole('button', { name: 'Confirm' }).click()
  await listEditor.waitFor({ state: 'detached' })
  assert.equal(await items.nth(1).locator('.lobe-chat-chat-item__message').innerText(), 'About 13 km.')
  // Alt + double-click edits a user or assistant message.
  await items.nth(0).locator('.lobe-chat-chat-item__message').dblclick({ modifiers: ['Alt'] })
  await items.nth(0).locator('textarea').waitFor()
  await items.nth(0).locator('textarea').press('Escape')
  await items.nth(0).locator('textarea').waitFor({ state: 'detached' })

  // TokenTag thresholds and wording.
  const tags = page.locator('#token .effect .lobe-chat-token-tag')
  assert.deepEqual(await tags.evaluateAll((n) => n.map((x) => [x.dataset.status, x.dataset.mode, x.title])), [
    ['normal', 'remained', 'Remained 8,000'],
    ['low', 'used', 'Used 7,500'],
    ['overload', 'remained', 'Overload'],
  ])
  const strokes = await tags.locator('.lobe-chat-token-tag__bar').evaluateAll((n) =>
    n.map((x) => getComputedStyle(x).stroke),
  )
  assert.equal(new Set(strokes).size, 3)

  // EditableMessageList: drafts commit on Enter or Save; roles, deletes and additions apply at once.
  const few = page.locator('#few-shot .effect')
  const inputs = few.locator('.lobe-chat-editable-message-list__input')
  await inputs.nth(1).fill('Is it cold?')
  assert.equal(await few.locator('output').innerText(), '')
  assert.equal(await few.getByRole('button', { name: 'Reset' }).count(), 1)
  await inputs.nth(1).press('Enter')
  await few.locator('output').filter({ hasText: 'user:Is it cold?' }).waitFor()
  await inputs.nth(0).fill('You are terse.')
  await few.getByRole('button', { name: 'Reset' }).click()
  assert.equal(await inputs.nth(0).inputValue(), 'You are a trail guide.')
  await few.getByRole('button', { name: 'Delete' }).first().click()
  await few.locator('output').filter({ hasText: /^user:Is it cold\? \| assistant:/ }).waitFor()
  await few.getByRole('button', { name: 'Add Props' }).click()
  await few.locator('output').filter({ hasText: / \| user:$/ }).waitFor()
  assert.equal(await inputs.count(), 3)
  await few.locator('.lobe-chat-editable-message-list__role').nth(2).getByRole('combobox').click()
  await page.getByRole('option', { name: 'System' }).click()
  await few.locator('output').filter({ hasText: / \| system:$/ }).waitFor()

  // MessageModal: read, edit, confirm.
  const modal = page.locator('#modal .effect')
  await modal.getByRole('button', { name: 'Open message' }).click()
  const dialog = page.getByRole('dialog', { name: 'Message' })
  await dialog.waitFor()
  assert.match(await dialog.innerText(), /Here is the plan for tomorrow/)
  await dialog.getByRole('button', { name: 'Edit' }).click()
  const modalEditor = dialog.locator('textarea')
  await modalEditor.fill('# Updated plan')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await modal.locator('output').filter({ hasText: '# Updated plan' }).waitFor()
  assert.match(await dialog.innerText(), /Updated plan/)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })

  // The agent turn: Thinking and ToolCall in ChatItem's slots, then a streamed answer.
  const agent = page.locator('#agent')
  const next = agent.getByRole('button', { name: /^Next/ })
  const answer = agent.locator('.lobe-chat-item').nth(1)
  assert.equal(await answer.getAttribute('aria-busy'), 'true')
  await next.click()
  const fold = agent.locator('.lobe-agent-thinking')
  const trigger = fold.locator('.lobe-accordion__trigger')
  await fold.getByText('Deep thinking...').waitFor()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  const latest = fold.locator('.lobe-agent-thinking__latest')
  await latest.filter({ hasText: /^The user wants a hike plan\.$/ }).waitFor()
  await next.click()
  await latest.filter({ hasText: /^I should check the trail conditions first\.$/ }).waitFor()
  await next.click()
  await fold.getByText('Deeply thought (in 2.4 seconds)').waitFor()
  const tool = agent.locator('.lobe-agent-tool')
  assert.equal(await tool.getAttribute('data-status'), 'streaming')
  await tool.locator('.lobe-agent-tool__keyword').filter({ hasText: 'trail conditions north' }).waitFor()
  await next.click()
  await tool.locator('.lobe-agent-tool__time').waitFor()
  await next.click()
  await tool.locator('.lobe-agent-tool__code').filter({ hasText: '"north": "open"' }).waitFor()
  assert.equal(await tool.locator('.lobe-agent-tool__time').count(), 0)
  await tool.locator('.lobe-accordion__trigger').click()
  await tool.locator('.lobe-agent-tool__block').waitFor({ state: 'detached' })
  await trigger.click()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  await fold.locator('.lobe-agent-thinking__scroll').waitFor({ state: 'detached' })
  await next.click()
  await answer.locator('.el-markdown-fade').first().waitFor({ state: 'attached' })
  await next.click()
  await next.click()
  assert.equal(await answer.getAttribute('aria-busy'), null)
  assert.match(
    await answer.locator('.lobe-chat-chat-item__message').innerText(),
    /^The north trail is open\. Leave at 07:30 and carry 2 L of water\.\s+search_trails\s+trail conditions north$/,
  )
  await answer.hover()
  await answer.getByRole('button', { name: 'Regenerate' }).click()
  await agent.locator('output').filter({ hasText: 'regenerate' }).waitFor()
  await agent.getByRole('button', { name: 'Reset' }).click()
  await answer.locator('.lobe-agent-thinking').waitFor({ state: 'detached' })
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      for (const native of [false, true]) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
        if (engine === chromium) await context.grantPermissions(['clipboard-read', 'clipboard-write'])
        const page = await context.newPage()
        page.setDefaultTimeout(10000)
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('request', (r) => {
          if (native && r.resourceType() === 'script' && /reference|react/i.test(r.url())) errors.push(r.url())
        })
        await page.goto(url + (native ? '?native' : ''), { waitUntil: 'networkidle' })
        await page.locator('#list .effect .lobe-chat-item').first().waitFor()
        if (native) {
          assert.equal(await page.locator('.reference > *').count(), 0)
          await checkNative(page, engine)
        } else {
          await page.locator('#list .reference .lobe-chat-item').first().waitFor()
          let light
          for (const theme of ['light', 'dark']) {
            if (theme === 'dark') await page.click('#theme')
            await settle(page)
            const effect = await appearance(page, 'effect')
            assert.ok(effect.length > 20)
            assert.deepEqual(effect, await appearance(page, 'reference'))
            if (theme === 'light') light = effect
            else assert.notDeepEqual(effect, light)
            if (engine === chromium)
              await page.screenshot({ path: `test-results/screenshots/chat/${theme}.png`, fullPage: true })
          }
          await page.click('#theme')
          for (const side of ['reference', 'effect']) await checkEditing(page, side)
        }
        assert.deepEqual(errors, [])
        await context.close()
      }
      console.log(`${engine.name()}: chat comparison and standalone passed`)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
