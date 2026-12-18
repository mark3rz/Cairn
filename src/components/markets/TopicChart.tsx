import { Line, LineChart, ReferenceArea, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TopicSignal } from '../../lib/markets'
import { MARKETS, dayLabel, isSimulated, rollingAverage } from '../../lib/markets'

interface Datum {
  day: string
  mentions: number
  avg: number | null
  spike: boolean
}

function DayTooltip({ active, payload }: { active?: boolean; payload?: { payload: Datum }[] }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-card border border-line bg-white px-3 py-2 text-xs shadow-pop">
      <div className="font-semibold text-ink-900">
        {dayLabel(d.day)}
        {isSimulated(d.day) ? ' (simulated)' : ''}
      </div>
      <div className="text-ink-700">{d.mentions} mentions</div>
      {d.avg !== null && <div className="text-ink-500">7-day average {d.avg.toFixed(1)}</div>}
      {d.spike && <div className="font-semibold text-amber">Broke out of its 28-day range</div>}
    </div>
  )
}

/** Daily mentions (thin) with the 7-day average (bold). Spike days are marked. */
export default function TopicChart({ signal }: { signal: TopicSignal }) {
  const avg = rollingAverage(signal.topic.points)
  const spikes = new Set(signal.spikeDays)
  const data: Datum[] = MARKETS.days.map((day, i) => ({ day, mentions: signal.topic.points[i], avg: avg[i], spike: spikes.has(i) }))
  const simEnd = MARKETS.simulatedThrough
  const lastSim = simEnd ? data.filter((d) => d.day <= simEnd).at(-1)?.day : undefined

  return (
    <div className="h-[260px]" role="img" aria-label={`${signal.topic.label}: daily mentions over ${data.length} days`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <XAxis
            dataKey="day"
            tickFormatter={dayLabel}
            interval={13}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            tick={{ fill: 'var(--ink-500)', fontSize: 11 }}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-500)', fontSize: 11 }} width={40} />
          {lastSim && (
            <ReferenceArea x1={data[0].day} x2={lastSim} fill="var(--bg-subtle)" fillOpacity={1} ifOverflow="hidden" />
          )}
          <Tooltip content={<DayTooltip />} cursor={{ stroke: 'var(--border-strong)' }} />
          <Line type="linear" dataKey="mentions" stroke="var(--ink-400)" strokeWidth={1} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="avg" stroke="var(--ink-900)" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
          {data
            .filter((d) => d.spike)
            .map((d) => (
              <ReferenceDot key={d.day} x={d.day} y={d.mentions} r={5} fill="var(--amber)" stroke="var(--bg)" strokeWidth={2} />
            ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
