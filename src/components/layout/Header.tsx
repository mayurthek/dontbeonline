import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { isDemoMode } from '../../lib/config'
import { cn } from '../../lib/cn'
import { buttonStyles } from '../ui/Button'
import { Avatar } from '../ui/Avatar'
import { Logo } from './Logo'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'text-[13px] transition-colors',
    isActive ? 'text-ink' : 'text-ink/55 hover:text-ink',
  )

export function Header() {
  const { user, loading } = useAuth()

  return (
    <header className="sticky top-0 z-50 border-b border-ink/15 bg-paper">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <NavLink to="/" aria-label="dontbe.online home" className="shrink-0">
          <Logo />
        </NavLink>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          {user ? (
            <>
              <NavLink to="/me/activities" className={navLinkClass}>
                My activities
              </NavLink>
              <NavLink to="/me" end className={navLinkClass}>
                Profile
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <span className="hidden border border-ink/20 bg-acid px-2.5 py-1.5 font-mono text-[11px] tracking-[0.08em] sm:inline">
                {user.profile.totalPoints} pts
              </span>
              <NavLink
                to="/me"
                className="flex items-center gap-2"
                aria-label={`Profile for ${user.profile.username}`}
              >
                <Avatar
                  name={user.profile.displayName}
                  src={user.profile.avatarUrl}
                  size="sm"
                />
              </NavLink>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="hidden text-[13px] text-ink/60 transition hover:text-ink sm:inline"
              >
                Sign in
              </NavLink>
              <NavLink to="/signup" className={buttonStyles('primary', 'sm')}>
                Get started
              </NavLink>
            </>
          )}
        </div>
      </div>
      {isDemoMode ? (
        <div className="border-t border-ink/10 bg-moss/10">
          <p className="container-page py-1.5 text-center font-mono text-[10px] tracking-[0.12em] text-ink/55 uppercase">
            demo mode · accounts and photos stay in this browser
          </p>
        </div>
      ) : null}
    </header>
  )
}
