import { ArrowLeft, ArrowUpRight, Camera, Check, Clock, Share2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { DifficultyBadge, PointsPill } from '../components/activity/ActivityCard'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import { buttonStyles } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'
import { categoryMeta, difficultyMeta } from '../data/meta'
import { formatDate, formatMinutes } from '../lib/format'
import { useActivity, useActivityCompletion } from '../lib/queries'
import { useDocumentMeta } from '../lib/meta'

export function ActivityDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const { data: activity, isLoading } = useActivity(slug)
  const { data: completion } = useActivityCompletion(user?.id, activity?.id)

  useDocumentMeta({
    title: activity?.title ?? 'Activity',
    description: activity?.shortDescription,
  })

  if (isLoading) return <PageLoader />

  if (!activity) {
    return (
      <div className="container-page py-16">
        <EmptyState
          eyebrow="404"
          title="That activity does not exist."
          description="It may have been moved, or it never existed in the first place."
          action={
            <Link to="/explore" className={buttonStyles('primary')}>
              Back to explore
            </Link>
          }
        />
      </div>
    )
  }

  const category = categoryMeta[activity.category]
  const difficulty = difficultyMeta[activity.difficulty]
  const completeHref = `/activities/${activity.slug}/complete`

  return (
    <div className="container-page py-8 md:py-12">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-[13px] text-ink/55 transition hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        All activities
      </Link>

      <div
        className={`mt-5 overflow-hidden border border-ink/15 p-6 md:p-10 ${category.panel}`}
      >
        <div className="flex items-start justify-between gap-4 font-mono text-[10px] tracking-[0.14em] uppercase">
          <span>{category.label}</span>
          <span className="opacity-70">{formatMinutes(activity.estimatedMinutes)}</span>
        </div>

        <div className="mt-10 flex items-end justify-between gap-6 md:mt-16">
          <div className="max-w-3xl">
            <p className="label mb-3 opacity-60">Activity</p>
            <h1 className="font-display text-[clamp(2.2rem,5.4vw,4.4rem)] leading-[0.96] font-medium tracking-[-0.04em]">
              {activity.title}
            </h1>
          </div>
          <span
            className="hidden font-display text-[9rem] leading-[0.65] font-medium tracking-[-0.06em] opacity-20 lg:block"
            aria-hidden="true"
          >
            {category.short}
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-ink/15 pb-5">
            <span className="font-mono text-[10px] tracking-[0.12em] text-ink/45 uppercase">
              {category.label}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-ink/45 uppercase">
              <Clock size={12} strokeWidth={1.8} aria-hidden="true" />
              {formatMinutes(activity.estimatedMinutes)}
            </span>
            <DifficultyBadge difficulty={activity.difficulty} />
            <PointsPill points={activity.points} />
          </div>

          <section className="pt-6">
            <h2 className="label mb-3 text-ink/45">What it is</h2>
            <div className="prose-editorial">
              <p>{activity.description}</p>
            </div>
          </section>

          <section className="pt-8">
            <h2 className="label mb-4 text-ink/45">How to do it</h2>
            <ol className="border-t border-ink/15">
              {activity.instructions.map((instruction, index) => (
                <li
                  key={instruction}
                  className="flex gap-4 border-b border-ink/10 py-4 text-[15px] leading-6 text-ink/75"
                >
                  <span className="mt-0.5 font-mono text-[11px] tracking-[0.08em] text-clay">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {instruction}
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-8 border border-ink/15 bg-moss/10 p-5">
            <p className="label mb-2 text-ink/50">Before you go</p>
            <p className="text-[13px] leading-6 text-ink/65">
              Stay safe, respect other people and follow local rules. Only submit
              this if you actually did it. Your photo is stored privately and appears
              on your profile while it is public. You can make a completion private
              from its own page.
            </p>
          </section>
        </div>

        <aside className="lg:col-span-4">
          <div className="border border-ink/15 lg:sticky lg:top-24">
            <div className="bg-acid p-6">
              <p className="label text-ink/60">You earn</p>
              <p className="mt-2 font-display text-6xl leading-none tracking-[-0.04em]">
                {activity.points}
                <span className="ml-2 font-mono text-xs tracking-[0.1em] uppercase">
                  pts
                </span>
              </p>
            </div>

            <div className="space-y-5 p-6">
              <dl className="space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">Time</dt>
                  <dd>{formatMinutes(activity.estimatedMinutes)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">Difficulty</dt>
                  <dd>{difficulty.label}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink/50">Completions</dt>
                  <dd>One per activity</dd>
                </div>
              </dl>

              {completion ? (
                <div className="space-y-3 border-t border-ink/15 pt-5">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Check size={16} className="text-moss" aria-hidden="true" />
                    Done on {formatDate(completion.completedAt)}
                  </p>
                  <Link
                    to={`/c/${completion.shareToken}`}
                    className={`${buttonStyles('outline', 'md')} w-full`}
                  >
                    <Share2 size={15} aria-hidden="true" />
                    View your completion
                  </Link>
                  <Link to="/explore" className={`${buttonStyles('ghost', 'sm')} w-full`}>
                    Find another
                  </Link>
                </div>
              ) : user ? (
                <div className="space-y-2 border-t border-ink/15 pt-5">
                  <Link to={completeHref} className={`${buttonStyles('primary', 'lg')} w-full`}>
                    <Camera size={17} aria-hidden="true" />
                    Complete activity
                  </Link>
                  <p className="text-center text-[11px] leading-5 text-ink/45">
                    You will need to take a photo as proof.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 border-t border-ink/15 pt-5">
                  <Link
                    to={`/login?next=${encodeURIComponent(completeHref)}`}
                    className={`${buttonStyles('primary', 'lg')} w-full`}
                  >
                    Sign in to complete
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                  <p className="text-center text-[11px] leading-5 text-ink/45">
                    Browsing is free. Points need an account.
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
