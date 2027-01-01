import { cn } from '../../lib/cn'

export function LogoMark({
  className,
  inverted = false,
}: {
  className?: string
  inverted?: boolean
}) {
  return (
    <svg
      viewBox="0 0 64 56"
      className={cn('h-7 w-8', className)}
      aria-hidden="true"
      focusable="false"
    >
      <g fill={inverted ? '#F5F2E9' : '#20251F'}>
        <rect x="2" y="16" width="22" height="22" rx="5" transform="rotate(-8 13 27)" />
        <rect x="23" y="4" width="24" height="24" rx="5" transform="rotate(6 35 16)" />
        <rect x="36" y="28" width="24" height="24" rx="5" transform="rotate(-5 48 40)" />
      </g>
      <g fill={inverted ? '#20251F' : '#F5F2E9'}>
        <circle cx="12" cy="27" r="2.4" />
        <circle cx="30" cy="12" r="2.4" />
        <circle cx="40" cy="20" r="2.4" />
        <circle cx="43" cy="38" r="2.4" />
        <circle cx="52" cy="38" r="2.4" />
        <circle cx="43" cy="46" r="2.4" />
      </g>
    </svg>
  )
}

export function Logo({
  inverted = false,
  className,
}: {
  inverted?: boolean
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark inverted={inverted} />
      <span
        className={cn(
          'font-display text-[17px] leading-none font-medium tracking-[-0.02em]',
          inverted ? 'text-paper' : 'text-ink',
        )}
      >
        dontbe<span className={inverted ? 'text-acid' : 'text-moss'}>.</span>online
      </span>
    </span>
  )
}
