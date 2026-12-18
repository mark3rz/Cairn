import { useState } from 'react'
import { Download, Loader2, Play } from 'lucide-react'
import { formatCost, formatTokens } from '../../lib/agentOps'
import { CASES, KEY_STATUS, runCase, summarize, toCsv } from '../../lib/evalBench'
import type { CaseResult } from '../../lib/evalBench'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'

/** Runs the intake answer key and shows expected versus got, pass or fail, and tokens. */
export default function TestBench() {
  const live = useCairn((s) => s.liveAgents)
  const [results, setResults] = useState<CaseResult[]>([])
  const [running, setRunning] = useState(false)
  const sum = summarize(results)

  const runAll = async () => {
    setRunning(true)
    setResults([])
    try {
      for (const c of CASES) {
        const r = await runCase(c, live)
        setResults((prev) => [...prev, r])
      }
    } finally {
      setRunning(false)
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(results)], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `cairn-intake-eval-${live ? 'live' : 'mock'}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="section-heading">Intake test bench</h2>
          <p className="max-w-3xl text-xs text-ink-500">
            {CASES.length} cases from <code>src/evals/intake-cases.json</code>, each with its answer key. Runs the same intake code as the
            inbox, {live ? 'calling Claude (live agents are on)' : 'on the mock (turn on live agents in Settings to test Claude)'}.
          </p>
          {KEY_STATUS === 'draft' && (
            <p className="mt-1 max-w-3xl text-xs font-semibold text-amber">
              Draft answer key. Claude wrote the expected answers for the new cases; the team reviews them before the bench is run for the report.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {results.length > 0 && !running && (
            <Button size="sm" variant="quiet" onClick={download}>
              <Download size={14} /> CSV
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={runAll} disabled={running}>
            {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            {running ? `Running ${results.length + 1} of ${CASES.length}` : 'Run all cases'}
          </Button>
        </div>
      </div>

      {results.length > 0 && (
        <>
          <p className="mt-3 text-sm text-ink-900">
            <span className="font-bold">
              {sum.passed} of {sum.total} passed.
            </span>{' '}
            <span className="text-ink-700">
              {formatTokens(sum.inTok)} in, {formatTokens(sum.outTok)} out ({sum.measured ? 'measured' : 'mock estimate'}), about{' '}
              {formatCost(sum.cost)}
              {sum.costPerCorrect !== null ? `, ${formatCost(sum.costPerCorrect)} per correct answer` : ''}.
            </span>
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink-500">
                  <th className="eyebrow py-2 pr-2">Case</th>
                  <th className="eyebrow py-2 pr-2">Field</th>
                  <th className="eyebrow py-2 pr-2">Expected</th>
                  <th className="eyebrow py-2 pr-2">Got</th>
                  <th className="eyebrow py-2 pr-2">Result</th>
                  <th className="eyebrow py-2 text-right">Tokens</th>
                </tr>
              </thead>
              <tbody>
                {results.flatMap((r) =>
                  r.fields.map((f, i) => (
                    <tr key={`${r.id}-${f.field}`} className={i === r.fields.length - 1 ? 'border-b border-line' : ''}>
                      <td className="py-1 pr-2 align-top">
                        {i === 0 && (
                          <>
                            <span className="font-semibold text-ink-900">{r.id}</span>
                            {r.adversarial && <span className="ml-1 text-[11px] text-ink-500">built to fail</span>}
                            <span className="block text-[11px] text-ink-500">{r.note}</span>
                            {r.fellBack && <span className="block text-[11px] text-amber">{r.fellBack}</span>}
                          </>
                        )}
                      </td>
                      <td className="py-1 pr-2 text-ink-700">{f.field}</td>
                      <td className="py-1 pr-2 text-ink-700">{f.expected}</td>
                      <td className="py-1 pr-2 text-ink-900">{f.got}</td>
                      <td className={`py-1 pr-2 font-semibold ${f.pass ? 'text-green' : 'text-red'}`}>{f.pass ? 'Pass' : 'Fail'}</td>
                      <td className="py-1 text-right text-xs text-ink-500">
                        {i === 0 ? `${formatTokens(r.inputTokens)} / ${formatTokens(r.outputTokens)}${r.estimated ? ' est.' : ''}` : ''}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
