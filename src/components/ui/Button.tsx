import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'acid' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

// oxlint-disable-next-line react/only-export-components
export function buttonStyles(variant: Variant = 'primary', size: Size = 'md'): string {
  const base =
    'inline-flex select-none items-center justify-center gap-2 rounded-[4px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45'
  const variants: Record<Variant, string> = {
    primary: 'bg-ink text-paper hover:bg-moss',
    acid: 'bg-acid text-ink hover:bg-ink hover:text-paper',
    outline: 'border border-ink text-ink hover:bg-ink hover:text-paper',
    ghost: 'text-ink hover:bg-ink/5',
    danger: 'border border-clay text-clay hover:bg-clay hover:text-paper',
  }
  const sizes: Record<Size, string> = {
    sm: 'h-9 px-3 text-[13px]',
    md: 'h-11 px-5 text-sm',
    lg: 'h-13 px-6 text-[15px]',
  }
  return cn(base, variants[variant], sizes[size])
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant
  size?: Size
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonStyles(variant, size), className)}
      {...props}
    />
  )
}
