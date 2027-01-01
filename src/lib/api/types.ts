import type {
  Activity,
  AuthUser,
  Completion,
  PhotoPayload,
  Profile,
  ProfilePatch,
  SignUpInput,
} from '../../types'

export type AuthMode = 'demo' | 'supabase'

export type SignUpResult = 'signed-in' | 'confirm-email'

export interface DataApi {
  mode: AuthMode
  getSession(): Promise<AuthUser | null>
  onAuthChange(listener: (user: AuthUser | null) => void): () => void
  signUp(input: SignUpInput): Promise<SignUpResult>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  isUsernameAvailable(username: string, exceptUserId?: string): Promise<boolean>
  updateProfile(patch: ProfilePatch): Promise<Profile>
  listActivities(): Promise<Activity[]>
  getActivity(slug: string): Promise<Activity | null>
  getActivityById(id: string): Promise<Activity | null>
  listCompletions(userId: string): Promise<Completion[]>
  getCompletionForActivity(userId: string, activityId: string): Promise<Completion | null>
  getCompletionByToken(token: string): Promise<Completion | null>
  setCompletionVisibility(completionId: string, isPublic: boolean): Promise<Completion>
  completeActivity(activityId: string, photo: PhotoPayload): Promise<Completion>
  getPublicProfile(
    username: string,
  ): Promise<{ profile: Profile; completions: Completion[] } | null>
}

export class ApiError extends Error {
  code: string

  constructor(code: string, message?: string) {
    super(message ?? code)
    this.name = 'ApiError'
    this.code = code
  }
}
