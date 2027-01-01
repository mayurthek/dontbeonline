import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface FieldShellProps {
  label: string
  hint?: string
  error?: string
  htmlFor: string
  children: ReactNode
}

function FieldShell({ label, hint, error, htmlFor, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="label text-ink/60">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[12px] leading-5 text-clay" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-[12px] leading-5 text-ink/50">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface InputProps extends ComponentProps<'input'> {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <input
        id={inputId}
        className={cn('field', error && 'field-error', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
    </FieldShell>
  )
}

interface TextareaProps extends ComponentProps<'textarea'> {
  label: string
  hint?: string
  error?: string
}

export function Textarea({ label, hint, error, id, className, ...props }: TextareaProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <textarea
        id={inputId}
        className={cn('field min-h-28 resize-y', error && 'field-error', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
    </FieldShell>
  )
}
