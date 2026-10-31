import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferResponseType } from 'hono/client'
import { api, unwrap } from './api'

const c = api.coach

export type CoachStatus = InferResponseType<typeof c.status.$get, 200>
export type ProposalRow = InferResponseType<typeof c.proposals.$get, 200>[number]
export type Proposal = InferResponseType<(typeof c.proposals)[':id']['$get'], 200>
export type ProposalKind = ProposalRow['kind']

// The server's validated drafts (type-only import: nothing from the server is bundled).
export type { NutritionDraft } from '@/server/coach/nutrition'
export type { TrainingDraft } from '@/server/coach/training'

export const KIND_LABELS: Record<ProposalKind, string> = { piano_alimentare: 'Piano alimentare', scheda: 'Scheda di allenamento' }
export const STATUS_LABELS: Record<ProposalRow['status'], string> = {
  in_corso: 'In preparazione…',
  bozza: 'Da approvare',
  errore: 'Errore',
  approvata: 'Approvata',
  scartata: 'Scartata',
}

const id = (n: number) => ({ param: { id: String(n) } })

export const useCoachStatus = () => useQuery({ queryKey: ['coach', 'status'], queryFn: async () => unwrap(await c.status.$get()) })

// Poll while something is being generated.
export const useProposals = () =>
  useQuery({
    queryKey: ['coach', 'proposals'],
    queryFn: async () => unwrap(await c.proposals.$get()),
    refetchInterval: (q) => (q.state.data?.some((p) => p.status === 'in_corso') ? 3000 : false),
  })

export const useProposal = (proposalId: number) =>
  useQuery({
    queryKey: ['coach', 'proposal', proposalId],
    queryFn: async () => unwrap(await c.proposals[':id'].$get(id(proposalId))),
    refetchInterval: (q) => (q.state.data?.status === 'in_corso' ? 3000 : false),
  })

function useCoachMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(['coach', 'plans', 'training', 'day'].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  })
}

export const useRequestProposal = () =>
  useCoachMutation(async (json: { kind: ProposalKind; request?: string | null }) => unwrap(await c.proposals.$post({ json })))

export const useApprove = () => useCoachMutation(async (proposalId: number) => unwrap(await c.proposals[':id'].approve.$post(id(proposalId))))

export const useRetry = () => useCoachMutation(async (proposalId: number) => unwrap(await c.proposals[':id'].retry.$post(id(proposalId))))

export const useDiscard = () => useCoachMutation(async (proposalId: number) => unwrap(await c.proposals[':id'].discard.$post(id(proposalId))))

export type ReviewFacts = InferResponseType<typeof c.review.$get, 200>
export type ChatMessage = InferResponseType<typeof c.chat.$get, 200>[number]

export const useReviewFacts = () => useQuery({ queryKey: ['coach', 'review'], queryFn: async () => unwrap(await c.review.$get()) })

export const useStartReview = () =>
  useCoachMutation(async (json: { kinds: ProposalKind[]; request?: string | null }) => unwrap(await c.review.$post({ json })))

// Polls while a draft started from the chat is still being prepared, so its card updates by itself.
export const useChat = () =>
  useQuery({
    queryKey: ['coach', 'chat'],
    queryFn: async () => unwrap(await c.chat.$get()),
    refetchInterval: (q) => (q.state.data?.some((m) => m.proposal?.status === 'in_corso') ? 3000 : false),
  })

export type ChatAction = 'revisione' | 'piano_alimentare' | 'scheda'

export const useChatAction = () =>
  useCoachMutation(async (json: { action: ChatAction; request?: string | null }) => unwrap(await c.chat.action.$post({ json })))

export const useSendMessage = () => useCoachMutation(async (message: string) => unwrap(await c.chat.$post({ json: { message } })))

export const useClearChat = () => useCoachMutation(async () => unwrap(await c.chat.$delete()))

// True while the coach is preparing something: new requests wait (the server refuses them anyway).
export const useCoachBusy = () => useProposals().data?.some((p) => p.status === 'in_corso') ?? false
