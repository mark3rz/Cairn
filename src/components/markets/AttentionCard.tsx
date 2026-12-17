import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { VerticalMarket, WeekPoint } from '../../lib/markets'
import { latest, momentum } from '../../lib/markets'
import { formatDate } from '../../lib/time'

interface Props {
  market: VerticalMarket
  yMax: number
  activeDeals: number
  selected: boolean
  onSelect: () => void
}

function WeekTooltip({ active, payload }: { active?: boolean; payload?: { payload: WeekPoint }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-card border border-line bg-white px-2.5 py-1.5 text-xs shadow-pop">
      <div className="font-semibold text-ink-900">Week of {formatDate(`${p.week}T12:00:00Z`)}</div>
      <div className="text-ink-700">{p.mentions === null ? 'Not pulled' : `${p.mentions} mentions`}</div>
    </div>
  )
}

/** One vertical's weekly Hacker News mentions. Cards share a y-scale so they compare. */
export default function AttentionCard({ market, yMax, activeDeals, selected, onSelect }: Props) {
  const m = momentum(market.series)
  const last = latest(market.series)
  const empty = market.series.length === 0

  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={`card group flex flex-col p-4 text-left transition-colors hover:bg-subtle ${selected ? 'ring-2 ring-ink-900' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="section-heading group-hover-link">{market.vertical}</div>
          <div className="text-xs text-ink-500">Query: "{market.query}"</div>
        </div>
        <div className="text-right">
          <div className="title text-2xl">{last ?? '-'}</div>
          <div className="text-[11px] text-ink-500">last week</div>
        </div>
      </div>

      {empty ? (
        <p className="flex h-[88px] items-center justify-center text-xs text-ink-400">Not pulled yet. Run the refresh.</p>
      ) : (
        <div className="mt-2 h-[88px]" role="img" aria-label={`${market.vertical} weekly mentions: ${market.series.map((p) => p.mentions ?? 'none').join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={market.series} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
              <XAxis dataKey="week" hide />
              <YAxis hide domain={[0, yMax]} />
              <Tooltip content={<WeekTooltip />} cursor={{ stroke: 'var(--border-strong)' }} />
              <Area
                type="monotone"
                dataKey="mentions"
                stroke="var(--ink-900)"
                strokeWidth={2}
                fill="var(--ink-900)"
                fillOpacity={0.06}
                connectNulls={false}
                dot={false}
                activeDot={{ r: 4, fill: 'var(--ink-900)', stroke: 'var(--bg)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-ink-700">
          {m ? `${m.change >= 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(m.change * 100))}% vs prior 4 weeks` : 'No trend yet'}
        </span>
        <span className="text-ink-500">
          {activeDeals} active {activeDeals === 1 ? 'deal' : 'deals'}
        </span>
      </div>
    </button>
  )
}
