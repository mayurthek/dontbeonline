import assert from 'node:assert/strict'
import handler from '../api/share.js'

const realFetch = globalThis.fetch

function request(url) {
  return new Request(url)
}

function clearEnv() {
  delete process.env.VITE_SITE_URL
  delete process.env.VITE_SUPABASE_URL
  delete process.env.VITE_SUPABASE_ANON_KEY
  delete process.env.SUPABASE_URL
  delete process.env.SUPABASE_ANON_KEY
}

// Invalid token: 404, noindex, private copy.
clearEnv()
{
  const response = await handler(request('https://dontbe.online/c/not-a-token'))
  const body = await response.text()
  assert.equal(response.status, 404)
  assert.match(body, /This completion is private or gone\./)
  assert.match(body, /noindex, nofollow/)
}

// Valid token but no Supabase configured: generic, indexable page.
clearEnv()
{
  const response = await handler(
    request('https://dontbe.online/c/0123456789abcdef12'),
  )
  const body = await response.text()
  assert.equal(response.status, 200)
  assert.match(body, /A completion on dontbe\.online/)
  assert.match(body, /index, follow/)
}

// Public completion: real activity title, points and a signed photo URL.
clearEnv()
process.env.VITE_SITE_URL = 'https://dontbe.online'
process.env.VITE_SUPABASE_URL = 'https://project.supabase.co'
process.env.VITE_SUPABASE_ANON_KEY = 'anon-key'
{
  globalThis.fetch = async (url) => {
    const href = String(url)
    if (href.includes('/rest/v1/completions')) {
      return new Response(
        JSON.stringify([
          {
            share_token: '0123456789abcdef12',
            is_public: true,
            points_earned: 30,
            completed_at: '2026-12-04T10:00:00.000Z',
            photo_path: 'user-id/00000000-0000-4000-8000-000000000000.jpg',
            activity: {
              title: 'Walk without a destination',
              short_description: 'Pick a direction and keep going.',
            },
            profile: { username: 'demo', display_name: 'Demo Human' },
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }
    if (href.includes('/storage/v1/object/sign/')) {
      return new Response(JSON.stringify({ signedURL: '/object/sign/photo.jpg?token=x' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    throw new Error(`Unexpected fetch: ${href}`)
  }

  const response = await handler(
    request('https://dontbe.online/c/0123456789abcdef12'),
  )
  const body = await response.text()
  assert.equal(response.status, 200)
  assert.match(body, /Walk without a destination — dontbe\.online/)
  assert.match(body, /30 points for doing something offline\./)
  assert.match(
    body,
    /og:image" content="https:\/\/project\.supabase\.co\/object\/sign\/photo\.jpg\?token=x"/,
  )
  assert.match(body, /summary_large_image/)
}

// Private completion: 404 and noindex, even with a valid token.
{
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify([
        {
          share_token: '0123456789abcdef12',
          is_public: false,
          points_earned: 30,
          completed_at: '2026-12-04T10:00:00.000Z',
          photo_path: 'user-id/photo.jpg',
          activity: { title: 'Secret thing', short_description: 'Hidden.' },
          profile: { username: 'demo', display_name: 'Demo Human' },
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )

  const response = await handler(
    request('https://dontbe.online/c/0123456789abcdef12'),
  )
  const body = await response.text()
  assert.equal(response.status, 404)
  assert.match(body, /private or gone/i)
  assert.match(body, /noindex, nofollow/)
  assert.doesNotMatch(body, /Secret thing/)
}

// Supabase outage: still a usable generic page, not a crash.
{
  globalThis.fetch = async () => {
    throw new Error('network down')
  }
  const response = await handler(
    request('https://dontbe.online/c/0123456789abcdef12'),
  )
  const body = await response.text()
  assert.equal(response.status, 200)
  assert.match(body, /A completion on dontbe\.online/)
}

globalThis.fetch = realFetch
clearEnv()

console.log('Share metadata checks passed: invalid, unconfigured, public, private, outage.')
