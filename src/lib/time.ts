import { stageDef } from '../data/stages'
import type { Company, StageId } from '../data/types'

const DAY_MS = 24 * 60 * 60 * 1000

export type SlaStatus = 'ok' | 'amber' | 'red'

/** ISO timestamp for `days` days before `now`. */
export function daysAgo(days: number, now: Date = new Date()): string {
  return new Date(now.getTime() - days * DAY_MS).toISOString()
}

/** Whole days between two timestamps, never negative. */
export function daysBetween(fromIso: string, to: Date | string = new Date()): number {
  const end = typeof to === 'string' ? new Date(to) : to
  return Math.max(0, Math.floor((end.getTime() - new Date(fromIso).getTime()) / DAY_MS))
}

/** When a passed or portfolio company left the process, from its activity log. */
export function endedAt(company: Company): string | null {
  if (company.status === 'active') return null
  const kind = company.status === 'passed' ? 'passed' : 'closed'
  return company.activity.find((a) => a.kind === kind)?.at ?? null
}

/** Days since the pitch arrived. Stops counting once the deal leaves the process. */
export function daysInProcess(company: Company, now: Date = new Date()): number {
  return daysBetween(company.receivedAt, endedAt(company) ?? now)
}

/** Days in the current stage. Stops counting once the deal leaves the process. */
export function daysInStage(company: Company, now: Date = new Date()): number {
  return daysBetween(company.stageEnteredAt, endedAt(company) ?? now)
}

export function slaStatus(stage: StageId, days: number): SlaStatus {
  const { amber, red } = stageDef(stage).sla
  if (days >= red) return 'red'
  if (days >= amber) return 'amber'
  return 'ok'
}

export function companySla(company: Company, now: Date = new Date()): SlaStatus {
  if (company.status !== 'active') return 'ok'
  return slaStatus(company.currentStage, daysInStage(company, now))
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function dayLabel(days: number): string {
  return days === 1 ? '1 day' : `${days} days`
}
