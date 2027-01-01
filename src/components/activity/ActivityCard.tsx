import { ArrowUpRight, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Activity, Difficulty } from '../../types'
import { categoryMeta, difficultyMeta } from '../../data/meta'
import { cn } from '../../lib/cn'
import { formatMinutes, padIndex } from '../../lib/format'

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const meta = difficultyMeta[difficulty]
  const dot =
    difficulty === 'easy'
      ? 'bg-moss'
      : difficulty === 'medium'
        ? 'bg-acid'
        : difficulty === 'hard'
          ? 'bg-clay'
          : 'bg-ink'

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-ink/55 uppercase">
      <span className={cn('h-1.5 w-1.5', dot)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function PointsPill({ points, className }: { points: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center bg-acid px-2 py-1 font-mono text-[10px] tracking-[0.08em] text-ink uppercase',
        className,
      )}
    >
      {points} pts
    </span>
  )
}

interface ActivityCardProps {
  activity: Activity
  index?: number
  large?: boolean
}

export function ActivityCard({ activity, index = 0, large = false }: ActivityCardProps) {
  const category = categoryMeta[activity.category]

  return (
    <Link
      to={`/activities/${activity.slug}`}
      className="group flex flex-col border border-ink/15 bg-paper transition-colors hover:border-ink focus-visible:border-ink"
    >
      <div
        className={cn(
          'relative flex flex-col justify-between overflow-hidden p-5',
          category.panel,
          large ? 'h-60 sm:h-72' : 'h-44',
        )}
      >
        <div className="flex items-start justify-between font-mono text-[10px] tracking-[0.14em] uppercase">
          <span>{category.label}</span>
          <span className="opacity-70">{padIndex(index)}</span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <span
            className={cn(
              'font-display leading-[0.8] font-medium tracking-[-0.04em]',
              large ? 'text-[clamp(4rem,9vw,7rem)]' : 'text-[clamp(2.8rem,6vw,4.2rem)]',
            )}
          >
            {category.short}
          </span>
          <ArrowUpRight
            size={large ? 28 : 22}
            strokeWidth={1.4}
            className="mb-1 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3
          className={cn(
            'font-display leading-[1.12] tracking-[-0.015em]',
            large ? 'text-[clamp(1.6rem,2.6vw,2.2rem)]' : 'text-xl',
          )}
        >
          {activity.title}
        </h3>
        <p className="line-clamp-2 text-[13px] leading-5 text-ink/60">
          {activity.shortDescription}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
          <DifficultyBadge difficulty={activity.difficulty} />
          <span className="inline-flex items-center gap-3 font-mono text-[10px] tracking-[0.08em] text-ink/50 uppercase">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} strokeWidth={1.8} aria-hidden="true" />
              {formatMinutes(activity.estimatedMinutes)}
            </span>
            <span className="text-ink">{activity.points} pts</span>
          </span>
        </div>
      </div>
    </Link>
  )
}
