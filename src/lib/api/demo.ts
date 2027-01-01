import { get as idbGet, set as idbSet } from 'idb-keyval'
import { activities } from '../../data/activities'
import { demoAccount } from '../config'
import type {
  Activity,
  AuthUser,
  Completion,
  PhotoPayload,
  Profile,
  ProfilePatch,
  SignUpInput,
} from '../../types'
import { ApiError, type DataApi, type SignUpResult } from './types'

const USERS_KEY = 'dontbe.users.v1'
const SESSION_KEY = 'dontbe.session.v1'
const COMPLETIONS_KEY = 'dontbe.completions.v1'
const AUTH_EVENT = 'dontbe:auth'

interface StoredUser {
  id: string
  email: string
  passwordHash: string
  profile: Profile
}

interface StoredCompletion {
  id: string
  userId: string
  activityId: string
  attemptNo: number
  pointsEarned: number
  shareToken: string
  isPublic: boolean
  completedAt: string
  photoKey: string
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function readUsers(): StoredUser[] {
  return readJson<StoredUser[]>(USERS_KEY, [])
}

function writeUsers(users: StoredUser[]): void {
  writeJson(USERS_KEY, users)
}

function readCompletions(): StoredCompletion[] {
  return readJson<StoredCompletion[]>(COMPLETIONS_KEY, [])
}

function writeCompletions(completions: StoredCompletion[]): void {
  writeJson(COMPLETIONS_KEY, completions)
}

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`dontbe:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function emitAuth(): void {
  window.dispatchEvent(new Event(AUTH_EVENT))
}

function currentSessionId(): string | null {
  return localStorage.getItem(SESSION_KEY)
}

function toAuthUser(user: StoredUser): AuthUser {
  return { id: user.id, email: user.email, profile: user.profile }
}

function newShareToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9))
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function findUserById(id: string): StoredUser | undefined {
  return readUsers().find((user) => user.id === id)
}

function publicProfile(user: StoredUser): Pick<Profile, 'username' | 'displayName' | 'avatarUrl'> {
  return {
    username: user.profile.username,
    displayName: user.profile.displayName,
    avatarUrl: user.profile.avatarUrl,
  }
}

async function resolveCompletion(
  stored: StoredCompletion,
  viewerId: string | null,
): Promise<Completion> {
  const activity = activities.find((item) => item.id === stored.activityId) ?? null
  const owner = findUserById(stored.userId)
  const photoUrl = (await idbGet<string>(stored.photoKey)) ?? null
  const canSeeUser = owner && (owner.profile.isPublic || owner.id === viewerId)

  return {
    id: stored.id,
    userId: stored.userId,
    activityId: stored.activityId,
    attemptNo: stored.attemptNo,
    pointsEarned: stored.pointsEarned,
    shareToken: stored.shareToken,
    isPublic: stored.isPublic,
    completedAt: stored.completedAt,
    photoUrl,
    activity,
    user: owner && canSeeUser ? publicProfile(owner) : null,
  }
}

async function getSession(): Promise<AuthUser | null> {
  const id = currentSessionId()
  if (!id) return null
  const user = findUserById(id)
  if (!user) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return toAuthUser(user)
}

function onAuthChange(listener: (user: AuthUser | null) => void): () => void {
  const handler = () => {
    void getSession().then(listener)
  }
  window.addEventListener(AUTH_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(AUTH_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

async function isUsernameAvailable(username: string, exceptUserId?: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase()
  if (!/^[a-z0-9_]{3,20}$/.test(normalized)) return false
  return !readUsers().some(
    (user) => user.profile.username === normalized && user.id !== exceptUserId,
  )
}

async function signUp(input: SignUpInput): Promise<SignUpResult> {
  const email = input.email.trim().toLowerCase()
  const username = input.username.trim().toLowerCase()
  const users = readUsers()

  if (users.some((user) => user.email === email)) {
    throw new ApiError('email_taken', 'An account with that email already exists.')
  }
  if (!(await isUsernameAvailable(username))) {
    throw new ApiError('username_taken', 'That username is already taken.')
  }

  const id = crypto.randomUUID()
  const user: StoredUser = {
    id,
    email,
    passwordHash: await hashPassword(input.password),
    profile: {
      id,
      username,
      displayName: input.displayName.trim() || username,
      bio: '',
      avatarUrl: null,
      totalPoints: 0,
      isPublic: true,
      createdAt: new Date().toISOString(),
    },
  }

  writeUsers([...users, user])
  localStorage.setItem(SESSION_KEY, id)
  emitAuth()
  return 'signed-in'
}

async function createDemoUserIfNeeded(email: string): Promise<StoredUser | null> {
  if (email !== demoAccount.email) return null
  const existing = readUsers().find((user) => user.email === email)
  if (existing) return existing

  const id = crypto.randomUUID()
  const user: StoredUser = {
    id,
    email,
    passwordHash: await hashPassword(demoAccount.password),
    profile: {
      id,
      username: demoAccount.username,
      displayName: 'Demo Human',
      bio: 'Testing the offline life, one activity at a time.',
      avatarUrl: null,
      totalPoints: 0,
      isPublic: true,
      createdAt: new Date().toISOString(),
    },
  }
  writeUsers([...readUsers(), user])
  return user
}

async function signIn(emailInput: string, password: string): Promise<void> {
  const email = emailInput.trim().toLowerCase()
  await createDemoUserIfNeeded(email)
  const user = readUsers().find((item) => item.email === email)
  if (!user) throw new ApiError('invalid_credentials', 'Email or password is wrong.')
  const hash = await hashPassword(password)
  if (hash !== user.passwordHash) {
    throw new ApiError('invalid_credentials', 'Email or password is wrong.')
  }
  localStorage.setItem(SESSION_KEY, user.id)
  emitAuth()
}

async function signOut(): Promise<void> {
  localStorage.removeItem(SESSION_KEY)
  emitAuth()
}

async function updateProfile(patch: ProfilePatch): Promise<Profile> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to edit your profile.')
  const users = readUsers()
  const index = users.findIndex((user) => user.id === session.id)
  if (index === -1) throw new ApiError('not_authenticated', 'Sign in to edit your profile.')

  const user = users[index]
  let username = user.profile.username
  if (patch.username !== undefined) {
    username = patch.username.trim().toLowerCase()
    if (!(await isUsernameAvailable(username, user.id))) {
      throw new ApiError('username_taken', 'That username is not available.')
    }
  }

  const profile: Profile = {
    ...user.profile,
    username,
    displayName: patch.displayName?.trim() || user.profile.displayName,
    bio: patch.bio !== undefined ? patch.bio.trim() : user.profile.bio,
    isPublic: patch.isPublic ?? user.profile.isPublic,
    avatarUrl: patch.avatar?.dataUrl ?? user.profile.avatarUrl,
  }

  users[index] = { ...user, profile }
  writeUsers(users)
  emitAuth()
  return profile
}

async function listActivities(): Promise<Activity[]> {
  return activities
}

async function getActivity(slug: string): Promise<Activity | null> {
  return activities.find((activity) => activity.slug === slug) ?? null
}

async function getActivityById(id: string): Promise<Activity | null> {
  return activities.find((activity) => activity.id === id) ?? null
}

async function listCompletions(userId: string): Promise<Completion[]> {
  const viewer = await getSession()
  const stored = readCompletions()
    .filter((completion) => completion.userId === userId)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
  return Promise.all(stored.map((completion) => resolveCompletion(completion, viewer?.id ?? null)))
}

async function getCompletionForActivity(
  userId: string,
  activityId: string,
): Promise<Completion | null> {
  const viewer = await getSession()
  const stored = readCompletions().find(
    (completion) => completion.userId === userId && completion.activityId === activityId,
  )
  return stored ? resolveCompletion(stored, viewer?.id ?? null) : null
}

async function getCompletionByToken(token: string): Promise<Completion | null> {
  const viewer = await getSession()
  const stored = readCompletions().find((completion) => completion.shareToken === token)
  if (!stored) return null
  if (!stored.isPublic && stored.userId !== viewer?.id) return null
  return resolveCompletion(stored, viewer?.id ?? null)
}

async function setCompletionVisibility(
  completionId: string,
  isPublic: boolean,
): Promise<Completion> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to change this completion.')

  const completions = readCompletions()
  const index = completions.findIndex((completion) => completion.id === completionId)
  if (index === -1) throw new ApiError('not_found', 'That completion does not exist.')
  if (completions[index].userId !== session.id) {
    throw new ApiError('forbidden', 'That completion belongs to someone else.')
  }

  const updated: StoredCompletion = { ...completions[index], isPublic }
  completions[index] = updated
  writeCompletions(completions)
  return resolveCompletion(updated, session.id)
}

async function completeActivity(activityId: string, photo: PhotoPayload): Promise<Completion> {
  const session = await getSession()
  if (!session) throw new ApiError('not_authenticated', 'Sign in to record a completion.')

  const activity = activities.find((item) => item.id === activityId)
  if (!activity) throw new ApiError('activity_not_found', 'That activity does not exist.')

  const completions = readCompletions()
  const existing = completions.filter(
    (completion) =>
      completion.userId === session.id && completion.activityId === activityId,
  )
  if (existing.length > 0 && !activity.isRepeatable) {
    throw new ApiError('already_completed', 'You have already completed this activity.')
  }

  const id = crypto.randomUUID()
  const photoKey = `photo:${id}`
  await idbSet(photoKey, photo.dataUrl)

  const stored: StoredCompletion = {
    id,
    userId: session.id,
    activityId,
    attemptNo: existing.length + 1,
    pointsEarned: activity.points,
    shareToken: newShareToken(),
    isPublic: true,
    completedAt: new Date().toISOString(),
    photoKey,
  }

  writeCompletions([...completions, stored])

  const users = readUsers()
  const index = users.findIndex((user) => user.id === session.id)
  if (index !== -1) {
    users[index] = {
      ...users[index],
      profile: {
        ...users[index].profile,
        totalPoints: users[index].profile.totalPoints + activity.points,
      },
    }
    writeUsers(users)
    emitAuth()
  }

  return resolveCompletion(stored, session.id)
}

async function getPublicProfile(
  usernameInput: string,
): Promise<{ profile: Profile; completions: Completion[] } | null> {
  const username = usernameInput.trim().toLowerCase()
  const viewer = await getSession()
  const owner = readUsers().find((user) => user.profile.username === username)
  if (!owner) return null
  if (!owner.profile.isPublic && owner.id !== viewer?.id) return null

  const stored = readCompletions()
    .filter(
      (completion) =>
        completion.userId === owner.id && (completion.isPublic || owner.id === viewer?.id),
    )
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))

  return {
    profile: owner.profile,
    completions: await Promise.all(
      stored.map((completion) => resolveCompletion(completion, viewer?.id ?? null)),
    ),
  }
}

export const demoApi: DataApi = {
  mode: 'demo',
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
