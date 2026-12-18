import { costPerRun } from '../data/agentRegistry'
import type { AgentDay } from '../data/agentHistory'
import { HISTORY_DAYS } from '../data/agentHistory'
import { STAGES } from '../data/stages'
import type { AgentFeedback, Company, RegistryAgent, StageId, StepTrace } from '../data/types'
import { daysAgo } from './time'

export type Health = 'reliable' | 'watch' | 'poor' | 'new'

export interface AgentStats {
  runs: number
  accepted: number
  discarded: number
  up: number
  down: number
  /** Runs per day over the window, oldest first. */
  perDay: number[]
  acceptRate: number | null
  upRate: number | null
  health: Health
  costPerRun: number
  /** Estimated spend over the window. */
  cost: number
  /** Runs made in this app (board and dev view), not demo history. */
  realRuns: number
  /** Of those, runs that called Claude. */
  liveRuns: number
  /** Average tokens per run: measured from live runs when there are any, otherwise the planning estimate. */
  avgIn: number
  avgOut: number
  tokensMeasured: boolean
}

export interface StatsOptions {
  /** Count the 30 days of demo history. Off shows only runs made in this app. */
  includeDemo: boolean
  testRuns: { agentId: string; at: string; trace: StepTrace }[]
}

/** Agent runs recorded on the board, with the step agents that ran inside each. */
function boardRuns(companies: Company[]) {
  return companies.flatMap((c) => STAGES.flatMap((s) => c.stages[s.id].agentRuns))
}

export function healthOf(runs: number, acceptRate: number | null, upRate: number | null, rated: number): Health {
  if (runs < 5) return 'new'
  const signals = [acceptRate, rated >= 3 ? upRate : null].filter((v): v is number => v !== null)
  if (signals.some((v) => v < 0.5)) return 'poor'
  if (signals.some((v) => v < 0.7)) return 'watch'
  return 'reliable'
}

export function agentStats(
  agent: RegistryAgent,
  history: AgentDay[],
  companies: Company[],
  feedback: AgentFeedback[],
  now: Date,
  opts: StatsOptions = { includeDemo: true, testRuns: [] },
): AgentStats {
  const days = Array.from({ length: HISTORY_DAYS }, (_, i) => daysAgo(HISTORY_DAYS - 1 - i, now).slice(0, 10))
  const index = new Map(days.map((d, i) => [d, i]))
  const perDay = days.map(() => 0)
  let accepted = 0
  let discarded = 0
  let up = 0
  let down = 0

  let realRuns = 0
  let liveRuns = 0
  let liveIn = 0
  let liveOut = 0
  const countTrace = (t: StepTrace | undefined) => {
    if (!t || t.source === 'skipped') return
    if (t.source === 'live') {
      liveRuns += 1
      liveIn += t.inputTokens
      liveOut += t.outputTokens
    }
  }
  for (const h of opts.includeDemo ? history : []) {
    if (h.agentId !== agent.id) continue
    const i = index.get(h.day)
    if (i === undefined) continue
    perDay[i] += h.runs
    accepted += h.accepted
    discarded += h.discarded
    up += h.up
    down += h.down
  }
  for (const r of boardRuns(companies)) {
    const ran = agent.role === 'lead' ? r.agentId === agent.id : (r.steps ?? []).includes(agent.id)
    if (!ran) continue
    realRuns += 1
    if (agent.role === 'lead') {
      for (const t of r.trace ?? []) countTrace(t)
    } else countTrace(r.trace?.find((t) => t.agentId === agent.id))
    const i = index.get(r.at.slice(0, 10))
    if (i !== undefined) perDay[i] += 1
    if (r.status === 'accepted') accepted += 1
    if (r.status === 'discarded') discarded += 1
  }
  if (agent.role === 'lead') {
    for (const f of feedback) {
      if (f.agentId !== agent.id || f.demo) continue
      if (f.rating === 'up') up += 1
      if (f.rating === 'down') down += 1
    }
  }

  for (const t of opts.testRuns) {
    if (t.agentId !== agent.id) continue
    realRuns += 1
    countTrace(t.trace)
    const i = index.get(t.at.slice(0, 10))
    if (i !== undefined) perDay[i] += 1
  }
  if (agent.role === 'lead' && liveRuns) {
    // A lead's live tokens are the sum of its steps; count runs, not step calls.
    const leadLive = boardRuns(companies).filter((r) => r.agentId === agent.id && r.trace?.some((t) => t.source === 'live')).length
    liveRuns = leadLive || liveRuns
  }

  let runs = 0
  for (const n of perDay) runs += n
  const decided = accepted + discarded
  const acceptRate = decided ? accepted / decided : null
  const upRate = up + down ? up / (up + down) : null
  const tokensMeasured = liveRuns > 0
  const avgIn = tokensMeasured ? Math.round(liveIn / liveRuns) : agent.tokensIn
  const avgOut = tokensMeasured ? Math.round(liveOut / liveRuns) : agent.tokensOut
  const unit = costPerRun(avgIn, avgOut)
  return {
    runs,
    accepted,
    discarded,
    up,
    down,
    perDay,
    acceptRate,
    upRate,
    health: healthOf(runs, acceptRate, upRate, up + down),
    costPerRun: unit,
    cost: unit * runs,
    realRuns,
    liveRuns,
    avgIn,
    avgOut,
    tokensMeasured,
  }
}

/** The lead plus prod steps a stage runs today, in order. */
export function prodPipeline(registry: RegistryAgent[], stage: StageId): RegistryAgent[] {
  return registry
    .filter((a) => a.stage === stage && a.env === 'prod' && !a.retired)
    .sort((a, b) => a.order - b.order)
}

/** Tokens and cost for one investor click: the lead and every prod step. */
export function pipelineLoad(registry: RegistryAgent[], stage: StageId) {
  const agents = prodPipeline(registry, stage)
  let tokensIn = 0
  let tokensOut = 0
  for (const a of agents) {
    tokensIn += a.tokensIn
    tokensOut += a.tokensOut
  }
  return { tokensIn, tokensOut, cost: costPerRun(tokensIn, tokensOut), connectors: [...new Set(agents.flatMap((a) => a.connectors))] }
}

export const HEALTH_TEXT: Record<Health, string> = {
  reliable: 'Reliable',
  watch: 'Watch',
  poor: 'Poor returns',
  new: 'Too few runs',
}

export function formatTokens(n: number): string {
  if (n < 1000) return String(n)
  const k = n / 1000
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}K`
}

export function formatCost(usd: number): string {
  if (usd < 1) return `$${usd.toFixed(2)}`
  return `$${usd < 100 ? usd.toFixed(1).replace(/\.0$/, '') : Math.round(usd)}`
}
