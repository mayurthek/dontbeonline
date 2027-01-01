import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { CompletionCard } from '../components/profile/CompletionCard'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import { buttonStyles } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'
import { useCompletions } from '../lib/queries'
import { useDocumentMeta } from '../lib/meta'
import { plural } from '../lib/format'

export function MyActivities() {
  useDocumentMeta({ title: 'My activities', noindex: true })
  const { user } = useAuth()
  const { data: completions = [], isLoading } = useCompletions(user?.id)

  if (isLoading) return <PageLoader />

  const totalEarned = completions.reduce(
    (sum, completion) => sum + completion.pointsEarned,
    0,
  )

  return (
    <div className="container-page py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink/15 pb-7">
        <div>
          <p className="label mb-3 text-ink/45">My activities</p>
          <h1 className="font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.92] font-medium tracking-[-0.045em]">
            Things you did
            <br />
            instead.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-ink/60">
            {completions.length === 0
              ? 'An empty archive, for now. That is not a bad place to start.'
              : `${completions.length} ${plural(completions.length, 'activity', 'activities')} completed. ${totalEarned} points earned. Keep going.`}
          </p>
        </div>

        <div className="flex gap-3">
          <div className="border border-ink/15 px-5 py-4">
            <p className="label text-ink/40">Points</p>
            <p className="mt-1 font-display text-3xl leading-none">
              {user?.profile.totalPoints ?? 0}
            </p>
          </div>
          <div className="bg-acid px-5 py-4">
            <p className="label text-ink/55">Done</p>
            <p className="mt-1 font-display text-3xl leading-none">{completions.length}</p>
          </div>
        </div>
      </div>

      <div className="pt-8">
        {completions.length === 0 ? (
          <EmptyState
            eyebrow="Nothing here yet"
            title="Your proof of life is empty."
            description="Pick something small, go and do it, and take a photo. The first one is the hardest."
            action={
              <Link to="/explore" className={buttonStyles('primary')}>
                Find something to do
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="label text-ink/40">Newest first</p>
              {user?.profile.isPublic ? (
                <Link
                  to={`/u/${user.profile.username}`}
                  className="text-[12px] text-ink/50 underline underline-offset-4 transition hover:text-ink"
                >
                  View public profile
                </Link>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {completions.map((completion, index) => (
                <CompletionCard key={completion.id} completion={completion} index={index} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
