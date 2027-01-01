export type Category =
  | 'outdoors'
  | 'fitness'
  | 'creative'
  | 'social'
  | 'exploration'
  | 'personal'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme'

export interface Activity {
  id: string
  slug: string
  title: string
  shortDescription: string
  description: string
  instructions: string[]
  category: Category
  difficulty: Difficulty
  points: number
  estimatedMinutes: number
  isFeatured: boolean
  isRepeatable: boolean
}

export interface Profile {
  id: string
  username: string
  displayName: string
  bio: string
  avatarUrl: string | null
  totalPoints: number
  isPublic: boolean
  createdAt: string
}

export interface Completion {
  id: string
  userId: string
  activityId: string
  attemptNo: number
  pointsEarned: number
  shareToken: string
  isPublic: boolean
  completedAt: string
  photoUrl: string | null
  activity: Activity | null
  user: Pick<Profile, 'username' | 'displayName' | 'avatarUrl'> | null
}

export interface AuthUser {
  id: string
  email: string
  profile: Profile
}

export interface PhotoPayload {
  blob: Blob
  dataUrl: string
}

export interface SignUpInput {
  email: string
  password: string
  username: string
  displayName: string
}

export interface ProfilePatch {
  username?: string
  displayName?: string
  bio?: string
  isPublic?: boolean
  avatar?: PhotoPayload
}
