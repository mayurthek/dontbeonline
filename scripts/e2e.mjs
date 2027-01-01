import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const BASE = 'http://localhost:5173'
const browser = await chromium.launch({
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
})

const errors = []

async function newPage(context) {
  const page = await context.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  return page
}

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  permissions: ['camera'],
})
const page = await newPage(context)

// Discovery without an account
await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle' })
await page.getByPlaceholder('Search by activity name').fill('mountain')
await page.waitForTimeout(350)
assert.match(await page.locator('body').innerText(), /1 ACTIVITY/i)
await page.getByRole('button', { name: 'Creative', exact: true }).click()
await page.waitForTimeout(250)
assert.match(await page.locator('body').innerText(), /0 ACTIVITIES/i)

await page.goto(`${BASE}/activities/draw-your-window`, { waitUntil: 'networkidle' })
assert.match(await page.locator('body').innerText(), /Sign in to complete/)

// Demo login
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Use the demo account' }).click()
await page.waitForURL('**/me')
await page.waitForLoadState('networkidle')
await page.getByRole('heading', { name: 'Demo Human' }).waitFor()
assert.match(await page.locator('body').innerText(), /Demo Human/)

// Complete an activity
await page.goto(`${BASE}/activities/sit-quiet-for-twenty/complete`, {
  waitUntil: 'networkidle',
})
await page.getByRole('button', { name: 'Open camera' }).click()
await page.waitForTimeout(1200)
await page.getByRole('button', { name: 'Take photo' }).click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: /Submit and earn/ }).click()
await page.waitForTimeout(1200)
assert.match(await page.locator('body').innerText(), /That counts\./)
assert.match(await page.locator('body').innerText(), /\+10/)

const shareUrl = await page.locator('p.truncate').last().innerText()
assert.match(shareUrl, /\/c\/[0-9a-f]{18}$/)

// Duplicate prevention
await page.goto(`${BASE}/activities/sit-quiet-for-twenty/complete`, {
  waitUntil: 'networkidle',
})
assert.match(await page.locator('body').innerText(), /already completed this one/i)

// History and points
await page.goto(`${BASE}/me/activities`, { waitUntil: 'networkidle' })
await page.getByText(/1 activity completed/i).waitFor()
assert.match(await page.locator('body').innerText(), /1 activity completed\. 10 points earned/i)

// Privacy toggle hides the profile from other visitors
await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' })
await page.getByRole('checkbox', { name: /Public profile/ }).uncheck()
await page.getByRole('button', { name: 'Save changes' }).click()
await page.waitForTimeout(700)
await page.getByRole('button', { name: 'Sign out' }).click()
await page.waitForURL(`${BASE}/`)

// Demo data lives in this browser, so open a new tab in the same context
// after signing out to simulate a logged-out visitor.
const anonPage = await newPage(context)
await anonPage.goto(shareUrl, { waitUntil: 'networkidle' })
assert.match(await anonPage.locator('body').innerText(), /Sit somewhere quiet for 20 minutes/)
assert.match(await anonPage.locator('body').innerText(), /10 PTS/i)
assert.equal(await anonPage.locator('img[alt*="Photo from"]').count(), 1)

await anonPage.goto(`${BASE}/u/demo`, { waitUntil: 'networkidle' })
assert.match(await anonPage.locator('body').innerText(), /profile is not public/i)
await anonPage.close()

// Sign up a brand new account
const suffix = Date.now().toString(36).slice(-5)
await page.goto(`${BASE}/signup`, { waitUntil: 'networkidle' })
await page.getByLabel('Email').fill(`tester-${suffix}@example.com`)
await page.getByLabel('Username').fill(`tester_${suffix}`)
await page.getByLabel('Display name').fill('Test Person')
await page.getByLabel('Password').fill('outside123')
await page.getByRole('button', { name: /Make my account/ }).click()
await page.waitForURL('**/me')
await page.waitForLoadState('networkidle')
await page.getByRole('heading', { name: 'Test Person' }).waitFor()
assert.match(await page.locator('body').innerText(), /Test Person/)
assert.match(await page.locator('body').innerText(), /0 PTS/i)

await browser.close()

if (errors.length) {
  console.error('Browser errors:', errors)
  process.exit(1)
}

console.log('E2E checks passed: discovery, auth, completion, points, duplicate guard, share, privacy, signup.')
