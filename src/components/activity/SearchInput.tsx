import { Search, X } from 'lucide-react'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search by activity name',
}: SearchInputProps) {
  return (
    <div className="relative">
      <label htmlFor="activity-search" className="sr-only">
        Search activities
      </label>
      <Search
        size={17}
        strokeWidth={1.7}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40"
        aria-hidden="true"
      />
      <input
        id="activity-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field h-12 pr-11 pl-10"
        autoComplete="off"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 p-2 text-ink/40 transition hover:text-ink"
          aria-label="Clear search"
        >
          <X size={16} />
        </button>
      ) : null}
    </div>
  )
}
