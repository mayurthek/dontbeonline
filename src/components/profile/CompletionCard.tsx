import { ArrowUpRight, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Completion } from '../../types'
import { categoryMeta } from '../../data/meta'
import { formatDate, padIndex } from '../../lib/format'

export function CompletionCard({
  completion,
  index = 0,
}: {
  completion: Completion
  index?: number
}) {
  const activity = completion.activity
  const category = activity ? categoryMeta[activity.category] : null

  return (
    <Link
      to={`/c/${completion.shareToken}`}
      className="group flex flex-col border border-ink/15 bg-paper transition-colors hover:border-ink"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-ink/5">
        {completion.photoUrl ? (
          <img
            src={completion.photoUrl}
            alt={activity ? `Photo from ${activity.title}` : 'Completion photo'}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : category && activity ? (
          <div className={`flex h-full flex-col justify-between p-4 ${category.panel}`}>
            <span className="font-mono text-[10px] tracking-[0.12em] uppercase">
              {category.label}
            </span>
            <span className="font-display text-5xl leading-none font-medium tracking-[-0.04em]">
              {category.short}
            </span>
          </div>
        ) : null}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
          <span className="bg-ink/80 px-2 py-1 font-mono text-[10px] tracking-[0.08em] text-paper uppercase">
            +{completion.pointsEarned} pts
          </span>
          {!completion.isPublic ? (
            <span className="inline-flex items-center gap-1 bg-paper px-2 py-1 font-mono text-[9px] tracking-[0.08em] text-ink/60 uppercase">
              <Lock size={9} aria-hidden="true" />
              Private
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="font-mono text-[10px] tracking-[0.1em] text-ink/40 uppercase">
          {padIndex(index)} · {formatDate(completion.completedAt)}
        </p>
        <h3 className="font-display text-lg leading-tight">
          {activity?.title ?? 'An activity'}
        </h3>
        <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[11px] text-ink/45 transition group-hover:text-ink">
          View completion
          <ArrowUpRight size={13} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
