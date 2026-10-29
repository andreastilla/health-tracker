import type { NewProduct } from './db/schema'

const FIELDS = [
  'code',
  'product_name',
  'product_name_it',
  'brands',
  // Without `quantity` in the list OFF sometimes omits product_quantity when nutriments is requested.
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  'image_front_small_url',
  'nutriments',
].join(',')

// OFF asks API clients to identify themselves.
const USER_AGENT = 'health-tracker/0.1 (personal self-hosted app)'

type OffProduct = {
  code?: string
  product_name?: string
  product_name_it?: string
  brands?: string
  quantity?: string
  product_quantity?: string | number
  product_quantity_unit?: string
  image_front_small_url?: string
  nutriments?: Record<string, number | string | undefined>
}

type CoreNutrient = 'kcal' | 'protein' | 'carbs' | 'fat'

// Core nutrients can be missing on OFF: they stay null so the form forces the user to fill them instead of saving a silent 0.
export type ProductDraft = Omit<NewProduct, 'id' | 'userId' | 'createdAt' | 'updatedAt' | CoreNutrient> & {
  [K in CoreNutrient]: number | null
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number.parseFloat(v) : typeof v === 'number' ? v : Number.NaN
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null
}

const UNIT_FACTOR: Record<string, { unit: 'g' | 'ml'; factor: number }> = {
  g: { unit: 'g', factor: 1 },
  kg: { unit: 'g', factor: 1000 },
  ml: { unit: 'ml', factor: 1 },
  cl: { unit: 'ml', factor: 10 },
  l: { unit: 'ml', factor: 1000 },
}

/** Parses OFF's free-text quantity: "500 g", "1,5 l", "6 x 125 g". */
export function parseQuantity(text?: string): { size: number; unit: 'g' | 'ml' } | null {
  const m = text?.toLowerCase().match(/(?:(\d+)\s*x\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/)
  if (!m) return null
  const { unit, factor } = UNIT_FACTOR[m[3]!]!
  const size = Number(m[2]!.replace(',', '.')) * factor * (m[1] ? Number(m[1]) : 1)
  return { size: Math.round(size * 10) / 10, unit }
}

/** Maps an OFF product to our draft. */
export function mapOffProduct(barcode: string, p: OffProduct): ProductDraft {
  const n = p.nutriments ?? {}
  const kcal = num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) !== null ? Math.round(num(n['energy_100g'])! / 4.184) : null)
  const parsed = parseQuantity(p.quantity)
  const unit = (p.product_quantity_unit?.toLowerCase() ?? parsed?.unit) === 'ml' ? 'ml' : 'g'

  return {
    name: (p.product_name_it || p.product_name || '').trim() || `Prodotto ${barcode}`,
    brand: p.brands?.split(',')[0]?.trim() || null,
    barcode,
    source: 'openfoodfacts',
    baseUnit: unit,
    kcal,
    protein: num(n['proteins_100g']),
    carbs: num(n['carbohydrates_100g']),
    fat: num(n['fat_100g']),
    fiber: num(n['fiber_100g']),
    sugar: num(n['sugars_100g']),
    salt: num(n['salt_100g']),
    pieceLabel: null,
    pieceSize: null,
    packageSize: num(p.product_quantity) ?? parsed?.size ?? null,
    imageUrl: p.image_front_small_url ?? null,
  }
}

export async function lookupBarcode(barcode: string, fetchFn: typeof fetch = fetch): Promise<ProductDraft | null> {
  const res = await fetchFn(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}?fields=${FIELDS}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(8000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Open Food Facts HTTP ${res.status}`)
  const body = (await res.json()) as { status?: number; product?: OffProduct }
  if (body.status !== 1 || !body.product) return null
  return mapOffProduct(barcode, body.product)
}
