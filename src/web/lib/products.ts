import { useQuery } from '@tanstack/react-query'
import type { InferResponseType } from 'hono/client'
import { api, unwrap } from './api'

// Meals and plan options are made of products; the user adds them by picking an everyday food.
export type Product = InferResponseType<(typeof api.foods)[':id']['product']['$post'], 200>
export type Food = InferResponseType<typeof api.foods.$get, 200>[number]

export const useFoods = (q: string) =>
  useQuery({ queryKey: ['foods', q], queryFn: async () => unwrap(await api.foods.$get({ query: { q } })), enabled: q.length > 0 })

export const productForFood = async (id: string): Promise<Product> => unwrap(await api.foods[':id'].product.$post({ param: { id } }))
