import { describe, expect, test } from 'bun:test'
import { lookupBarcode, mapOffProduct, parseQuantity } from '@/server/openfoodfacts'

describe('mapOffProduct', () => {
  test('prefers Italian name, first brand, per-100g nutriments', () => {
    const draft = mapOffProduct('8001234567890', {
      product_name: 'Greek yogurt',
      product_name_it: 'Yogurt greco',
      brands: 'Fage, Total',
      product_quantity: '170',
      product_quantity_unit: 'g',
      nutriments: { 'energy-kcal_100g': 97, proteins_100g: 9, carbohydrates_100g: 3.04, fat_100g: 5, salt_100g: '0.1' },
    })
    expect(draft).toMatchObject({
      name: 'Yogurt greco',
      brand: 'Fage',
      baseUnit: 'g',
      kcal: 97,
      protein: 9,
      carbs: 3,
      fat: 5,
      salt: 0.1,
      fiber: null,
      packageSize: 170,
      source: 'openfoodfacts',
    })
  })

  test('derives kcal from kJ and detects ml', () => {
    const draft = mapOffProduct('123456', { product_quantity_unit: 'ML', nutriments: { energy_100g: 418.4 } })
    expect(draft.kcal).toBe(100)
    expect(draft.baseUnit).toBe('ml')
    expect(draft.name).toBe('Prodotto 123456')
    expect(draft.protein).toBeNull()
  })
})

describe('lookupBarcode', () => {
  const fakeFetch = (status: number, body: unknown) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

  test('returns null when OFF does not know the product', async () => {
    expect(await lookupBarcode('123456', fakeFetch(404, { status: 0 }))).toBeNull()
    expect(await lookupBarcode('123456', fakeFetch(200, { status: 0 }))).toBeNull()
  })

  test('throws on upstream errors', async () => {
    expect(lookupBarcode('123456', fakeFetch(503, {}))).rejects.toThrow('HTTP 503')
  })
})

describe('parseQuantity', () => {
  test.each([
    ['500 g', { size: 500, unit: 'g' }],
    ['1,5 l', { size: 1500, unit: 'ml' }],
    ['6 x 125 g', { size: 750, unit: 'g' }],
    ['33cl', { size: 330, unit: 'ml' }],
    ['1 kg', { size: 1000, unit: 'g' }],
  ] as const)('%s', (text, expected) => {
    expect(parseQuantity(text)).toEqual(expected)
  })

  test('unknown text', () => {
    expect(parseQuantity('2 pezzi')).toBeNull()
    expect(parseQuantity(undefined)).toBeNull()
  })

  test('used as fallback when product_quantity is missing', () => {
    const draft = mapOffProduct('123456', { quantity: '1 l', nutriments: {} })
    expect(draft).toMatchObject({ packageSize: 1000, baseUnit: 'ml' })
  })
})
