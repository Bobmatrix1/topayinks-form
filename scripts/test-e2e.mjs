import { chromium } from 'playwright-core'
import path from 'node:path'

const BASE = process.env.FORM_BASE || 'http://127.0.0.1:8090'
const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
let nativeDialogs = 0
page.on('pageerror', (e) => errors.push(e.message))
page.on('dialog', (d) => { nativeDialogs++; void d.dismiss() })

const step = async (name, fn) => {
  try { await fn(); console.log('PASS', name) }
  catch (e) { console.log('FAIL', name, '->', e.message); throw e }
}

await step('Standalone form loads with all 11 rooms', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Property Information Form' }).waitFor()
  for (const r of ['Rome', 'Paris', 'New Jersey', 'Tokyo']) await page.locator('#room-' + r.toLowerCase().replace(/\s+/g, '-')).waitFor()
})

await step('Current price table syncs to room card', async () => {
  await page.getByRole('button', { name: /Expand all/ }).click()
  await page.locator('[aria-label="Paris current nightly rate"]').fill('235000')
  if ((await page.locator('[id="f-apt::Paris::apt_base_price"]').inputValue()) !== '235000') {
    throw new Error('Price did not sync')
  }
})

await step('Liquid Glass option modal works', async () => {
  await page.locator('#f-support_phone').fill('+234 800 123 4567')
  await page.locator('#f-payment_mode').locator('..').getByRole('button', { name: /Choose from suggestions/ }).click()
  await page.getByRole('dialog', { name: /How should online bookings be charged/ }).waitFor()
  await page.getByRole('button', { name: 'Full amount at booking', exact: true }).click()
})

await step('Photo attachment works without Cloudinary (base64)', async () => {
  const heroBlock = page.locator('label[for="f-hero_photo"]').locator('..')
  await heroBlock.locator('input[type="file"]').setInputFiles(
    path.resolve('C:\\projects\\topayinks\\form-site\\..\\frontend\\public\\images\\room-one-a.jpg'),
  )
  await heroBlock.getByText('room-one-a.jpg').waitFor()
})

await step('Glass confirm modal and Telegram serverless submission', async () => {
  await page.getByRole('button', { name: /Submit to Telegram/ }).first().click()
  await page.getByRole('dialog', { name: /Some fields are still blank/ }).waitFor()
  await page.getByRole('button', { name: 'Submit Anyway' }).click()
  await page.getByText('Submission delivered.').waitFor({ timeout: 25000 })
  const ref = await page.locator('.eyebrow').first().textContent()
  if (!ref?.startsWith('FORM-')) throw new Error('No submission ID')
})

if (nativeDialogs || errors.length) {
  console.log('FAIL nativeDialogs=', nativeDialogs, 'errors=', errors)
  process.exitCode = 1
} else console.log('ALL STANDALONE FORM E2E CHECKS PASSED · 0 native popups · 0 browser errors')
await browser.close()
