import { useQuery } from '@tanstack/react-query'
import { api } from './api'

export function useActivities() {
  return useQuery({
    queryKey: ['activities'],
    queryFn: () => api.listActivities(),
  })
}

export function useActivity(slug: string | undefined) {
  return useQuery({
    queryKey: ['activity', slug],
    queryFn: () => api.getActivity(slug!),
    enabled: Boolean(slug),
  })
}

export function useCompletions(userId: string | undefined) {
  return useQuery({
    queryKey: ['completions', userId],
    queryFn: () => api.listCompletions(userId!),
    enabled: Boolean(userId),
  })
}

export function useActivityCompletion(userId: string | undefined, activityId: string | undefined) {
  return useQuery({
    queryKey: ['completion', userId, activityId],
    queryFn: () => api.getCompletionForActivity(userId!, activityId!),
    enabled: Boolean(userId && activityId),
  })
}

export function usePublicProfile(username: string | undefined) {
  return useQuery({
    queryKey: ['profile', username],
    queryFn: () => api.getPublicProfile(username!),
    enabled: Boolean(username),
  })
}

export function useSharedCompletion(token: string | undefined) {
  return useQuery({
    queryKey: ['share', token],
    queryFn: () => api.getCompletionByToken(token!),
    enabled: Boolean(token),
  })
}

export function useUsernameAvailable(username: string, exceptUserId?: string) {
  return useQuery({
    queryKey: ['username-available', username, exceptUserId],
    queryFn: () => api.isUsernameAvailable(username, exceptUserId),
    enabled: /^[a-z0-9_]{3,20}$/.test(username),
    staleTime: 5_000,
  })
}
