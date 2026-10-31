import { z } from 'zod'
import { asc, desc, eq } from 'drizzle-orm'
import { db } from '../db/client'
import { coachMessages } from '../db/schema'
import { userContext } from './context'
import { chat, type ChatMessage } from './llm'
import { startProposal } from './proposals'
import { proposalBlock } from './limits'
import { reviewFacts } from './review'

const USER_ID = 1
const HISTORY = 20

const SYSTEM = `You are the personal nutrition and training coach inside the user's health app. Answer in Italian, concise and practical (max ~150 words unless asked for detail), friendly but direct.
You know the user's data in CONTEXT (profile, targets computed by the app, active meal plan and training program, recent weeks) and REVIEW_FACTS (computed by the app). Use real numbers from there; never invent data you do not have.
For day-to-day questions (eating out, a skipped session, swapping a food, a sore muscle) give concrete advice that fits the targets.
If the answer needs a lasting change to the meal plan or the training program, say so and end your reply with ONE line exactly in this form:
AZIONE: {"kind": "piano_alimentare" | "scheda", "request": "<what to change, in Italian>"}
The app will prepare that change as a draft for the user to approve. Do not add the line for one-off advice.
Plain text only, no Markdown (no ** or #); for lists use lines starting with "- ".
Not medical advice: for pain that persists, sharp pain, or medical conditions, recommend seeing a doctor or physiotherapist.`

const action = z.object({ kind: z.enum(['piano_alimentare', 'scheda']), request: z.string().min(1) })

// The chat shows plain text: drop Markdown emphasis and headings if the model uses them anyway.
export const plain = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').trim()

// Pull the optional "AZIONE: {...}" line off the end of a reply.
export function splitAction(reply: string) {
  const m = reply.match(/\n?\s*AZIONE:\s*(\{[\s\S]*\})\s*$/)
  if (!m) return { text: plain(reply), action: null }
  try {
    return { text: plain(reply.slice(0, m.index)), action: action.parse(JSON.parse(m[1]!)) }
  } catch {
    return { text: plain(reply.slice(0, m.index)), action: null }
  }
}

export const listMessages = () =>
  db.select().from(coachMessages).where(eq(coachMessages.userId, USER_ID)).orderBy(asc(coachMessages.id)).all()

export async function sendMessage(content: string, fetchFn?: typeof fetch) {
  const history = db
    .select()
    .from(coachMessages)
    .where(eq(coachMessages.userId, USER_ID))
    .orderBy(desc(coachMessages.id))
    .limit(HISTORY)
    .all()
    .reverse()
  db.insert(coachMessages).values({ userId: USER_ID, role: 'user', content }).run()

  const ctx = userContext()
  const messages: ChatMessage[] = [
    { role: 'system', content: `${SYSTEM}\n\nCONTEXT: ${JSON.stringify(ctx)}\n\nREVIEW_FACTS: ${JSON.stringify(reviewFacts())}` },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content },
  ]
  const reply = await chat(messages, { thinking: false, maxTokens: 1200, timeoutMs: 120_000, fetchFn })
  const { text, action: act } = splitAction(reply)
  // A change suggested by the chat respects the same limits as the buttons.
  const blocked = act ? proposalBlock() : null
  const proposal = act && !blocked ? startProposal(act.kind, act.request, 'chat') : null
  return db
    .insert(coachMessages)
    .values({
      userId: USER_ID,
      role: 'assistant',
      content:
        (text || '…') +
        (blocked === 'coach_busy'
          ? '\n\n(Non preparo la bozza ora: ce n\'è già una in preparazione. Chiedimelo di nuovo tra un paio di minuti.)'
          : blocked === 'coach_daily_limit'
            ? '\n\n(Per oggi è stato raggiunto il limite di proposte: chiedimelo di nuovo domani.)'
            : ''),
      proposalId: proposal?.id ?? null,
    })
    .returning()
    .get()
}
