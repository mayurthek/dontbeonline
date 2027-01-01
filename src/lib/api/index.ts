import { isSupabaseConfigured } from '../config'
import { demoApi } from './demo'
import { supabaseApi } from './supabase'

export const api = isSupabaseConfigured ? supabaseApi : demoApi

export { ApiError } from './types'
export type { DataApi, SignUpResult } from './types'
