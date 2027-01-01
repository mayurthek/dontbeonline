import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ActivityCard } from '../components/activity/ActivityCard'
import { CategoryFilter } from '../components/activity/CategoryFilter'
import { SearchInput } from '../components/activity/SearchInput'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { Button } from '../components/ui/Button'
import type { Category } from '../types'
import { useActivities } from '../lib/queries'
import { useDocumentMeta } from '../lib/meta'

export function Explore() {
  useDocumentMeta({
    title: 'Explore',
    description:
      'Browse 36 real-world activities by category, time and difficulty. No account needed to look.',
  })

  const { data: activities = [], isLoading, isError } = useActivities()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')

  useEffect(() => {
    // Keep the input in sync when the URL changes (back/forward, shared links).
    // oxlint-disable-next-line react/set-state-in-effect
    setSearch(params.get('q') ?? '')
  }, [params])

  const rawCategory = params.get('category')
  const category: Category | 'all' =
    rawCategory && rawCategory !== 'all' ? (rawCategory as Category) : 'all'

  function updateSearch(value: string) {
    setSearch(value)
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value.trim()) next.set('q', value)
        else next.delete('q')
        return next
      },
      { replace: true },
    )
  }

  function updateCategory(value: Category | 'all') {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === 'all') next.delete('category')
        else next.set('category', value)
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearch('')
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('q')
        next.delete('category')
        return next
      },
      { replace: true },
    )
  }

  const query = search.trim().toLowerCase()
  const filtered = activities.filter((activity) => {
    const matchesCategory = category === 'all' || activity.category === category
    const matchesQuery =
      !query ||
      activity.title.toLowerCase().includes(query) ||
      activity.shortDescription.toLowerCase().includes(query)
    return matchesCategory && matchesQuery
  })

  return (
    <div className="container-page py-10 md:py-14">
      <header className="max-w-3xl">
        <p className="label mb-3 text-ink/45">Explore</p>
        <h1 className="font-display text-[clamp(2.6rem,6.5vw,4.6rem)] leading-[0.92] font-medium tracking-[-0.045em]">
          Find something
          <br />
          to do.
        </h1>
        <p className="mt-4 max-w-lg text-[15px] leading-7 text-ink/65">
          Thirty-six small reasons to close the laptop. Filter by mood, or search
          for the kind of afternoon you want.
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4 border-y border-ink/15 py-4 md:flex-row md:items-center md:justify-between">
        <CategoryFilter value={category} onChange={updateCategory} />
        <div className="w-full md:max-w-xs">
          <SearchInput value={search} onChange={updateSearch} />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="label text-ink/45" aria-live="polite">
          {isLoading
            ? 'Loading activities'
            : `${filtered.length} ${filtered.length === 1 ? 'activity' : 'activities'}`}
        </p>
        {query || category !== 'all' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[360px]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          className="mt-4 border border-dashed border-clay/50 px-6 py-16 text-center"
          title="The activities did not load."
          description="Something went wrong on the way here. Try refreshing the page."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          className="mt-4 border border-dashed border-ink/25 px-6 py-16 text-center"
          eyebrow="Nothing here"
          title="No activities match that."
          description="Try a different category, or a shorter search."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Show everything
            </Button>
          }
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              index={activities.indexOf(activity)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
