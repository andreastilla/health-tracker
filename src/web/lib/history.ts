import { useQuery } from '@tanstack/react-query'
import type { InferResponseType } from 'hono/client'
import { api, unwrap } from './api'

export type HistoryDay = InferResponseType<typeof api.diary.history.$get, 200>[number]
export type WeighIn = InferResponseType<typeof api.weights.$get, 200>[number]

export const useHistory = (from: string, to: string) =>
  useQuery({
    queryKey: ['history', from, to],
    queryFn: async () => unwrap(await api.diary.history.$get({ query: { from, to } })),
    placeholderData: (prev) => prev,
  })

export const useWeights = (from: string, to: string) =>
  useQuery({
    queryKey: ['weights', from, to],
    queryFn: async () => unwrap(await api.weights.$get({ query: { from, to } })),
  })
