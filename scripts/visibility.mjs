import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const BASE = 'http://localhost:5173'
const browser = await chromium.launch({
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
})
const context = await browser.newContext({
  viewport: { width: 1100, height: 900 },
  permissions: ['camera'],
})
const page = await context.newPage()

const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

async function signInAsDemo() {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Use the demo account' }).click()
  await page.waitForURL('**/me')
  await page.getByRole('heading', { name: 'Demo Human' }).waitFor()
}

async function signOut() {
  await page.evaluate(() => localStorage.removeItem('dontbe.session.v1'))
}

// Sign in and create a public completion.
await signInAsDemo()
await page.goto(`${BASE}/activities/sit-quiet-for-twenty/complete`, {
  waitUntil: 'networkidle',
})
await page.getByRole('button', { name: 'Open camera' }).click()
await page.waitForTimeout(1200)
await page.getByRole('button', { name: 'Take photo' }).click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: /Submit and earn/ }).click()
await page.waitForTimeout(1200)

const shareUrl = await page.locator('p.truncate').last().innerText()
assert.match(shareUrl, /\/c\/[0-9a-f]{18}$/)

// Owner makes it private.
await page.goto(shareUrl, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Make this private' }).click()
await page.getByText(/Only you can open this page/).waitFor()
assert.match(await page.locator('body').innerText(), /PRIVATE/)

await page.goto(`${BASE}/me/activities`, { waitUntil: 'networkidle' })
await page.getByText('Private', { exact: true }).first().waitFor()

// Logged out, the private link is unavailable.
await signOut()
await page.goto(shareUrl, { waitUntil: 'networkidle' })
assert.match(await page.locator('body').innerText(), /private or gone/i)

// Owner makes it public again.
await signInAsDemo()
await page.goto(shareUrl, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Make this public again' }).click()
await page.getByRole('button', { name: 'Share this' }).waitFor()

// Logged out, the public link works again.
await signOut()
await page.goto(shareUrl, { waitUntil: 'networkidle' })
assert.match(await page.locator('body').innerText(), /Sit somewhere quiet for 20 minutes/)
assert.match(await page.locator('body').innerText(), /10 PTS/i)
assert.equal(await page.locator('img[alt*="Photo from"]').count(), 1)

await browser.close()

if (errors.length) {
  console.error('Browser errors:', errors)
  process.exit(1)
}

console.log('Visibility checks passed: public -> private -> public, with owner-only access.')
