import { useEffect } from 'react'

interface DocumentMeta {
  title?: string
  description?: string
  image?: string
  noindex?: boolean
}

const DEFAULT_TITLE = "don't be online. — less scrolling, more living"
const DEFAULT_DESCRIPTION =
  'A website that wants you to leave. Find something to do in the real world, do it, prove it, earn points.'

function upsertMeta(selector: string, attrs: Record<string, string>): void {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  Object.entries(attrs).forEach(([key, value]) => element!.setAttribute(key, value))
}

export function useDocumentMeta({ title, description, image, noindex }: DocumentMeta): void {
  useEffect(() => {
    const resolvedTitle = title ? `${title} — dontbe.online` : DEFAULT_TITLE
    const resolvedDescription = description ?? DEFAULT_DESCRIPTION
    document.title = resolvedTitle

    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: resolvedDescription,
    })
    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: resolvedTitle,
    })
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: resolvedDescription,
    })
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: window.location.href,
    })
    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: image ? 'summary_large_image' : 'summary',
    })
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noindex ? 'noindex, nofollow' : 'index, follow',
    })

    if (image) {
      upsertMeta('meta[property="og:image"]', {
        property: 'og:image',
        content: image,
      })
      upsertMeta('meta[name="twitter:image"]', {
        name: 'twitter:image',
        content: image,
      })
    } else {
      document.head
        .querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')
        .forEach((element) => element.remove())
    }
  }, [title, description, image, noindex])
}
