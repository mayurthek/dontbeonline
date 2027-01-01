/**
 * Vercel Edge Function: crawler-facing metadata for /c/:token.
 *
 * Humans still get the React app. `vercel.json` rewrites only known bot
 * user-agents here, so social crawlers see real OG tags without shipping a
 * server-rendered SPA.
 *
 * Uses the public anon key, so RLS still applies: private completions return
 * a generic noindex page.
 */

export const config = { runtime: 'edge' }

const DEFAULT_SITE = 'https://dontbe.online'

function escapeHtml(value = '') {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  )
}

function page({ title, description, image, canonical, privatePage = false }) {
  const imageTags = image
    ? `<meta property="og:image" content="${escapeHtml(image)}">
    <meta name="twitter:image" content="${escapeHtml(image)}">`
    : ''

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="${privatePage ? 'noindex, nofollow' : 'index, follow'}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="dontbe.online">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    ${imageTags}
    <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="theme-color" content="#F5F2E9">
    <style>
      :root { color-scheme: light; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #F5F2E9;
        color: #20251F;
        font: 16px/1.6 Inter, ui-sans-serif, system-ui, sans-serif;
      }
      main { width: min(36rem, calc(100% - 2.5rem)); padding: 3rem 0; }
      p { color: #20251F99; }
      .eyebrow {
        font: 500 11px/1 "IBM Plex Mono", ui-monospace, monospace;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: #20251F80;
      }
      h1 { margin: 0.75rem 0 0; font-size: clamp(2rem, 6vw, 3.4rem); line-height: 0.98; letter-spacing: -0.04em; }
      a { display: inline-block; margin-top: 1.5rem; padding: 0.85rem 1.25rem; background: #20251F; color: #F5F2E9; text-decoration: none; }
      img { width: 100%; height: auto; margin-top: 1.5rem; border: 1px solid #20251F26; }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">${privatePage ? 'Private' : 'A completion on dontbe.online'}</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(description)}</p>
      ${image ? `<img src="${escapeHtml(image)}" alt="">` : ''}
      <a href="${escapeHtml(canonical)}">${privatePage ? 'Explore activities' : 'Open this completion'}</a>
    </main>
  </body>
</html>`
}

async function signedPhotoUrl(supabaseUrl, anonKey, photoPath) {
  if (!photoPath) return null

  const path = photoPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')

  try {
    const response = await fetch(
      `${supabaseUrl}/storage/v1/object/sign/completion-photos/${path}`,
      {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 3600 }),
      },
    )
    if (!response.ok) return null
    const data = await response.json()
    if (!data?.signedURL) return null
    return data.signedURL.startsWith('http')
      ? data.signedURL
      : `${supabaseUrl}${data.signedURL}`
  } catch {
    return null
  }
}

export default async function handler(request) {
  const siteUrl = (process.env.VITE_SITE_URL ?? DEFAULT_SITE).replace(/\/$/, '')
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? ''
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? ''

  const requestUrl = new URL(request.url)
  const token =
    requestUrl.searchParams.get('token') ??
    requestUrl.pathname.match(/^\/c\/([^/]+)\/?$/)?.[1] ??
    ''
  const canonical = `${siteUrl}/c/${token}`

  if (!/^[0-9a-f]{18}$/.test(token)) {
    return new Response(
      page({
        title: 'This completion is private or gone.',
        description: 'The link may be wrong, or the person who shared it made it private.',
        canonical,
        privatePage: true,
      }),
      {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  if (!supabaseUrl || !anonKey) {
    return new Response(
      page({
        title: 'A completion on dontbe.online',
        description: 'Someone did something offline. Go and do something too.',
        canonical,
      }),
      {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
      },
    )
  }

  const select =
    'share_token,is_public,points_earned,completed_at,photo_path,activity:activities(title,short_description),profile:profiles(username,display_name)'

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/completions?share_token=eq.${encodeURIComponent(token)}&select=${encodeURIComponent(select)}`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          Accept: 'application/json',
        },
      },
    )

    if (!response.ok) throw new Error(`Supabase returned ${response.status}`)
    const rows = await response.json()
    const completion = Array.isArray(rows) ? rows[0] : null

    if (!completion || !completion.is_public) {
      return new Response(
        page({
          title: 'This completion is private or gone.',
          description: 'The link may be wrong, or the person who shared it made it private.',
          canonical,
          privatePage: true,
        }),
        {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        },
      )
    }

    const activityTitle = completion.activity?.title ?? 'Something offline'
    const title = `${activityTitle} — dontbe.online`
    const description = `${completion.points_earned} points for doing something offline. ${
      completion.activity?.short_description ?? ''
    }`.trim()
    const image = await signedPhotoUrl(
      supabaseUrl,
      anonKey,
      completion.photo_path,
    )

    return new Response(
      page({
        title,
        description,
        image,
        canonical,
      }),
      {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
      },
    )
  } catch {
    return new Response(
      page({
        title: 'A completion on dontbe.online',
        description: 'Someone did something offline. Go and do something too.',
        canonical,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, s-maxage=60',
        },
      },
    )
  }
}
