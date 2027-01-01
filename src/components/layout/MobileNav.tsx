import { Link, NavLink } from 'react-router-dom'
import { Compass, ListChecks, LogIn, User, UserPlus } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { cn } from '../../lib/cn'

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium tracking-wide',
    isActive ? 'text-ink' : 'text-ink/45',
  )

export function MobileNav() {
  const { user, loading } = useAuth()
  if (loading) return null

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-ink/15 bg-paper md:hidden"
      aria-label="Mobile"
    >
      <div className="flex items-stretch">
        <NavLink to="/explore" className={itemClass}>
          <Compass size={19} strokeWidth={1.7} aria-hidden="true" />
          Explore
        </NavLink>
        {user ? (
          <>
            <NavLink to="/me/activities" className={itemClass}>
              <ListChecks size={19} strokeWidth={1.7} aria-hidden="true" />
              My activities
            </NavLink>
            <NavLink to="/me" end className={itemClass}>
              <User size={19} strokeWidth={1.7} aria-hidden="true" />
              Profile
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/login" className={itemClass}>
              <LogIn size={19} strokeWidth={1.7} aria-hidden="true" />
              Sign in
            </NavLink>
            <NavLink to="/signup" className={itemClass}>
              <UserPlus size={19} strokeWidth={1.7} aria-hidden="true" />
              Join
            </NavLink>
          </>
        )}
      </div>
    </nav>
  )
}

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="mt-20 bg-ink text-paper">
      <div className="container-page grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-7">
          <Link to="/" aria-label="dontbe.online home" className="inline-flex">
            <span className="inline-flex items-center gap-2.5">
              <svg viewBox="0 0 64 56" className="h-8 w-9" aria-hidden="true">
                <g fill="#F5F2E9">
                  <rect x="2" y="16" width="22" height="22" rx="5" transform="rotate(-8 13 27)" />
                  <rect x="23" y="4" width="24" height="24" rx="5" transform="rotate(6 35 16)" />
                  <rect x="36" y="28" width="24" height="24" rx="5" transform="rotate(-5 48 40)" />
                </g>
                <g fill="#20251F">
                  <circle cx="12" cy="27" r="2.4" />
                  <circle cx="30" cy="12" r="2.4" />
                  <circle cx="40" cy="20" r="2.4" />
                  <circle cx="43" cy="38" r="2.4" />
                  <circle cx="52" cy="38" r="2.4" />
                  <circle cx="43" cy="46" r="2.4" />
                </g>
              </svg>
              <span className="font-display text-lg font-medium tracking-[-0.02em]">
                dontbe<span className="text-acid">.</span>online
              </span>
            </span>
          </Link>
          <p className="mt-6 max-w-xl font-display text-[clamp(1.7rem,3.4vw,2.6rem)] leading-[1.05] tracking-[-0.02em]">
            Open the website. Find something.
            <br />
            Get out there. Come back with a story.
          </p>
        </div>

        <div className="md:col-span-2 md:col-start-9">
          <p className="label mb-4 text-paper/40">Go</p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link to="/explore" className="text-paper/75 transition hover:text-acid">
                Explore
              </Link>
            </li>
            <li>
              <Link to="/me/activities" className="text-paper/75 transition hover:text-acid">
                My activities
              </Link>
            </li>
            <li>
              <Link to="/signup" className="text-paper/75 transition hover:text-acid">
                Get started
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <p className="label mb-4 text-paper/40">Small print</p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link to="/privacy" className="text-paper/75 transition hover:text-acid">
                Privacy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-paper/75 transition hover:text-acid">
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-paper/15">
        <div className="container-page flex flex-col gap-2 py-5 font-mono text-[10px] tracking-[0.12em] text-paper/40 uppercase sm:flex-row sm:items-center sm:justify-between">
          <p>© {CURRENT_YEAR} dontbe.online</p>
          <p>Less scrolling. More living.</p>
        </div>
      </div>
    </footer>
  )
}
