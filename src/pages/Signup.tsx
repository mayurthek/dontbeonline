import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Mail } from 'lucide-react'
import { AuthLayout } from '../components/auth/AuthLayout'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Field'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import { isDemoMode } from '../lib/config'
import { useDocumentMeta } from '../lib/meta'
import { safeNext } from '../lib/navigation'
import { useUsernameAvailable } from '../lib/queries'

export function Signup() {
  useDocumentMeta({ title: 'Create an account', noindex: true })
  const { user, loading, refresh } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))

  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState(false)

  const usernameQuery = useUsernameAvailable(username)

  if (!loading && user) return <Navigate to={next} replace />

  const usernameValid = /^[a-z0-9_]{3,20}$/.test(username)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!usernameValid) {
      setError('Usernames need 3–20 lowercase letters, numbers or underscores.')
      return
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }

    setSubmitting(true)
    try {
      const result = await api.signUp({ email, password, username, displayName })
      if (result === 'confirm-email') {
        setConfirmEmail(true)
        return
      }
      await refresh()
      toast('Account made. Go and do something.', 'success')
      navigate(next, { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the account.')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmEmail) {
    return (
      <AuthLayout
        eyebrow="One more step"
        title={
          <>
            Check your
            <br />
            inbox.
          </>
        }
        intro="We sent a confirmation link. Open it on this device and you will land back here, signed in and ready to go."
      >
        <div className="border border-ink/15 p-6">
          <Mail size={22} strokeWidth={1.5} className="text-moss" aria-hidden="true" />
          <h2 className="mt-3 font-display text-2xl leading-tight">Confirm your email</h2>
          <p className="mt-2 text-sm leading-6 text-ink/60">
            The link was sent to <span className="text-ink">{email}</span>. If it does
            not arrive in a few minutes, check spam or try signing up again.
          </p>
          <Link to="/login" className="mt-5 inline-flex text-[13px] underline underline-offset-4">
            Back to sign in
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      eyebrow="Join in"
      title={
        <>
          Less scrolling.
          <br />
          More living.
        </>
      }
      intro="An account lets you record completions, earn points and keep a small archive of things you actually did."
    >
      <p className="label mb-2 text-ink/45">Create an account</p>
      <h2 className="font-display text-3xl leading-tight tracking-[-0.03em]">
        Start with one thing.
      </h2>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <Input
          label="Username"
          type="text"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value.toLowerCase())}
          hint={
            username.length === 0
              ? '3–20 characters. Lowercase letters, numbers, underscores.'
              : !usernameValid
                ? 'Use 3–20 lowercase letters, numbers or underscores.'
                : usernameQuery.isFetching
                  ? 'Checking availability…'
                  : usernameQuery.data
                    ? 'Available.'
                    : usernameQuery.data === false
                      ? 'That username is taken.'
                      : undefined
          }
          error={
            usernameValid && usernameQuery.data === false
              ? 'Pick a different username.'
              : undefined
          }
        />

        <Input
          label="Display name"
          type="text"
          autoComplete="name"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          hint="Optional. Your username shows if you leave this blank."
        />

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          hint="At least 8 characters."
        />

        {error ? (
          <p className="border border-clay bg-clay/10 px-3 py-2.5 text-[13px] text-ink/75" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Making your account…' : 'Make my account'}
          {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
        </Button>

        <p className="text-[11px] leading-5 text-ink/45">
          By joining you agree to the{' '}
          <Link to="/terms" className="underline underline-offset-2">
            terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      </form>

      {isDemoMode ? (
        <p className="mt-5 border border-ink/15 bg-moss/10 p-4 text-[12px] leading-5 text-ink/60">
          Demo mode: accounts, completions and photos are stored only in this browser.
          Nothing is sent anywhere.
        </p>
      ) : null}

      <p className="mt-6 text-[13px] text-ink/55">
        Already have an account?{' '}
        <Link
          to={`/login${next !== '/me' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="text-ink underline decoration-ink/30 underline-offset-4 transition hover:decoration-ink"
        >
          Sign in
        </Link>
        .
      </p>
    </AuthLayout>
  )
}
