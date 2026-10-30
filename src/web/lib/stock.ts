import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferRequestType, InferResponseType } from 'hono/client'
import { api, unwrap } from './api'

export type StockRow = InferResponseType<typeof api.stock.$get, 200>[number]
export type StockDetail = InferResponseType<(typeof api.stock.product)[':productId']['$get'], 200>
export type Location = StockRow['location']
export type StockChange = InferRequestType<typeof api.stock.purchase.$post>['json']

export const LOCATIONS: { value: Location; label: string }[] = [
  { value: 'frigo', label: 'Frigo' },
  { value: 'dispensa', label: 'Dispensa' },
  { value: 'freezer', label: 'Freezer' },
]

export const REASON_LABELS: Record<StockDetail['movements'][number]['reason'], string> = {
  spesa: 'Spesa',
  consumo: 'Consumo',
  rettifica: 'Rettifica',
}

// The product fields needed to talk about quantities.
export type Measured = { baseUnit: 'g' | 'ml'; packageSize: number | null; pieceLabel: string | null; pieceSize: number | null }

export type QtyUnit = { key: 'base' | 'piece' | 'package'; label: string; size: number }

// Units a quantity can be entered in, coarsest first: packages, pieces, then grams/ml.
export function unitsFor(p: Measured): [QtyUnit, ...QtyUnit[]] {
  const units: [QtyUnit, ...QtyUnit[]] = [{ key: 'base', label: p.baseUnit, size: 1 }]
  if (p.pieceSize) units.unshift({ key: 'piece', label: p.pieceLabel || 'pz', size: p.pieceSize })
  if (p.packageSize) units.unshift({ key: 'package', label: 'conf.', size: p.packageSize })
  return units
}

const num = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 })

export function formatQty(q: number, p: Measured) {
  const base = `${Math.round(q)} ${p.baseUnit}`
  if (p.packageSize) return `${base} · ${num.format(q / p.packageSize)} conf.`
  if (p.pieceSize) return `${base} · ${num.format(q / p.pieceSize)} ${p.pieceLabel || 'pz'}`
  return base
}

// "Running low": under a quarter of a package, one piece or less, otherwise 100 g/ml.
export const isLow = (total: number, p: Measured) => total <= (p.packageSize ? p.packageSize / 4 : (p.pieceSize ?? 100))

export const useStock = () =>
  useQuery({ queryKey: ['stock'], queryFn: async () => unwrap(await api.stock.$get()) })

export const useStockDetail = (productId: number) =>
  useQuery({
    queryKey: ['stock', 'product', productId],
    queryFn: async () => unwrap(await api.stock.product[':productId'].$get({ param: { productId: String(productId) } })),
  })

export function usePurchase() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (json: StockChange) => unwrap(await api.stock.purchase.$post({ json })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock'] }),
  })
}

export function useAdjust() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (json: StockChange) => unwrap(await api.stock.adjust.$post({ json })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock'] }),
  })
}
