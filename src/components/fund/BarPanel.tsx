import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface Datum {
  label: string
  count: number
}

interface Props {
  title: string
  note: string
  data: Datum[]
  unit: string
  empty?: string
}

function ChartTooltip({ active, payload, unit }: { active?: boolean; payload?: { payload: Datum }[]; unit: string }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-card border border-line bg-white px-3 py-2 text-xs shadow-pop">
      <div className="font-semibold text-ink-900">{d.label}</div>
      <div className="text-ink-700">
        {d.count} {d.count === 1 ? unit : `${unit}s`}
      </div>
    </div>
  )
}

/** Single-series horizontal bar chart in ink. One hue, no legend, values labelled at bar ends. */
export default function BarPanel({ title, note, data, unit, empty }: Props) {
  const total = data.reduce((s, d) => s + d.count, 0)
  return (
    <section className="card p-5">
      <h2 className="section-heading">{title}</h2>
      <p className="text-xs text-ink-500">{note}</p>
      {total === 0 && empty ? (
        <p className="py-16 text-center text-sm text-ink-400">{empty}</p>
      ) : (
        <div className="mt-4 h-[260px]" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.count}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barCategoryGap={6}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="label"
                width={92}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--ink-700)', fontSize: 12 }}
              />
              <Tooltip cursor={{ fill: 'var(--bg-subtle)' }} content={<ChartTooltip unit={unit} />} />
              <Bar dataKey="count" fill="var(--ink-900)" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
                <LabelList dataKey="count" position="right" fill="var(--ink-700)" fontSize={12} fontWeight={600} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
