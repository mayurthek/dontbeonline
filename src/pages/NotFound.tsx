import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { buttonStyles } from '../components/ui/Button'
import { useDocumentMeta } from '../lib/meta'

export function NotFound() {
  useDocumentMeta({ title: 'Lost', noindex: true })

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-start justify-center py-16">
      <p className="label mb-4 text-ink/45">404</p>
      <h1 className="max-w-2xl font-display text-[clamp(3rem,9vw,6rem)] leading-[0.9] font-medium tracking-[-0.05em]">
        This page went
        <br />
        outside.
      </h1>
      <p className="mt-5 max-w-md text-sm leading-6 text-ink/60">
        It is not here. That is probably fine. There are thirty-six other things you
        could be doing.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/explore" className={buttonStyles('primary')}>
          Explore activities
        </Link>
        <Link to="/" className={buttonStyles('ghost')}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back home
        </Link>
      </div>
    </div>
  )
}
