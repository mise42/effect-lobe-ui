import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/src/form-fields/demo.html', server.resolvedUrls.local[0]).href
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH,
})
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => requests.push(r.url()))
  await page.goto(url + '?native', { waitUntil: 'networkidle' })
  assert.deepEqual(errors, [])
  assert(!requests.some((path) => /react|reference/i.test(path)))
  const cell = (id) => page.locator(`#${id} .effect`)
  assert.equal(await cell('FormTitle').locator('small').textContent(), 'Shared preferences')
  for (const [id, opacity] of [
    ['FormDivider', '0.66'],
    ['Borderless', '0'],
    ['FormField', '0.66'],
  ]) {
    const divider = cell(id).getByRole('separator')
    assert.deepEqual(await divider.evaluate((el) => [getComputedStyle(el).opacity, el.offsetHeight]), [
      opacity,
      1,
    ])
  }
  const fields = cell('FormField')
  assert.equal(await fields.locator('input').count(), 2)
  assert(await fields.locator('[name=code]').isDisabled())
  const input = fields.locator('[name=name]')
  assert(await input.evaluate((el) => el.required && el.labels.length === 1))
  await fields.getByText('Name', { exact: true }).click()
  assert(await input.evaluate((el) => el === document.activeElement))
  await input.fill('')
  await fields.getByRole('alert').waitFor()
  assert.deepEqual(await input.evaluate((el) => el.ariaDescribedByElements.map((e) => e.textContent)), [
    'Required',
    'Enter a name',
  ])
  await input.fill('A')
  await fields.getByRole('alert').waitFor({ state: 'detached' })
  assert(await input.evaluate((el) => el === document.activeElement && !el.hasAttribute('aria-invalid')))
  await page.keyboard.press('Tab')
  const group = cell('FormGroup')
  const trigger = group.locator('[aria-expanded]')
  assert(await trigger.evaluate((el) => el === document.activeElement))
  await page.keyboard.press('Space')
  await group.locator('input').waitFor({ state: 'detached' })
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  await page.keyboard.press('Enter')
  await group.locator('input').waitFor()
  await group.getByText('Disable').click()
  await group.locator('input:disabled').waitFor()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await cell('Borderless').getByRole('button').count(), 0)
  const controlled = cell('Controlled')
  assert.equal(await controlled.getByRole('button').getAttribute('aria-expanded'), 'false')
  await controlled.getByRole('button').click()
  await controlled.getByText('System theme').waitFor()
  await page.setViewportSize({ width: 575, height: 900 })
  await trigger.waitFor({ state: 'detached' })
  assert.equal(
    await fields
      .locator('label')
      .first()
      .evaluate((el) => getComputedStyle(el.parentElement).flexDirection),
    'column',
  )
  await page.setViewportSize({ width: 576, height: 900 })
  await trigger.waitFor()
  assert.equal(
    await fields
      .locator('label')
      .first()
      .evaluate((el) => getComputedStyle(el.parentElement).flexDirection),
    'row',
  )
  await page.setViewportSize({ width: 1180, height: 1150 })
  await page.goto(url, { waitUntil: 'networkidle' })
  for (const side of ['reference', 'effect']) {
    await page.locator(`#Controlled .${side} button`).click()
    await page.locator(`#Controlled .${side}`).getByText('System theme').waitFor()
  }
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.locator('#theme').click()
    for (const selector of [
      '#FormTitle .SIDE small',
      '#FormField .SIDE label',
      '#Controlled .SIDE [data-form-group-body]',
    ]) {
      const look = (side) =>
        page
          .locator(selector.replace('.SIDE', '.' + side))
          .first()
          .evaluate((el) => {
            const { fontSize, color, backgroundColor, padding } = getComputedStyle(el)
            return { fontSize, color, backgroundColor, padding }
          })
      assert.deepEqual(await look('effect'), await look('reference'), `${theme} ${selector}`)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
