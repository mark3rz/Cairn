import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts'
import type { TopicSignal } from '../../lib/markets'
import { rollingAverage } from '../../lib/markets'
import SignalBadge from './SignalBadge'

interface Props {
  signal: TopicSignal
  selected: boolean
  onSelect: () => void
}

/** One topic: 7-day average on its own scale, its flag, and whether a deal already covers it. */
export default function TopicSparkCard({ signal, selected, onSelect }: Props) {
  const data = rollingAverage(signal.topic.points).map((avg, i) => ({ i, avg }))
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={`card group flex flex-col p-3 text-left transition-colors hover:bg-subtle ${selected ? 'ring-2 ring-ink-900' : ''}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="group-hover-link truncate text-sm font-bold text-ink-900">{signal.topic.label}</span>
        <span className="shrink-0 text-[11px] text-ink-500">{signal.topic.vertical ?? 'Outside thesis'}</span>
      </div>
      <div className="mt-1 h-10" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
            <YAxis hide domain={[0, 'dataMax']} />
            <Line type="monotone" dataKey="avg" stroke="var(--ink-900)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <SignalBadge signal={signal} />
        <span className="text-[11px] text-ink-500">{signal.covered.length ? `${signal.covered.length} in Investors` : 'Not in Investors'}</span>
      </div>
    </button>
  )
}
