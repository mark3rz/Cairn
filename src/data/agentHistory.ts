import { SEED_REGISTRY } from './agentRegistry'
import type { AgentChange, AgentFeedback, StageId } from './types'
import { daysAgo } from '../lib/time'

/** One agent's runs on one day. Steps share their lead's accept and discard counts. */
export interface AgentDay {
  agentId: string
  day: string
  runs: number
  accepted: number
  discarded: number
  up: number
  down: number
}

/** Demo history: how often each lead runs a day, how often its output is kept, and how investors rate each agent. */
const LEAD_PROFILE: Record<string, { perDay: number; accept: number }> = {
  intake: { perDay: 3.2, accept: 0.94 },
  thesis: { perDay: 2.1, accept: 0.82 },
  call: { perDay: 1.3, accept: 0.78 },
  diligence: { perDay: 0.9, accept: 0.66 },
  memo: { perDay: 0.4, accept: 0.71 },
  terms: { perDay: 0.2, accept: 0.85 },
  closing: { perDay: 0.15, accept: 0.9 },
}

/** Share of thumbs up when this agent is rated. Market notes is the weak link. */
const UP_RATE: Record<string, number> = {
  'diligence.market': 0.32,
  'diligence.references': 0.62,
  'memo.write': 0.55,
  'diligence.claims': 0.9,
  'diligence.captable': 0.85,
  'diligence.market_v2': 0.8,
}

function rng(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

function poisson(mean: number, r: () => number): number {
  let k = 0
  let p = Math.exp(-mean)
  let s = p
  const u = r()
  while (u > s && k < 50) {
    k += 1
    p *= mean / k
    s += p
  }
  return k
}

export const HISTORY_DAYS = 30

export function makeAgentHistory(now: Date): AgentDay[] {
  const out: AgentDay[] = []
  for (let d = HISTORY_DAYS; d >= 1; d--) {
    const day = daysAgo(d, now).slice(0, 10)
    for (const lead of SEED_REGISTRY.filter((a) => a.role === 'lead')) {
      const profile = LEAD_PROFILE[lead.id]
      const r = rng(`${lead.id}-${d}`)
      const runs = poisson(profile.perDay, r)
      let accepted = 0
      for (let i = 0; i < runs; i++) if (r() < profile.accept) accepted += 1
      const members = SEED_REGISTRY.filter((a) => a.stage === lead.stage)
      for (const a of members) {
        const ar = rng(`${a.id}-${d}`)
        // Test agents run on fixtures a few times a week; dev agents on a developer's machine now and then.
        const own = a.env === 'prod' ? runs : a.env === 'test' ? poisson(0.6, ar) : poisson(0.25, ar)
        const own_accepted = a.env === 'prod' ? accepted : Math.round(own * (UP_RATE[a.id] ?? 0.8))
        let up = 0
        let down = 0
        for (let i = 0; i < own; i++) {
          if (ar() < 0.45) {
            if (ar() < (UP_RATE[a.id] ?? profile.accept)) up += 1
            else down += 1
          }
        }
        out.push({ agentId: a.id, day, runs: own, accepted: own_accepted, discarded: own - own_accepted, up, down })
      }
    }
  }
  return out
}

function fb(
  id: string,
  ago: number,
  now: Date,
  f: Omit<AgentFeedback, 'id' | 'at' | 'runId' | 'companyId' | 'demo' | 'response' | 'linkedAgentId' | 'suggestion' | 'comment'> &
    Partial<Pick<AgentFeedback, 'response' | 'linkedAgentId' | 'suggestion' | 'comment'>>,
): AgentFeedback {
  return { id, at: daysAgo(ago, now), runId: null, companyId: null, demo: true, comment: '', suggestion: '', response: '', linkedAgentId: null, ...f }
}

export function makeSeedFeedback(now: Date): AgentFeedback[] {
  return [
    fb('fb_demo_1', 12, now, {
      by: 'emily',
      stage: 'diligence',
      agentId: 'diligence',
      rating: 'down',
      comment: 'Market notes read like a template. No named competitors, no sizing I could defend at IC.',
      status: 'in_dev',
      response: 'Market notes writer v2 adds named competitors and a bottom-up size. It is in dev.',
      linkedAgentId: 'diligence.market_v2',
    }),
    fb('fb_demo_2', 9, now, {
      by: 'priya',
      stage: 'diligence',
      agentId: 'diligence',
      rating: 'up',
      comment: 'The ARR mismatch flag saved us a bad call.',
      suggestion: 'Recompute the cap table after the round. Option pool math is wrong more often than not.',
      status: 'in_dev',
      response: 'Cap table checker is built and running in test.',
      linkedAgentId: 'diligence.captable',
    }),
    fb('fb_demo_3', 6, now, {
      by: 'daniel',
      stage: 'ic_review',
      agentId: 'memo',
      rating: 'down',
      comment: 'Memos run three pages. Partners want one page with the flags up top.',
      status: 'new',
    }),
    fb('fb_demo_4', 4, now, {
      by: 'tom',
      stage: 'first_call',
      agentId: 'call',
      rating: null,
      suggestion: 'Check founders’ past roles against public sources before the first call.',
      status: 'new',
    }),
    fb('fb_demo_5', 3, now, { by: 'mariajose', stage: 'screen', agentId: 'thesis', rating: 'up', comment: 'Fit checklist is right on.', status: 'new' }),
    fb('fb_demo_6', 2, now, {
      by: 'emily',
      stage: 'diligence',
      agentId: 'diligence',
      rating: 'down',
      comment: 'Reference notes missed that one customer is still a pilot.',
      status: 'new',
    }),
  ]
}

export function makeSeedChanges(now: Date): AgentChange[] {
  const c = (id: string, ago: number, by: string, stage: StageId, agentId: string, text: string): AgentChange => ({
    id,
    at: daysAgo(ago, now),
    by,
    stage,
    agentId,
    text,
    feedbackIds: [],
  })
  return [
    c('chg_demo_1', 20, 'tom', 'diligence', 'diligence.claims', 'Claim checker v3 in prod: checks churn and pilots as well as ARR.'),
    c('chg_demo_2', 8, 'tom', 'diligence', 'diligence.captable', 'Cap table checker moved to test.'),
    c('chg_demo_3', 5, 'mark', 'ic_review', 'memo.reserves', 'Reserve calculator in prod: memos include the suggested reserve.'),
  ]
}
