import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import BoardFilters from '../components/board/BoardFilters'
import BoardTable from '../components/board/BoardTable'
import Button from '../components/ui/Button'
import { DEFAULT_FILTERS, applyFilters } from '../lib/board'
import { formatUsd } from '../lib/format'
import { suggestedReserve } from '../lib/fund'
import type { BoardFilterState } from '../lib/board'
import { usePageTitle } from '../lib/usePageTitle'
import { useNow } from '../lib/useNow'
import { useCairn } from '../store/useCairn'

export default function BoardPage() {
  usePageTitle('Investors')
  const companies = useCairn((s) => s.companies)
  const [filters, setFilters] = useState<BoardFilterState>(DEFAULT_FILTERS)
  const now = useNow()
  const rows = useMemo(() => applyFilters(companies, filters, now), [companies, filters, now])
  const fund = useCairn((s) => s.fund)
  const activeCount = companies.filter((c) => c.status === 'active').length
  const reserves = useMemo(() => companies.reduce((sum, c) => sum + suggestedReserve(c, fund), 0), [companies, fund])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="title text-3xl">Investors</h1>
          <p className="mt-1 text-sm text-ink-500">
            Every deal in process. {activeCount} active of {companies.length}. Every move needs a human approval.
          </p>
        </div>
        <div className="text-right">
          <div className="eyebrow">Suggested reserves</div>
          <div className="title text-2xl">{formatUsd(reserves)}</div>
          <Link to="/fund" className="link-tertiary text-xs">
            Ratios in fund settings
          </Link>
        </div>
      </div>

      <BoardFilters value={filters} onChange={setFilters} />

      {rows.length > 0 ? (
        <BoardTable companies={rows} now={now} />
      ) : (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <p className="section-heading">No deals match these filters</p>
          <p className="text-sm text-ink-500">Try a different vertical, owner, or status.</p>
          <Button size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Clear filters
          </Button>
        </div>
      )}

      {companies.length > 0 && rows.length > 0 && (
        <p className="text-xs text-ink-500">
          Days turn amber, then red, past each stage's SLA. New pitches arrive in the{' '}
          <Link to="/inbox" className="link-tertiary">
            Inbox
          </Link>
          .
        </p>
      )}
    </div>
  )
}
