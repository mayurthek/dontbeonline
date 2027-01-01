import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, ArrowUpRight, Globe, Lock, Share2 } from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import { buttonStyles } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { categoryMeta } from '../data/meta'
import { api } from '../lib/api'
import { siteUrl } from '../lib/config'
import { formatDate } from '../lib/format'
import { useDocumentMeta } from '../lib/meta'
import { useSharedCompletion } from '../lib/queries'
import { shareLink } from '../lib/share'

export function SharedCompletion() {
  const { token } = useParams()
  const { user } = useAuth()
  const { data: completion, isLoading } = useSharedCompletion(token)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [sharing, setSharing] = useState(false)
  const [override, setOverride] = useState<{ id: string; isPublic: boolean } | null>(null)
  const [updating, setUpdating] = useState(false)

  const isPublic =
    completion && override?.id === completion.id ? override.isPublic : completion?.isPublic

  useDocumentMeta({
    title: completion?.activity ? `${completion.activity.title} — completed` : 'A completion',
    description: completion
      ? `${completion.pointsEarned} points for doing something offline.`
      : 'A completion on dontbe.online.',
    image: isPublic ? (completion?.photoUrl ?? undefined) : undefined,
    noindex: Boolean(completion && !isPublic),
  })

  if (isLoading) return <PageLoader />

  if (!completion) {
    return (
      <div className="container-page py-16">
        <EmptyState
          eyebrow="Link unavailable"
          title="This completion is private or gone."
          description="The link may be wrong, or the person who shared it has made it private."
          action={
            <Link to="/explore" className={buttonStyles('primary')}>
              Explore activities
            </Link>
          }
        />
      </div>
    )
  }

  const activity = completion.activity
  const category = activity ? categoryMeta[activity.category] : null
  const url = `${siteUrl}/c/${completion.shareToken}`
  const isOwner = user?.id === completion.userId

  async function share() {
    if (!isPublic) return
    setSharing(true)
    const outcome = await shareLink({
      title: activity?.title ?? 'A completion on dontbe.online',
      text: `${completion?.pointsEarned ?? 0} points for doing something offline.`,
      url,
    })
    setSharing(false)
    if (outcome === 'copied') toast('Share link copied.', 'success')
    if (outcome === 'failed') toast('Could not share the link.', 'error')
  }

  async function toggleVisibility() {
    if (!completion) return
    setUpdating(true)
    try {
      const updated = await api.setCompletionVisibility(completion.id, !isPublic)
      setOverride({ id: updated.id, isPublic: updated.isPublic })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['share', completion.shareToken] }),
        queryClient.invalidateQueries({ queryKey: ['completions'] }),
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
      ])
      toast(
        updated.isPublic
          ? 'This completion is public again.'
          : 'This completion is private. The link no longer works for other people.',
        'success',
      )
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not change visibility.', 'error')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="container-page py-10 md:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="label text-ink/45">A completion on dontbe.online</p>
          {!isPublic ? (
            <span className="inline-flex items-center gap-1 border border-ink/20 px-2 py-1 font-mono text-[9px] tracking-[0.1em] text-ink/50 uppercase">
              <Lock size={10} aria-hidden="true" />
              Private
            </span>
          ) : null}
        </div>

        <div className="grid border border-ink/15 md:grid-cols-12">
          <div className="relative min-h-[320px] bg-ink md:col-span-7 md:min-h-[520px]">
            {completion.photoUrl ? (
              <img
                src={completion.photoUrl}
                alt={activity ? `Photo from ${activity.title}` : 'Completion photo'}
                className="h-full w-full object-cover"
              />
            ) : category && activity ? (
              <div className={`flex h-full min-h-[320px] flex-col justify-between p-6 ${category.panel}`}>
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase">
                  {category.label}
                </span>
                <span className="font-display text-[6rem] leading-none font-medium tracking-[-0.05em] opacity-80">
                  {category.short}
                </span>
              </div>
            ) : null}

            <span className="absolute top-4 right-4 bg-acid px-2.5 py-1.5 font-mono text-[10px] tracking-[0.1em] text-ink uppercase">
              +{completion.pointsEarned} pts
            </span>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-5 md:p-8">
            <div>
              <p className="label mb-4 text-ink/40">
                {activity ? category?.label : 'Activity'}
              </p>
              <h1 className="font-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-[1.02] tracking-[-0.03em]">
                {activity?.title ?? 'Something offline'}
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink/60">
                {activity?.shortDescription ??
                  'A real thing, done in the real world, with a photo to prove it.'}
              </p>

              <dl className="mt-6 space-y-2.5 border-t border-ink/10 pt-5 text-[12px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/45">Completed</dt>
                  <dd>{formatDate(completion.completedAt)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/45">Points</dt>
                  <dd>{completion.pointsEarned}</dd>
                </div>
                {completion.user ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink/45">By</dt>
                    <dd>
                      <Link
                        to={`/u/${completion.user.username}`}
                        className="underline underline-offset-2"
                      >
                        @{completion.user.username}
                      </Link>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="mt-8 space-y-3">
              {activity ? (
                <Link
                  to={`/activities/${activity.slug}`}
                  className={`${buttonStyles('primary', 'md')} w-full`}
                >
                  Do this too
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : null}
              {isPublic ? (
                <button
                  type="button"
                  onClick={() => void share()}
                  disabled={sharing}
                  className={`${buttonStyles('outline', 'md')} w-full`}
                >
                  <Share2 size={15} aria-hidden="true" />
                  {sharing ? 'Sharing…' : 'Share this'}
                </button>
              ) : (
                <p className="border border-ink/15 bg-ink/[0.03] px-4 py-3 text-center text-[12px] leading-5 text-ink/55">
                  This completion is private. Only you can open this page.
                </p>
              )}
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => void toggleVisibility()}
                  disabled={updating}
                  className={`${buttonStyles('ghost', 'md')} w-full`}
                >
                  {isPublic ? (
                    <Lock size={15} aria-hidden="true" />
                  ) : (
                    <Globe size={15} aria-hidden="true" />
                  )}
                  {updating
                    ? 'Updating…'
                    : isPublic
                      ? 'Make this private'
                      : 'Make this public again'}
                </button>
              ) : null}
              <Link
                to="/explore"
                className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-ink/45 transition hover:text-ink"
              >
                Find your own thing
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center">
          <p className="max-w-md text-[12px] leading-5 text-ink/45">
            This is one person’s receipt. The points are for doing the thing, not for
            collecting the points.
          </p>
          <p className="font-mono text-[10px] tracking-[0.12em] text-ink/30 uppercase">
            dontbe.online
          </p>
        </div>
      </div>
    </div>
  )
}
