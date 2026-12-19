import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const executablePath =
  process.env.CHROME_PATH
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = new URL('/src/button-group/demo.html', server.resolvedUrls.local[0]).href
  await page.goto(url)
  await page.locator('.reference [role=radio]').first().waitFor()
  await page.goto(url + '?native')
  const group = page.getByRole('radiogroup', { name: 'View' })
  const day = group.getByRole('radio', { name: 'Day' })
  const month = group.getByRole('radio', { name: 'Month' })
  assert(await day.isChecked())
  assert(await group.getByRole('radio', { name: 'Week' }).isDisabled())
  await day.press('ArrowRight')
  await page.locator('[data-value=month]:focus[aria-checked=true]').waitFor()
  await month.click()
  assert.equal(await page.locator('#ButtonGroup output').textContent(), 'month (1)')
  await month.press('ArrowRight')
  await page.locator('[data-value=Day]:focus[aria-checked=true]').waitFor()
  const actions = page.locator('.el-action-group').first()
  assert(await actions.getByRole('button', { name: 'Search' }).isDisabled())
  assert.equal(await page.locator('[data-horizontal=false] button:disabled').count(), 3)
  await actions.getByRole('button', { name: 'Edit' }).press('Enter')
  const log = page.locator('#ActionIconGroup output')
  await log.getByText('edit (1)').waitFor()
  const more = actions.getByRole('button', { name: 'More' })
  await more.press('Enter')
  const save = page.getByRole('menuitem', { name: 'Save' })
  await save.waitFor()
  await page.keyboard.press('Escape')
  await actions.locator('[aria-label=More]:focus').waitFor()
  await more.click()
  await save.click()
  await log.getByText('save (2)').waitFor()
  await save.waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
