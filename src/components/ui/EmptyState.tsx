import type { ReactNode } from 'react'

interface EmptyStateProps {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ eyebrow, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={className ?? 'border border-dashed border-ink/25 px-6 py-16 text-center'}>
      {eyebrow ? <p className="label mb-3 text-ink/50">{eyebrow}</p> : null}
      <h2 className="font-display text-2xl leading-tight">{title}</h2>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink/60">{description}</p>
      ) : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  )
}
