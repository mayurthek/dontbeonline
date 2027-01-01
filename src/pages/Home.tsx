import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActivityCard } from '../components/activity/ActivityCard'
import { Skeleton } from '../components/ui/Skeleton'
import { buttonStyles } from '../components/ui/Button'
import { categories } from '../data/meta'
import { useActivities } from '../lib/queries'
import { useDocumentMeta } from '../lib/meta'

export function Home() {
  useDocumentMeta({
    description:
      'Less scrolling. More living. Find something to do offline and earn points for actually doing it.',
  })

  const { data: activities = [], isLoading } = useActivities()
  const featured = activities.filter((activity) => activity.isFeatured).slice(0, 4)
  const counts = categories.map((category) => ({
    ...category,
    count: activities.filter((activity) => activity.category === category.value).length,
  }))

  return (
    <div>
      <section className="container-page pt-12 pb-14 md:pt-20 md:pb-20">
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-8">
            <p className="label mb-6 text-ink/50 rise">A website that wants you to leave</p>
            <h1 className="font-display text-[clamp(3.4rem,10.5vw,8.4rem)] leading-[0.86] font-medium tracking-[-0.055em] rise rise-1">
              don’t be
              <br />
              <span className="bg-acid px-1.5 pr-3">online.</span>
            </h1>
            <p className="mt-7 max-w-md text-[15px] leading-7 text-ink/70 rise rise-2 md:text-base">
              Find something to do in the real world. Do it. Take a photo. Earn
              points for having a life instead of a feed.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3 rise rise-3">
              <Link to="/explore" className={buttonStyles('primary', 'lg')}>
                Find something to do
                <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className={buttonStyles('ghost', 'lg')}>
                How it works
              </a>
            </div>
          </div>

          <div className="md:col-span-3 md:col-start-10">
            <dl className="grid grid-cols-3 gap-4 border-t border-ink/20 pt-4 md:grid-cols-1 md:gap-0">
              <div className="md:border-b md:border-ink/15 md:py-4">
                <dt className="label text-ink/45">Activities</dt>
                <dd className="mt-1 font-display text-3xl leading-none">
                  {isLoading ? '—' : activities.length}
                </dd>
              </div>
              <div className="md:border-b md:border-ink/15 md:py-4">
                <dt className="label text-ink/45">Categories</dt>
                <dd className="mt-1 font-display text-3xl leading-none">6</dd>
              </div>
              <div className="md:py-4">
                <dt className="label text-ink/45">Feeds</dt>
                <dd className="mt-1 font-display text-3xl leading-none">0</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="border-y border-ink/15 bg-acid">
        <div className="container-page no-scrollbar flex items-center gap-8 overflow-x-auto py-3 font-mono text-[10px] tracking-[0.18em] whitespace-nowrap text-ink uppercase">
          <span>No feed</span>
          <span aria-hidden="true">·</span>
          <span>No likes</span>
          <span aria-hidden="true">·</span>
          <span>Real points</span>
          <span aria-hidden="true">·</span>
          <span>Real sunlight</span>
          <span aria-hidden="true">·</span>
          <span>Come back with a story</span>
        </div>
      </div>

      <section className="container-page py-14 md:py-20">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="label mb-2 text-ink/45">Start here</p>
            <h2 className="font-display text-3xl leading-none tracking-[-0.03em] md:text-4xl">
              Four ways to leave the house
            </h2>
          </div>
          <Link
            to="/explore"
            className="hidden items-center gap-1.5 text-[13px] text-ink/60 transition hover:text-ink sm:inline-flex"
          >
            All {activities.length || 'the'} activities
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-12">
            <Skeleton className="h-96 md:col-span-7" />
            <Skeleton className="h-96 md:col-span-5" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-12">
            {featured.map((activity, index) => (
              <div
                key={activity.id}
                className={
                  index === 0 || index === 3
                    ? 'md:col-span-7'
                    : 'md:col-span-5'
                }
              >
                <ActivityCard
                  activity={activity}
                  index={activities.indexOf(activity)}
                  large={index < 2}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="container-page pb-14 md:pb-20">
        <div className="mb-4 flex items-end justify-between">
          <p className="label text-ink/45">Browse by mood</p>
          <span className="font-mono text-[10px] tracking-[0.1em] text-ink/40 uppercase">
            6 categories
          </span>
        </div>
        <div className="border-b border-ink/15">
          {counts.map((category, index) => (
            <Link
              key={category.value}
              to={`/explore?category=${category.value}`}
              className="group grid grid-cols-12 items-center gap-3 border-t border-ink/15 py-5 transition-colors hover:bg-ink/[0.03]"
            >
              <span className="col-span-2 font-mono text-[10px] tracking-[0.12em] text-ink/35 sm:col-span-1">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="col-span-7 font-display text-[clamp(1.5rem,3.5vw,2.6rem)] leading-none tracking-[-0.03em] transition-transform duration-300 group-hover:translate-x-1 sm:col-span-5">
                {category.label}
              </span>
              <span className="col-span-3 hidden text-sm leading-5 text-ink/55 md:block">
                {category.blurb}
              </span>
              <span className="col-span-2 flex items-center justify-end gap-3 sm:col-span-3">
                <span className="hidden font-mono text-[10px] tracking-[0.1em] text-ink/40 uppercase sm:inline">
                  {category.count} things
                </span>
                <ArrowUpRight
                  size={20}
                  strokeWidth={1.4}
                  className="text-ink/40 transition group-hover:text-ink"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="container-page pb-14 md:pb-20">
        <div className="grid gap-8 border border-ink/15 p-6 sm:p-10 md:grid-cols-3 md:gap-10">
          {[
            {
              title: 'Find something',
              copy: 'Browse 36 things to do. Filter by mood, time or difficulty. No account needed to look.',
            },
            {
              title: 'Do it for real',
              copy: 'Leave the screen. Do the thing. It does not need to be impressive, it needs to happen.',
            },
            {
              title: 'Prove it',
              copy: 'Open the camera, take a photo, submit it. Points land on your profile. Share it if you want.',
            },
          ].map((step, index) => (
            <div key={step.title}>
              <p className="font-mono text-[11px] tracking-[0.14em] text-clay">
                0{index + 1}
              </p>
              <h3 className="mt-3 font-display text-2xl leading-tight">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink/60">{step.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ink text-paper">
        <div className="container-page grid gap-8 py-14 md:grid-cols-12 md:py-20">
          <div className="md:col-span-8">
            <p className="label mb-5 text-paper/40">A gentle reminder</p>
            <h2 className="font-display text-[clamp(2.2rem,6vw,4.6rem)] leading-[0.95] tracking-[-0.04em]">
              The internet will still be here.
              <br />
              <span className="text-acid">Go outside.</span>
            </h2>
          </div>
          <div className="flex items-end md:col-span-4 md:justify-end">
            <Link to="/explore" className={buttonStyles('acid', 'lg')}>
              Pick something
              <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
