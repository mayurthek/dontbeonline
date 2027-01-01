import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthLayout } from '../components/auth/AuthLayout'
import { PageLoader } from '../components/ui/Spinner'
import { buttonStyles } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'
import { safeNext } from '../lib/navigation'
import { useDocumentMeta } from '../lib/meta'

export function AuthCallback() {
  useDocumentMeta({ title: 'Confirming', noindex: true })
  const { user, loading, refresh } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!loading && user) {
      navigate(next, { replace: true })
    }
  }, [loading, user, navigate, next])

  useEffect(() => {
    void refresh()
    const timer = window.setTimeout(() => setFailed(true), 6000)
    return () => window.clearTimeout(timer)
  }, [refresh])

  if (loading || (!failed && !user)) return <PageLoader />

  if (user) return <PageLoader />

  return (
    <AuthLayout
      eyebrow="Email confirmation"
      title={
        <>
          That link did
          <br />
          not work.
        </>
      }
      intro="It may have expired, or it was opened in a different browser. Sign in and we will sort it out."
    >
      <div className="border border-ink/15 p-6">
        <h2 className="font-display text-2xl leading-tight">Try signing in instead.</h2>
        <p className="mt-2 text-sm leading-6 text-ink/60">
          If you have already confirmed your email, your password will work. If not,
          check your inbox for a fresh link.
        </p>
        <Link to="/login" className={`${buttonStyles('primary')} mt-5`}>
          Go to sign in
        </Link>
      </div>
    </AuthLayout>
  )
}
