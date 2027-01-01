export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

interface ShareInput {
  title: string
  text: string
  url: string
}

export async function shareLink(input: ShareInput): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(input)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
    }
  }

  try {
    await navigator.clipboard.writeText(input.url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
