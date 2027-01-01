import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const outDir = 'C:/Users/Mayuresh/AppData/Local/Temp/opencode/dbo-shots'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  args: [
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
  ],
})

const errors = []
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  permissions: ['camera'],
})
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

async function shot(name) {
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true })
  console.log('shot', name)
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await shot('01-home-desktop')

await page.setViewportSize({ width: 390, height: 844 })
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await shot('02-home-mobile')

await page.setViewportSize({ width: 1440, height: 1000 })
await page.goto('http://localhost:5173/explore', { waitUntil: 'networkidle' })
await shot('03-explore')

await page.goto('http://localhost:5173/activities/draw-your-window', {
  waitUntil: 'networkidle',
})
await shot('04-activity')

await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' })
await shot('05-login')

await page.getByRole('button', { name: 'Use the demo account' }).click()
await page.waitForURL('**/me')
await page.waitForLoadState('networkidle')
await shot('06-profile-empty')

await page.goto('http://localhost:5173/activities/draw-your-window/complete', {
  waitUntil: 'networkidle',
})
await shot('07-complete-primer')
await page.getByRole('button', { name: 'Open camera' }).click()
await page.waitForTimeout(1500)
await shot('08-camera-live')
await page.getByRole('button', { name: 'Take photo' }).click()
await page.waitForTimeout(800)
await shot('09-review')
await page.getByRole('button', { name: /Submit and earn/ }).click()
await page.waitForURL('**/complete', { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(1200)
await shot('10-success')

const shareLink = await page.locator('p.truncate').last().textContent().catch(() => null)
console.log('share link:', shareLink)

await page.goto('http://localhost:5173/me/activities', { waitUntil: 'networkidle' })
await shot('11-my-activities')

await page.goto('http://localhost:5173/settings', { waitUntil: 'networkidle' })
await shot('12-settings')

await page.goto('http://localhost:5173/u/demo', { waitUntil: 'networkidle' })
await shot('13-public-profile')

if (shareLink) {
  const path = shareLink.replace('http://localhost:5173', '')
  await page.goto(`http://localhost:5173${path}`, { waitUntil: 'networkidle' })
  await shot('14-shared-completion')
}

console.log('ERRORS', JSON.stringify(errors, null, 2))
await browser.close()
