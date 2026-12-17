import { STAGES, stageIndex } from '../data/stages'
import { PASS_REASONS, VERTICALS } from '../data/types'
import type { Company, FundConfig, PassReason, Vertical } from '../data/types'
import { companySla, daysBetween } from './time'

export interface FundStats {
  activeCount: number
  pastSlaCount: number
  deployedUsd: number
  fundSizeUsd: number
  inPlayUsd: number
  inPlayCount: number
  avgDaysPerStage: number | null
  approvedStageCount: number
  passRate: number | null
  passedCount: number
  decidedCount: number
  reservesUsd: number
}

export function fundStats(companies: Company[], fund: FundConfig, now: Date): FundStats {
  const active = companies.filter((c) => c.status === 'active')
  const withCheck = active.filter((c) => c.checkUsd !== null)
  const durations = companies.flatMap((c) =>
    STAGES.map((s) => c.stages[s.id]).flatMap((r) =>
      r.enteredAt && r.approval ? [daysBetween(r.enteredAt, r.approval.at)] : [],
    ),
  )
  const passed = companies.filter((c) => c.status === 'passed').length
  const decided = passed + companies.filter((c) => c.status === 'portfolio').length
  return {
    activeCount: active.length,
    pastSlaCount: active.filter((c) => companySla(c, now) !== 'ok').length,
    deployedUsd: companies.reduce((sum, c) => sum + c.deployedUsd, 0),
    fundSizeUsd: fund.sizeUsd,
    inPlayUsd: withCheck.reduce((sum, c) => sum + (c.checkUsd ?? 0), 0),
    inPlayCount: withCheck.length,
    avgDaysPerStage: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
    approvedStageCount: durations.length,
    passRate: decided ? passed / decided : null,
    passedCount: passed,
    decidedCount: decided,
    reservesUsd: companies.reduce((sum, c) => sum + suggestedReserve(c, fund), 0),
  }
}

/** How many deals ever reached each stage. */
export function funnel(companies: Company[]): { stage: string; count: number }[] {
  return STAGES.map((s, i) => ({
    stage: s.label,
    count: companies.filter((c) => stageIndex(c.currentStage) >= i).length,
  }))
}

export function passesByReason(companies: Company[]): { reason: PassReason; count: number }[] {
  return PASS_REASONS.map((reason) => ({
    reason,
    count: companies.filter((c) => c.status === 'passed' && c.passReason === reason).length,
  }))
}

export interface VerticalRow {
  vertical: Vertical
  active: number
  passed: number
  portfolio: number
  inPlayUsd: number
  deployedUsd: number
}

export function byVertical(companies: Company[]): VerticalRow[] {
  return VERTICALS.map((vertical) => {
    const rows = companies.filter((c) => c.vertical === vertical)
    return {
      vertical,
      active: rows.filter((c) => c.status === 'active').length,
      passed: rows.filter((c) => c.status === 'passed').length,
      portfolio: rows.filter((c) => c.status === 'portfolio').length,
      inPlayUsd: rows.filter((c) => c.status === 'active').reduce((s, c) => s + (c.checkUsd ?? 0), 0),
      deployedUsd: rows.reduce((s, c) => s + c.deployedUsd, 0),
    }
  })
}

/**
 * Suggested follow-on reserve for one deal: the initial check (or the proposed check while active)
 * times the fund's reserve ratio for the round we enter at. Passed deals reserve nothing.
 */
export function suggestedReserve(c: Company, fund: FundConfig): number {
  if (c.status === 'passed') return 0
  const check = c.status === 'portfolio' ? c.deployedUsd : (c.checkUsd ?? 0)
  return Math.round(check * fund.reserveRatios[c.round])
}
