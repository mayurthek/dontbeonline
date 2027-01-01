import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase, siteUrl } from '../config'
import type {
  Activity,
  AuthUser,
  Category,
  Completion,
  Difficulty,
  PhotoPayload,
  Profile,
  ProfilePatch,
  SignUpInput,
} from '../../types'
import { ApiError, type DataApi, type SignUpResult } from './types'

interface ActivityRow {
  id: string
  slug: string
  title: string
  short_description: string
  description: string
  instructions: string[] | null
  category: Category
  difficulty: Difficulty
  points: number
  estimated_minutes: number
  is_featured: boolean
  is_repeatable: boolean
}

interface ProfileRow {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  avatar_url: string | null
  total_points: number
  is_public: boolean
  created_at: string
}

interface CompletionRow {
  id: string
  user_id: string
  activity_id: string
  attempt_no: number
  points_earned: number
  share_token: string
  is_public: boolean
  completed_at: string
  photo_path: string
  activity?: ActivityRow | null
  profile?: Pick<ProfileRow, 'username' | 'display_name' | 'avatar_url'> | null
}

const ACTIVITY_COLUMNS =
  'id, slug, title, short_description, description, instructions, category, difficulty, points, estimated_minutes, is_featured, is_repeatable'

const COMPLETION_SELECT =
  '*, activity:activities(*), profile:profiles(username, display_name, avatar_url)'

function client(): SupabaseClient {
  if (!supabase) throw new ApiError('not_configured', 'Supabase is not configured.')
  return supabase
}

function mapActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    description: row.description,
    instructions: row.instructions ?? [],
    category: row.category,
    difficulty: row.difficulty,
    points: row.points,
    estimatedMinutes: row.estimated_minutes,
    isFeatured: row.is_featured,
    isRepeatable: row.is_repeatable,
  }
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name ?? row.username,
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url,
    totalPoints: row.total_points,
    isPublic: row.is_public,
    createdAt: row.created_at,
  }
}

function mapCompletion(row: CompletionRow, photoUrl: string | null): Completion {
  return {
    id: row.id,
    userId: row.user_id,
    activityId: row.activity_id,
    attemptNo: row.attempt_no,
    pointsEarned: row.points_earned,
    shareToken: row.share_token,
    isPublic: row.is_public,
    completedAt: row.completed_at,
    photoUrl,
    activity: row.activity ? mapActivity(row.activity) : null,
    user: row.profile
      ? {
          username: row.profile.username,
          displayName: row.profile.display_name ?? row.profile.username,
          avatarUrl: row.profile.avatar_url,
        }
      : null,
  }
}

async function signedPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  if (paths.length === 0) return result

  const { data, error } = await client()
    .storage.from('completion-photos')
    .createSignedUrls(paths, 60 * 60)

  if (error) return result
  data?.forEach((item) => {
    if (item.signedUrl) result.set(item.path ?? '', item.signedUrl)
  })
  return result
}

async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await client()
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null
  return mapProfile(data as ProfileRow)
}

async function buildAuthUser(id: string, email: string): Promise<AuthUser | null> {
  let profile = await fetchProfile(id)
  if (!profile) {
    await new Promise((resolve) => window.setTimeout(resolve, 500))
    profile = await fetchProfile(id)
  }
  if (!profile) return null
  return { id, email, profile }
}

async function getSession(): Promise<AuthUser | null> {
  const { data } = await client().auth.getSession()
  const session = data.session
  if (!session) return null
  return buildAuthUser(session.user.id, session.user.email ?? '')
}

function onAuthChange(listener: (user: AuthUser | null) => void): () => void {
  const { data } = client().auth.onAuthStateChange(() => {
    window.setTimeout(() => {
      void getSession().then(listener)
    }, 0)
  })
  return () => data.subscription.unsubscribe()
}

async function isUsernameAvailable(username: string, exceptUserId?: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase()
  if (!/^[a-z0-9_]{3,20}$/.test(normalized)) return false
  const { data, error } = await client().rpc('is_username_available', {
    p_username: normalized,
    p_except: exceptUserId ?? null,
  })
  if (error) throw new ApiError('request_failed', error.message)
  return Boolean(data)
}

async function signUp(input: SignUpInput): Promise<SignUpResult> {
  const { data, error } = await client().auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        username: input.username.trim().toLowerCase(),
        display_name: input.displayName.trim() || input.username.trim(),
      },
    },
  })

  if (error) throw new ApiError(error.code ?? 'signup_failed', error.message)
  if (!data.session) return 'confirm-email'
  return 'signed-in'
}

async function signIn(email: string, password: string): Promise<void> {
  const { error } = await client().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })
  if (error) throw new ApiError('invalid_credentials', 'Email or password is wrong.')
}

async function signOut(): Promise<void> {
  await client().auth.signOut()
}

async function updateProfile(patch: ProfilePatch): Promise<Profile> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to edit your profile.')

  let avatarUrl = session.profile.avatarUrl
  if (patch.avatar) {
    const path = `${session.id}/avatar-${Date.now()}.jpg`
    const { error } = await client()
      .storage.from('avatars')
      .upload(path, patch.avatar.blob, { contentType: 'image/jpeg', upsert: false })
    if (error) throw new ApiError('avatar_failed', error.message)
    avatarUrl = client().storage.from('avatars').getPublicUrl(path).data.publicUrl
  }

  const update: Record<string, unknown> = {}
  if (patch.username !== undefined) update.username = patch.username.trim().toLowerCase()
  if (patch.displayName !== undefined) update.display_name = patch.displayName.trim()
  if (patch.bio !== undefined) update.bio = patch.bio.trim()
  if (patch.isPublic !== undefined) update.is_public = patch.isPublic
  if (avatarUrl !== session.profile.avatarUrl) update.avatar_url = avatarUrl
  update.updated_at = new Date().toISOString()

  const { data, error } = await client()
    .from('profiles')
    .update(update)
    .eq('id', session.id)
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new ApiError('username_taken', 'That username is not available.')
    }
    throw new ApiError('update_failed', error.message)
  }
  return mapProfile(data as ProfileRow)
}

