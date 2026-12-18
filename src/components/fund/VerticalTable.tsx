import type { VerticalRow } from '../../lib/fund'
import { formatUsd } from '../../lib/format'

export default function VerticalTable({ rows }: { rows: VerticalRow[] }) {
  const cell = 'px-4 py-2.5 text-right'
  return (
    <section className="card overflow-x-auto">
      <div className="px-5 pt-5">
        <h2 className="section-heading">By vertical</h2>
        <p className="text-xs text-ink-500">In play is the proposed check on active deals.</p>
      </div>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="border-y border-line bg-subtle">
            <th className="eyebrow px-5 py-2.5 text-left">Vertical</th>
            <th className={`eyebrow ${cell}`}>Active</th>
            <th className={`eyebrow ${cell}`}>Passed</th>
            <th className={`eyebrow ${cell}`}>Portfolio</th>
            <th className={`eyebrow ${cell}`}>In play</th>
            <th className={`eyebrow ${cell} pr-5`}>Deployed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.vertical} className="border-b border-line last:border-b-0">
              <td className="px-5 py-2.5 font-semibold text-ink-900">{r.vertical}</td>
              <td className={cell}>{r.active}</td>
              <td className={cell}>{r.passed}</td>
              <td className={cell}>{r.portfolio}</td>
              <td className={cell}>{r.inPlayUsd ? formatUsd(r.inPlayUsd) : '-'}</td>
              <td className={`${cell} pr-5 font-semibold text-ink-900`}>{r.deployedUsd ? formatUsd(r.deployedUsd) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
