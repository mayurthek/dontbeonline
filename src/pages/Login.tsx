import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { AuthLayout } from '../components/auth/AuthLayout'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Field'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import { demoAccount, isDemoMode } from '../lib/config'
import { useDocumentMeta } from '../lib/meta'
import { safeNext } from '../lib/navigation'

export function Login() {
  useDocumentMeta({ title: 'Sign in', noindex: true })
  const { user, loading, refresh } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to={next} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await api.signIn(email, password)
      await refresh()
      navigate(next, { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDemoSignIn() {
    setError(null)
    setSubmitting(true)
    try {
      await api.signIn(demoAccount.email, demoAccount.password)
      await refresh()
      toast('Signed in as the demo human.', 'success')
      navigate(next, { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title={
        <>
          Good to see
          <br />
          you again.
        </>
      }
      intro="Sign in to record completions, collect points and keep a record of the things you did instead of scrolling."
    >
      <p className="label mb-2 text-ink/45">Sign in</p>
      <h2 className="font-display text-3xl leading-tight tracking-[-0.03em]">
        Pick up where you left off.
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
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error ? (
          <p className="border border-clay bg-clay/10 px-3 py-2.5 text-[13px] text-ink/75" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
        </Button>
      </form>

      {isDemoMode ? (
        <div className="mt-4 border border-ink/15 bg-moss/10 p-4">
          <p className="label mb-2 text-ink/45">Demo mode</p>
          <p className="text-[12px] leading-5 text-ink/60">
            No account needed. Sign in as the demo human, or create your own — it all
            stays in this browser.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void handleDemoSignIn()}
            disabled={submitting}
          >
            Use the demo account
          </Button>
        </div>
      ) : null}

      <p className="mt-6 text-[13px] text-ink/55">
        No account yet?{' '}
        <Link
          to={`/signup${next !== '/me' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="text-ink underline decoration-ink/30 underline-offset-4 transition hover:decoration-ink"
        >
          Make one
        </Link>
        .
      </p>
    </AuthLayout>
  )
}