async function listActivities(): Promise<Activity[]> {
  const { data, error } = await client()
    .from('activities')
    .select(ACTIVITY_COLUMNS)
    .eq('is_published', true)
    .order('title')

  if (error) throw new ApiError('request_failed', error.message)
  return ((data ?? []) as unknown as ActivityRow[]).map(mapActivity)
}

async function getActivity(slug: string): Promise<Activity | null> {
  const { data, error } = await client()
    .from('activities')
    .select(ACTIVITY_COLUMNS)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (error) throw new ApiError('request_failed', error.message)
  return data ? mapActivity(data as unknown as ActivityRow) : null
}

async function getActivityById(id: string): Promise<Activity | null> {
  const { data, error } = await client()
    .from('activities')
    .select(ACTIVITY_COLUMNS)
    .eq('id', id)
    .eq('is_published', true)
    .maybeSingle()

  if (error) throw new ApiError('request_failed', error.message)
  return data ? mapActivity(data as unknown as ActivityRow) : null
}

async function listCompletions(userId: string): Promise<Completion[]> {
  const { data, error } = await client()
    .from('completions')
    .select(COMPLETION_SELECT)
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })

  if (error) throw new ApiError('request_failed', error.message)
  const rows = (data ?? []) as unknown as CompletionRow[]
  const urls = await signedPhotoUrls(rows.map((row) => row.photo_path))
  return rows.map((row) => mapCompletion(row, urls.get(row.photo_path) ?? null))
}

async function getCompletionForActivity(
  userId: string,
  activityId: string,
): Promise<Completion | null> {
  const { data, error } = await client()
    .from('completions')
    .select(COMPLETION_SELECT)
    .eq('user_id', userId)
    .eq('activity_id', activityId)
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw new ApiError('request_failed', error.message)
  if (!data) return null
  const row = data as unknown as CompletionRow
  const urls = await signedPhotoUrls([row.photo_path])
  return mapCompletion(row, urls.get(row.photo_path) ?? null)
}

async function getCompletionByToken(token: string): Promise<Completion | null> {
  const { data, error } = await client()
    .from('completions')
    .select(COMPLETION_SELECT)
    .eq('share_token', token)
    .maybeSingle()

  if (error) throw new ApiError('request_failed', error.message)
  if (!data) return null
  const row = data as unknown as CompletionRow
  const urls = await signedPhotoUrls([row.photo_path])
  return mapCompletion(row, urls.get(row.photo_path) ?? null)
}

async function setCompletionVisibility(
  completionId: string,
  isPublic: boolean,
): Promise<Completion> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to change this completion.')

  const { data, error } = await client()
    .from('completions')
    .update({ is_public: isPublic })
    .eq('id', completionId)
    .eq('user_id', session.id)
    .select(COMPLETION_SELECT)
    .single()

  if (error) throw new ApiError('update_failed', error.message)
  const row = data as unknown as CompletionRow
  const urls = await signedPhotoUrls([row.photo_path])
  return mapCompletion(row, urls.get(row.photo_path) ?? null)
}

async function completeActivity(activityId: string, photo: PhotoPayload): Promise<Completion> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to record a completion.')

  const path = `${session.id}/${crypto.randomUUID()}.jpg`
  const { error: uploadError } = await client()
    .storage.from('completion-photos')
    .upload(path, photo.blob, { contentType: 'image/jpeg', upsert: false })

  if (uploadError) throw new ApiError('upload_failed', uploadError.message)

  const { data, error } = await client().rpc('complete_activity', {
    p_activity_id: activityId,
    p_photo_path: path,
  })

  if (error) {
    await client().storage.from('completion-photos').remove([path])
    if (error.message.includes('already_completed')) {
      throw new ApiError('already_completed', 'You have already completed this activity.')
    }
    throw new ApiError('completion_failed', error.message)
  }

  const row = (Array.isArray(data) ? data[0] : data) as CompletionRow | null
  if (!row) throw new ApiError('completion_failed', 'No completion was returned.')
  const activity = await getActivityById(activityId)
  const urls = await signedPhotoUrls([row.photo_path])
  return {
    ...mapCompletion({ ...row, activity: null }, urls.get(row.photo_path) ?? null),
    activity,
  }
}

async function getPublicProfile(
  username: string,
): Promise<{ profile: Profile; completions: Completion[] } | null> {
  const { data, error } = await client()
    .from('profiles')
    .select('*')
    .eq('username', username.trim().toLowerCase())
    .maybeSingle()

  if (error) throw new ApiError('request_failed', error.message)
  if (!data) return null

  const profile = mapProfile(data as ProfileRow)
  const completions = await listCompletions(profile.id)
  return { profile, completions }
}

export const supabaseApi: DataApi = {
  mode: 'supabase',
  getSession,
  onAuthChange,
  signUp,
  signIn,
  signOut,
  isUsernameAvailable,
  updateProfile,
  listActivities,
  getActivity,
  getActivityById,
  listCompletions,
  getCompletionForActivity,
  getCompletionByToken,
  setCompletionVisibility,
  completeActivity,
  getPublicProfile,
}
