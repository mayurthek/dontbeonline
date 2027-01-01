import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ExternalLink, LogOut, Upload } from 'lucide-react'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Input, Textarea } from '../components/ui/Field'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import { fileToAvatar } from '../lib/image'
import { isDemoMode } from '../lib/config'
import { useDocumentMeta } from '../lib/meta'
import { useUsernameAvailable } from '../lib/queries'
import type { PhotoPayload } from '../types'

export function Settings() {
  useDocumentMeta({ title: 'Settings', noindex: true })
  const { user, refresh, signOut } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [username, setUsername] = useState(user?.profile.username ?? '')
  const [displayName, setDisplayName] = useState(user?.profile.displayName ?? '')
  const [bio, setBio] = useState(user?.profile.bio ?? '')
  const [isPublic, setIsPublic] = useState(user?.profile.isPublic ?? true)
  const [avatar, setAvatar] = useState<PhotoPayload | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user?.profile.avatarUrl ?? null,
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const usernameQuery = useUsernameAvailable(username, user?.id)

  if (!user) return null

  const usernameValid = /^[a-z0-9_]{3,20}$/.test(username)
  const usernameTaken = usernameValid && usernameQuery.data === false

  async function handleAvatar(file: File | undefined) {
    if (!file) return
    try {
      const next = await fileToAvatar(file)
      setAvatar(next)
      setAvatarPreview(next.dataUrl)
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : 'Could not use that image.', 'error')
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!usernameValid) {
      setError('Usernames need 3–20 lowercase letters, numbers or underscores.')
      return
    }
    if (usernameTaken) {
      setError('That username is already taken.')
      return
    }

    setSaving(true)
    try {
      await api.updateProfile({
        username,
        displayName,
        bio,
        isPublic,
        avatar: avatar ?? undefined,
      })
      await refresh()
      await queryClient.invalidateQueries({ queryKey: ['profile'] })
      await queryClient.invalidateQueries({ queryKey: ['completions'] })
      setAvatar(null)
      toast('Profile saved.', 'success')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    await signOut()
    queryClient.clear()
    navigate('/')
  }

  return (
    <div className="container-page py-10 md:py-14">
      <header className="max-w-2xl">
        <p className="label mb-3 text-ink/45">Settings</p>
        <h1 className="font-display text-[clamp(2.4rem,6vw,4.2rem)] leading-[0.92] font-medium tracking-[-0.045em]">
          Your corner
          <br />
          of the internet.
        </h1>
        <p className="mt-4 text-sm leading-6 text-ink/60">
          Small changes, no dark patterns. Your profile is yours to make public or
          keep to yourself.
        </p>
      </header>

      <form onSubmit={handleSave} className="mt-9 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="border border-ink/15 p-6">
            <p className="label mb-5 text-ink/40">The basics</p>

            <div className="flex items-center gap-4">
              <Avatar name={displayName || username} src={avatarPreview} size="lg" />
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 border border-ink/25 px-3 py-2 text-[12px] transition hover:border-ink">
                  <Upload size={14} aria-hidden="true" />
                  Change photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => void handleAvatar(event.target.files?.[0])}
                  />
                </label>
                <p className="mt-2 text-[11px] text-ink/40">
                  Optional. A square crop works best.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <Input
                label="Username"
                value={username}
                onChange={(event) => setUsername(event.target.value.toLowerCase())}
                hint={
                  !usernameValid
                    ? '3–20 lowercase letters, numbers or underscores.'
                    : usernameQuery.isFetching
                      ? 'Checking availability…'
                      : usernameTaken
                        ? 'That username is taken.'
                        : 'Available.'
                }
                error={usernameTaken ? 'Pick a different username.' : undefined}
              />
              <Input
                label="Display name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={50}
              />
              <Textarea
                label="Bio"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                maxLength={160}
                hint={`${bio.length}/160 characters.`}
                placeholder="A sentence about the kind of offline person you are."
              />
            </div>
          </section>

          <section className="border border-ink/15 p-6">
            <p className="label mb-4 text-ink/40">Privacy</p>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-ink"
              />
              <span>
                <span className="block text-sm font-medium">Public profile</span>
                <span className="mt-1 block text-[12px] leading-5 text-ink/55">
                  Anyone with the link can see your username, points, public
                  completions and photos. Turn this off to hide the whole profile.
                </span>
              </span>
            </label>

            {isPublic ? (
              <Link
                to={`/u/${user.profile.username}`}
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-ink/50 underline underline-offset-4 transition hover:text-ink"
              >
                View public profile
                <ExternalLink size={12} aria-hidden="true" />
              </Link>
            ) : null}
          </section>

          {error ? (
            <p className="border border-clay bg-clay/10 px-3 py-2.5 text-[13px] text-ink/75" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            <Link
              to="/me"
              className="text-[13px] text-ink/50 underline underline-offset-4 transition hover:text-ink"
            >
              Back to profile
            </Link>
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4 lg:col-start-9">
          <section className="border border-ink/15 p-6">
            <p className="label mb-3 text-ink/40">Account</p>
            <p className="text-sm text-ink/70">{user.email}</p>
            <p className="mt-1 font-mono text-[10px] tracking-[0.08em] text-ink/35 uppercase">
              {user.profile.totalPoints} points · @{user.profile.username}
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-5 w-full"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={14} aria-hidden="true" />
              Sign out
            </Button>
          </section>

          <section className="border border-ink/15 bg-moss/10 p-6">
            <p className="label mb-2 text-ink/45">A note on photos</p>
            <p className="text-[12px] leading-5 text-ink/60">
              Completion photos appear on your profile while it is public, and on
              any completion page you share. You can make a single completion
              private from its own page. The camera re-encodes the image, which
              strips location data.
            </p>
          </section>

          {isDemoMode ? (
            <section className="border border-ink/15 p-6">
              <p className="label mb-2 text-ink/40">Demo mode</p>
              <p className="text-[12px] leading-5 text-ink/55">
                This build stores accounts, photos and completions in your browser.
                Connect Supabase to make it real.
              </p>
            </section>
          ) : null}
        </aside>
      </form>
    </div>
  )
}
