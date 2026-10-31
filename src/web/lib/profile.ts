import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferRequestType, InferResponseType } from 'hono/client'
import { api, unwrap } from './api'

export type ProfileSnapshot = InferResponseType<typeof api.profile.$get, 200>
export type ProfileInput = InferRequestType<typeof api.profile.$put>['json']

export const EQUIPMENT = [
  'bilanciere',
  'manubri',
  'kettlebell',
  'panca',
  'rack',
  'sbarra trazioni',
  'cavi e macchine',
  'elastici',
  'tappetino',
  'corda',
  'tapis roulant',
  'cyclette',
]

export const PLACES = [
  { value: 'palestra', label: 'Palestra' },
  { value: 'casa', label: 'Casa' },
  { value: 'aperto', label: "All'aperto" },
] as const

export const EXPERIENCE_LABELS = { principiante: 'Principiante', intermedio: 'Intermedio', avanzato: 'Avanzato' } as const

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: async () => unwrap(await api.profile.$get()) })

export function useSaveProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (json: ProfileInput) => unwrap(await api.profile.$put({ json })),
    onSuccess: (snap) => {
      qc.setQueryData(['profile'], snap)
      // Targets changed: every screen that shows them must refresh.
      return Promise.all(['day', 'plans', 'progress', 'history'].map((k) => qc.invalidateQueries({ queryKey: [k] })))
    },
  })
}

// Back to the computed target, dropping the coach's correction.
export function useResetAdjustment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => unwrap(await api.profile.adjustment.$delete()),
    onSuccess: () => Promise.all(['profile', 'day', 'plans', 'progress'].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  })
}

// Remembered so the setup wizard does not pop up again after "Salta".
export const ONBOARDING_SKIPPED = 'onboarding-skipped'

export type EquipmentByPlace = ProfileInput['equipmentByPlace']
