import { useMemo } from 'react'
import BarPanel from '../components/fund/BarPanel'
import StatTile from '../components/fund/StatTile'
import VerticalTable from '../components/fund/VerticalTable'
import { FUND } from '../data/seed'
import { byVertical, fundStats, funnel, passesByReason } from '../lib/fund'
import { formatUsd, percent } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'
import { useNow } from '../lib/useNow'
import { useCairn } from '../store/useCairn'

export default function FundPage() {
  usePageTitle('Fund')
  const companies = useCairn((s) => s.companies)
  const now = useNow()
  const stats = useMemo(() => fundStats(companies, now), [companies, now])
  const funnelData = useMemo(() => funnel(companies).map((d) => ({ label: d.stage, count: d.count })), [companies])
  const passData = useMemo(() => passesByReason(companies)
        .filter((d) => d.count > 0)
        .map((d) => ({ label: d.reason, count: d.count })), [companies])
  const verticalRows = useMemo(() => byVertical(companies), [companies])
  const deployedShare = stats.deployedUsd / stats.fundSizeUsd

  return (
    <div className="space-y-6">
      <div>
        <h1 className="title text-3xl">{FUND.name}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {formatUsd(FUND.sizeUsd)} fund, vintage {FUND.vintage}, checks of {FUND.checkRange}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile
          label="Active deals"
          value={String(stats.activeCount)}
          detail={stats.pastSlaCount ? `${stats.pastSlaCount} past their stage SLA` : 'All within SLA'}
        />
        <StatTile label="Capital deployed" value={formatUsd(stats.deployedUsd)} detail={`${percent(deployedShare)} of ${formatUsd(stats.fundSizeUsd)}`}>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-ink-900" style={{ width: `${Math.max(deployedShare * 100, 1)}%` }} />
          </div>
        </StatTile>
        <StatTile
          label="Capital in play"
          value={formatUsd(stats.inPlayUsd)}
          detail={`Proposed checks on ${stats.inPlayCount} active ${stats.inPlayCount === 1 ? 'deal' : 'deals'}`}
        />
        <StatTile
          label="Avg days per stage"
          value={stats.avgDaysPerStage === null ? '-' : stats.avgDaysPerStage.toFixed(1)}
          detail={`Across ${stats.approvedStageCount} approved stages`}
        />
        <StatTile
          label="Pass rate"
          value={stats.passRate === null ? '-' : percent(stats.passRate)}
          detail={`${stats.passedCount} passed of ${stats.decidedCount} decided`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BarPanel title="Funnel" note="Deals that reached each stage" data={funnelData} unit="deal" />
        <BarPanel title="Passes by reason" note="Why deals left the board. Reasons with no passes are left out." data={passData} unit="pass" empty="No passes yet." />
      </div>

      <VerticalTable rows={verticalRows} />
    </div>
  )
}
