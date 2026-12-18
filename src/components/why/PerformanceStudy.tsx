import { ARMS, MEASURES, PROTOCOL, RESULTS, STUDY } from '../../data/performanceStudy'
import { formatUsd } from '../../lib/format'

/** An example agent performance study: the design, and results that are marked as illustrative. */
export default function PerformanceStudy() {
  return (
    <section className="rounded-card border-2 border-ink-900 p-6">
      <p className="eyebrow">The crux: agents measured against the work they replace</p>
      <h2 className="title mt-1 text-2xl">What an agent performance test looks like</h2>
      <p className="mt-2 max-w-3xl text-sm text-ink-700">
        Stars show what other funds install. A performance test shows whether an agent is as good as the person doing the work today. Each test
        pits a Cairn agent against plain Claude and an analyst on the same question, scored blind.
      </p>

      <div className="mt-4 rounded-card border border-line-strong bg-subtle px-4 py-3 text-sm text-ink-700">
        <span className="font-semibold text-ink-900">Example study.</span> The design below is how Cairn would test an agent. The results are
        illustrative, not measured. The reference market sizes are real published figures.
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <h3 className="section-heading">{STUDY.title}</h3>
          <p className="mt-2 text-sm text-ink-900">{STUDY.question}</p>
          <p className="mt-2 text-sm text-ink-700">{STUDY.why}</p>
          <h4 className="eyebrow mt-4">Reference</h4>
          <ul className="mt-1 space-y-1 text-sm">
            {STUDY.references.map((r) => (
              <li key={r.source}>
                <a href={r.url} target="_blank" rel="noreferrer" className="link-secondary">
                  {r.source}
                </a>
                <span className="text-ink-700">: {r.figure}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-ink-500">{STUDY.referenceNote}</p>
        </div>
        <div>
          <h4 className="eyebrow">Three arms</h4>
          <ul className="mt-1 space-y-2 text-sm">
            {ARMS.map((a) => (
              <li key={a.id}>
                <span className="font-semibold text-ink-900">{a.name}</span> <span className="text-ink-500">({a.who})</span>
                <span className="block text-ink-700">{a.how}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="mb-2 text-left text-xs text-ink-500">Illustrative results, not measured.</caption>
          <thead>
            <tr className="border-b border-line text-left">
              <th className="eyebrow py-2 pr-4 font-normal">Measure</th>
              {ARMS.map((a) => (
                <th key={a.id} className="eyebrow py-2 pr-4 font-normal">
                  {a.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="py-2 pr-4 font-semibold text-ink-900">Estimate, 2025</td>
              {RESULTS.map((r) => (
                <td key={r.armId} className="py-2 pr-4 text-ink-900">
                  {formatUsd(r.estimateUsd)}
                </td>
              ))}
            </tr>
            {MEASURES.map((m) => (
              <tr key={m.id} className="border-b border-line align-top">
                <td className="py-2 pr-4">
                  <span className="font-semibold text-ink-900">{m.label}</span>
                  <span className="block text-xs text-ink-500">{m.how}</span>
                </td>
                {RESULTS.map((r) => (
                  <td key={r.armId} className="py-2 pr-4 text-ink-700">
                    {r.values[m.id]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 max-w-3xl text-sm text-ink-700">
        <span className="font-semibold text-ink-900">How to read it.</span> In this example the agent matches the analyst on accuracy and cites
        more, at a few minutes and cents per study. Plain Claude is fast but overshoots and cites little, which is why the agent's structure and
        data room matter.
      </p>

      <h4 className="eyebrow mt-6">How a real study would run</h4>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-ink-700">
        {PROTOCOL.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
    </section>
  )
}
