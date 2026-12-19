import assert from 'node:assert/strict'

export async function checkForm(page) {
  const form = page.locator('#async form')
  const email = form.getByRole('textbox', { name: 'Email' })
  const button = form.getByRole('button')
  const alert = form.getByRole('alert')
  const status = (text) => form.getByRole('status').filter({ hasText: text })

  await email.fill('bad')
  await button.click()
  await alert.filter({ hasText: 'Enter a valid email address.' }).waitFor()
  assert.equal(await email.getAttribute('aria-invalid'), 'true')

  await email.fill('taken@example.com')
  await status('Checking…').waitFor()
  await email.press('Enter')
  await form.locator('button:disabled').waitFor()
  await alert.filter({ hasText: 'This email is already registered.' }).waitFor()
  assert.equal(await email.getAttribute('aria-invalid'), 'true')

  await email.fill('retry@example.com')
  await status('Available').waitFor()
  assert.equal(await alert.count(), 0)
  await button.click()
  await form.getByRole('button', { name: 'Submitting…' }).waitFor()
  assert.ok(await button.isDisabled())
  // Bypass the disabled button to exercise the update guard too.
  await form.evaluate((el) => el.requestSubmit())
  await alert.filter({ hasText: 'Service unavailable.' }).waitFor()
  assert.equal(await email.inputValue(), 'retry@example.com')
  await form.getByRole('button', { name: 'Retry' }).click()
  await status('Submitted retry@example.com on attempt 2.').waitFor()
  assert.ok(await button.isDisabled())
  assert.equal(await alert.count(), 0)

  // The old write finishes before the slower validation of the next address.
  await email.fill('old@example.com')
  await email.press('Enter')
  await form.getByRole('button', { name: 'Submitting…' }).waitFor()
  await email.fill('taken@example.com')
  const outcome = alert.or(status('Submitted old@'))
  assert.equal(await outcome.textContent(), 'This email is already registered.')
  assert.equal(await email.inputValue(), 'taken@example.com')
  assert.equal(await form.getByText(/Submitted old@/).count(), 0)
}
