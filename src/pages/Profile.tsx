import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Lock, Settings, Share2 } from 'lucide-react'
import { Avatar } from '../components/ui/Avatar'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import { buttonStyles } from '../components/ui/Button'
import { CompletionCard } from '../components/profile/CompletionCard'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { siteUrl } from '../lib/config'
import { useDocumentMeta } from '../lib/meta'
import { usePublicProfile } from '../lib/queries'
import { shareLink } from '../lib/share'
import { formatMonthYear, plural } from '../lib/format'

export function Profile() {
  const { username: usernameParam } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const [sharing, setSharing] = useState(false)

  const username = usernameParam ?? user?.profile.username
  const { data, isLoading } = usePublicProfile(username)

  useDocumentMeta({
    title: data ? `${data.profile.displayName} (@${data.profile.username})` : 'Profile',
    description: data?.profile.bio || 'A profile on dontbe.online.',
    noindex: usernameParam ? Boolean(data && !data.profile.isPublic) : true,
  })

  if (isLoading) return <PageLoader />

  if (!data) {
    return (
      <div className="container-page py-16">
        <EmptyState
          eyebrow="Private"
          title="This profile is not public."
          description="The person who owns it has chosen to keep their activity to themselves."
          action={
            <Link to="/explore" className={buttonStyles('primary')}>
              Explore activities
            </Link>
          }
        />
      </div>
    )
  }

  const { profile, completions } = data
  const isOwn = user?.id === profile.id

  async function shareProfile() {
    if (!profile) return
    setSharing(true)
    const outcome = await shareLink({
      title: `${profile.displayName} on dontbe.online`,
      text: `${profile.totalPoints} points for doing things offline.`,
      url: `${siteUrl}/u/${profile.username}`,
    })
    setSharing(false)
    if (outcome === 'copied') toast('Profile link copied.', 'success')
    if (outcome === 'failed') toast('Could not share the profile.', 'error')
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="grid gap-8 border-b border-ink/15 pb-10 md:grid-cols-12">
        <div className="md:col-span-8">
          <div className="flex items-center gap-3">
            <p className="label text-ink/45">Profile</p>
            {!profile.isPublic ? (
              <span className="inline-flex items-center gap-1 border border-ink/20 px-2 py-1 font-mono text-[9px] tracking-[0.1em] text-ink/50 uppercase">
                <Lock size={10} aria-hidden="true" />
                Private
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <Avatar name={profile.displayName} src={profile.avatarUrl} size="xl" />
            <div>
              <h1 className="font-display text-[clamp(2rem,5vw,3.6rem)] leading-none tracking-[-0.04em]">
                {profile.displayName}
              </h1>
              <p className="mt-2 font-mono text-[11px] tracking-[0.1em] text-ink/45">
                @{profile.username}
              </p>
            </div>
          </div>

          <p className="mt-5 max-w-lg text-sm leading-6 text-ink/65">
            {profile.bio || (isOwn ? 'No bio yet. Add one in settings.' : 'No bio.')}
          </p>

          <p className="mt-4 font-mono text-[10px] tracking-[0.1em] text-ink/35 uppercase">
            Joined {formatMonthYear(profile.createdAt)}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {isOwn ? (
              <Link to="/settings" className={buttonStyles('outline', 'sm')}>
                <Settings size={14} aria-hidden="true" />
                Edit profile
              </Link>
            ) : null}
            {profile.isPublic ? (
              <button
                type="button"
                onClick={() => void shareProfile()}
                disabled={sharing}
                className={buttonStyles('ghost', 'sm')}
              >
                <Share2 size={14} aria-hidden="true" />
                {sharing ? 'Sharing…' : 'Share profile'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 self-end md:col-span-4">
          <div className="bg-acid p-5">
            <p className="label text-ink/55">Points</p>
            <p className="mt-2 font-display text-[clamp(2.6rem,6vw,4rem)] leading-none tracking-[-0.04em]">
              {profile.totalPoints}
            </p>
          </div>
          <div className="border border-ink/15 p-5">
            <p className="label text-ink/45">Done</p>
            <p className="mt-2 font-display text-[clamp(2.6rem,6vw,4rem)] leading-none tracking-[-0.04em]">
              {completions.length}
            </p>
            <p className="mt-2 font-mono text-[9px] tracking-[0.1em] text-ink/35 uppercase">
              {plural(completions.length, 'activity', 'activities')}
            </p>
          </div>
        </div>
      </div>

      <section className="pt-8">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="label mb-2 text-ink/45">Things done</p>
            <h2 className="font-display text-2xl leading-tight">
              {isOwn ? 'Your proof of life' : 'Proof of life'}
            </h2>
          </div>
          <span className="font-mono text-[10px] tracking-[0.1em] text-ink/35 uppercase">
            {completions.length} total
          </span>
        </div>

        {completions.length === 0 ? (
          <EmptyState
            eyebrow={isOwn ? 'Nothing yet' : 'Quiet'}
            title={isOwn ? 'You have not done anything. Yet.' : 'Nothing shared here yet.'}
            description={
              isOwn
                ? 'Pick an activity, do it for real, and come back with a photo. The points are the least interesting part.'
                : 'When this person completes something public, it will show up here.'
            }
            action={
              isOwn ? (
                <Link to="/explore" className={buttonStyles('primary')}>
                  Find something to do
                </Link>
              ) : (
                <Link to="/explore" className={buttonStyles('outline')}>
                  Explore activities
                </Link>
              )
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {completions.map((completion, index) => (
              <CompletionCard key={completion.id} completion={completion} index={index} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
