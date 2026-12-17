import type { Company, CompanyStatus, Vertical } from '../data/types'
import { daysInProcess, daysInStage } from './time'
import type { SlaStatus } from './time'

export const SLA_TEXT: Record<SlaStatus, string> = {
  ok: 'text-ink-900',
  amber: 'text-amber',
  red: 'text-red',
}

export type SortKey = 'newest' | 'process' | 'stage'

export interface BoardFilterState {
  query: string
  vertical: Vertical | 'all'
  ownerId: string
  status: CompanyStatus | 'all'
  sort: SortKey
}

export const DEFAULT_FILTERS: BoardFilterState = {
  query: '',
  vertical: 'all',
  ownerId: 'all',
  status: 'all',
  sort: 'newest',
}

export function applyFilters(companies: Company[], f: BoardFilterState, now: Date): Company[] {
  const q = f.query.trim().toLowerCase()
  const rows = companies.filter(
    (c) =>
      (f.vertical === 'all' || c.vertical === f.vertical) &&
      (f.ownerId === 'all' || c.ownerId === f.ownerId) &&
      (f.status === 'all' || c.status === f.status) &&
      (!q || [c.name, c.oneLiner, c.founderName].some((s) => s.toLowerCase().includes(q))),
  )
  const sorters: Record<SortKey, (a: Company, b: Company) => number> = {
    newest: (a, b) => b.receivedAt.localeCompare(a.receivedAt),
    process: (a, b) => daysInProcess(b, now) - daysInProcess(a, now),
    // Closed and passed deals have no live stage clock, so they sort last.
    stage: (a, b) =>
      Number(b.status === 'active') - Number(a.status === 'active') || daysInStage(b, now) - daysInStage(a, now),
  }
  return [...rows].sort(sorters[f.sort])
}
