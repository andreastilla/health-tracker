// Chat completions against Regolo (EU, zero data retention; OpenAI-compatible), for the AI coach.
// Two models: COACH_MODEL for the quick calls (chat, review, meal estimates), COACH_PLAN_MODEL for
// generating meal plans and programs, where a stronger model saves retries (defaults to COACH_MODEL).

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export const coachConfig = () => ({
  baseUrl: process.env.REGOLO_BASE_URL ?? 'https://api.regolo.ai/v1',
  apiKey: process.env.REGOLO_API_KEY ?? '',
  model: process.env.COACH_MODEL || 'qwen3.5-122b',
  planModel: process.env.COACH_PLAN_MODEL || process.env.COACH_MODEL || 'qwen3.5-122b',
})

export const isCoachEnabled = () => coachConfig().apiKey !== ''

export class CoachError extends Error {}

export async function chat(
  messages: ChatMessage[],
  opts: { model?: string; maxTokens?: number; thinking?: boolean; timeoutMs?: number; fetchFn?: typeof fetch } = {},
) {
  const { baseUrl, apiKey, model } = coachConfig()
  const res = await (opts.fetchFn ?? fetch)(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: opts.model ?? model,
      temperature: 0.4,
      max_tokens: opts.maxTokens ?? 8000,
      // Honoured by Qwen/GLM templates, ignored by the others.
      chat_template_kwargs: { enable_thinking: opts.thinking ?? false },
      messages,
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 300_000),
  })
  if (!res.ok) {
    // Error bodies can be HTML pages: keep only a short plain-text hint for the user.
    const hint = (await res.text())
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120)
    throw new CoachError(`Il servizio AI ha risposto con un errore (${res.status})${hint ? `: ${hint}` : ''}`)
  }
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: unknown }
  const content = body.choices?.[0]?.message?.content ?? ''
  // Some models leak their reasoning inline.
  return content.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
}

// First top-level JSON object in a reply (models sometimes wrap it in prose or code fences).
export function extractJson(text: string): unknown {
  const start = text.indexOf('{')
  if (start < 0) throw new CoachError('Nessun JSON nella risposta del modello')
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
    } else if (ch === '"') inString = true
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) {
      try {
        return JSON.parse(text.slice(start, i + 1))
      } catch {
        throw new CoachError('JSON non valido nella risposta del modello')
      }
    }
  }
  throw new CoachError('JSON incompleto nella risposta del modello')
}
