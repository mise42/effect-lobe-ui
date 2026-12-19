import assert from 'node:assert/strict'

export async function checkRange(page) {
  const host = page.locator('#range')
  const trigger = host.getByRole('button', { name: /^Date range:/ })
  const popup = host.getByRole('dialog', { name: 'Date range' })
  const press = (key) => page.keyboard.press(key)
  const focusedDay = async (day) => {
    const focused = popup.locator('td button:focus')
    await focused.filter({ hasText: String(day) }).waitFor()
    assert.equal(await focused.textContent(), String(day))
  }
  const closed = async (text) => {
    await popup.waitFor({ state: 'hidden' })
    await host.locator('button[aria-expanded="false"]:focus').waitFor()
    assert.equal(await trigger.textContent(), text)
  }

  const empty = 'Start date → End date'
  const selected = '2026-06-16 → 2026-06-18'
  assert.equal(await trigger.textContent(), empty)
  await trigger.press('Enter')
  await focusedDay(18)
  await press('Enter')
  await popup.locator('[data-range-start]').waitFor()
  await press('ArrowLeft')
  await focusedDay(17)
  await press('ArrowLeft')
  await focusedDay(16)
  await popup.locator('[data-in-range]').nth(2).waitFor()
  assert.equal(await popup.locator('[data-selected]').count(), 0)
  assert.equal(await trigger.textContent(), empty)
  await press('Enter')
  await closed(selected)

  await press('Space')
  await focusedDay(16)
  assert.equal(await popup.locator('td[aria-selected="true"]').count(), 3)
  await press('ArrowRight')
  await focusedDay(17)
  await press('Enter')
  await popup.locator('[data-range-start][data-range-end]').waitFor()
  // RangeCalendar cancels a draft first; without a draft Popover handles Escape.
  await press('Escape')
  await popup.locator('[data-range-start]').filter({ hasText: '16' }).waitFor()
  await focusedDay(17)
  assert.equal(await trigger.textContent(), selected)
  await press('Escape')
  await closed(selected)

  await trigger.click()
  await popup.getByRole('button', { name: 'Clear range' }).click()
  await closed(empty)
}
