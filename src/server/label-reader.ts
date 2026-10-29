import { z } from 'zod'

// Nutrition label OCR through Regolo (EU, zero data retention), OpenAI-compatible API.
// Model choice: qwen3.5-122b with thinking disabled scored 20/20 on our label benchmark
// (rotated, blurry, non-Italian labels + a no-label photo) at ~1 s; thinking on was equally
// accurate but ~17 s.
export const labelReaderConfig = () => ({
  baseUrl: process.env.REGOLO_BASE_URL ?? 'https://api.regolo.ai/v1',
  apiKey: process.env.REGOLO_API_KEY ?? '',
  model: process.env.REGOLO_MODEL || 'qwen3.5-122b',
})

export const isLabelReaderEnabled = () => labelReaderConfig().apiKey !== ''

const PROMPT = `You read food nutrition labels from photos (any language, possibly rotated or blurry).
Return ONLY a JSON object, no prose:
{"found": boolean, "basis": "100g"|"100ml"|null, "kcal": number|null, "protein": number|null, "carbs": number|null, "sugar": number|null, "fat": number|null, "fiber": number|null, "salt": number|null}
Rules: values per 100 g/ml (use the per-100 column; if only per-portion values exist, convert using the portion size). kcal from kJ/4.184 if only kJ is shown. salt = sodium*2.5 (convert mg to g) if only sodium is shown. Use null for anything not printed. If no nutrition table is visible, return {"found": false} with nulls. Never guess values that are not legible.`

// Models sometimes answer "8,7" or "8.7 g": accept anything that starts with a number.
const nutrient = z.preprocess((v) => {
  if (typeof v === 'string') {
    const n = Number.parseFloat(v.replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return v
}, z.number().min(0).nullable().optional().transform((v) => (v == null ? null : Math.round(v * 100) / 100)))

const labelSchema = z.object({
  found: z.boolean(),
  basis: z.enum(['100g', '100ml']).nullable().optional().transform((v) => v ?? null),
  kcal: nutrient,
  protein: nutrient,
  carbs: nutrient,
  sugar: nutrient,
  fat: nutrient,
  fiber: nutrient,
  salt: nutrient,
})

export type LabelReading = z.infer<typeof labelSchema>

export class LabelReaderError extends Error {}

export function parseLabelResponse(content: string): LabelReading {
  const json = content.replace(/<think>[\s\S]*?<\/think>/g, '').match(/\{[\s\S]*\}/)?.[0]
  if (!json) throw new LabelReaderError('Risposta del modello non valida')
  const parsed = labelSchema.safeParse(JSON.parse(json))
  if (!parsed.success) throw new LabelReaderError('Risposta del modello non valida')
  return parsed.data
}

export async function readLabel(image: Blob, fetchFn: typeof fetch = fetch): Promise<LabelReading> {
  const { baseUrl, apiKey, model } = labelReaderConfig()
  const dataUrl = `data:${image.type || 'image/jpeg'};base64,${Buffer.from(await image.arrayBuffer()).toString('base64')}`

  const res = await fetchFn(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 1000,
      chat_template_kwargs: { enable_thinking: false },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: PROMPT },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) throw new LabelReaderError(`Regolo HTTP ${res.status}`)
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return parseLabelResponse(body.choices?.[0]?.message?.content ?? '')
}
