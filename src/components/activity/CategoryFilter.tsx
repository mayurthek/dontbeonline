import type { Category } from '../../types'
import { categories } from '../../data/meta'
import { cn } from '../../lib/cn'

interface CategoryFilterProps {
  value: Category | 'all'
  onChange: (value: Category | 'all') => void
  className?: string
}

export function CategoryFilter({ value, onChange, className }: CategoryFilterProps) {
  return (
    <div className={cn('no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1', className)}>
      <button
        type="button"
        onClick={() => onChange('all')}
        aria-pressed={value === 'all'}
        className={cn(
          'shrink-0 border px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase transition',
          value === 'all'
            ? 'border-ink bg-ink text-paper'
            : 'border-ink/20 text-ink/60 hover:border-ink/50 hover:text-ink',
        )}
      >
        All
      </button>
      {categories.map((category) => (
        <button
          key={category.value}
          type="button"
          onClick={() => onChange(category.value)}
          aria-pressed={value === category.value}
          className={cn(
            'shrink-0 border px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase transition',
            value === category.value
              ? 'border-ink bg-ink text-paper'
              : 'border-ink/20 text-ink/60 hover:border-ink/50 hover:text-ink',
          )}
        >
          {category.label}
        </button>
      ))}
    </div>
  )
}
