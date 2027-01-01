import { writeFileSync } from 'node:fs'
import { activities } from '../src/data/activities'

const site = (process.env.VITE_SITE_URL ?? 'https://dontbe.online').replace(/\/$/, '')
const today = new Date().toISOString().slice(0, 10)

const staticRoutes = ['/', '/explore', '/privacy', '/terms']

const urls = [
  ...staticRoutes.map(
    (route) => `  <url>
    <loc>${site}${route}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${route === '/' ? '1.0' : '0.6'}</priority>
  </url>`,
  ),
  ...activities.map(
    (activity) => `  <url>
    <loc>${site}/activities/${activity.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`,
  ),
].join('\n')

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`

writeFileSync('public/sitemap.xml', xml)
console.log(`Wrote public/sitemap.xml with ${urls.split('<url>').length - 1} URLs.`)
