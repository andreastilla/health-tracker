import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferRequestType, InferResponseType } from 'hono/client'
import { api } from './api'

export type Product = InferResponseType<typeof api.products.$get, 200>[number]
export type ProductInput = InferRequestType<typeof api.products.$post>['json']
export type LabelReading = InferResponseType<(typeof api.products)['read-label']['$post'], 200>
export type BarcodeLookup = InferResponseType<(typeof api.products.barcode)[':code']['$get'], 200>

const ERRORS: Record<string, string> = {
  barcode_exists: 'Esiste già un prodotto con questo barcode',
  label_reader_disabled: 'Lettura etichetta non configurata (manca REGOLO_API_KEY)',
  image_too_large: 'Immagine troppo grande',
}

// Hono RPC types every status a route can return; keep only the 2xx body and throw on the rest.
type SuccessBody<R> = R extends { ok: false } ? never : R extends { json(): Promise<infer T> } ? T : never

async function unwrap<R extends { ok: boolean; status: number; json(): Promise<unknown> }>(res: R): Promise<SuccessBody<R>> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: unknown }
    throw new Error(ERRORS[String(body.error)] ?? (typeof body.error === 'string' ? body.error : `Errore ${res.status}`))
  }
  return res.json() as Promise<SuccessBody<R>>
}

export const useProducts = (q: string) =>
  useQuery({
    queryKey: ['products', q],
    queryFn: async () => unwrap(await api.products.$get({ query: { q } })),
    placeholderData: (prev) => prev,
  })

export const useProduct = (id: number) =>
  useQuery({
    queryKey: ['product', id],
    queryFn: async () => unwrap(await api.products[':id'].$get({ param: { id: String(id) } })),
  })

export const lookupBarcode = async (code: string): Promise<BarcodeLookup> =>
  unwrap(await api.products.barcode[':code'].$get({ param: { code } }))

export const readLabel = async (image: File): Promise<LabelReading> =>
  unwrap(await api.products['read-label'].$post({ form: { image } }))

export function useSaveProduct(id?: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (json: ProductInput) =>
      id
        ? unwrap(await api.products[':id'].$put({ param: { id: String(id) }, json }))
        : unwrap(await api.products.$post({ json })),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.setQueryData(['product', p.id], p)
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => unwrap(await api.products[':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  })
}
