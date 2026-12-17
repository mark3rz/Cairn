import type { StepTrace } from '../../data/types'
import { formatTokens } from '../../lib/agentOps'

const SOURCE_TEXT: Record<StepTrace['source'], string> = { live: 'Claude', mock: 'Mock', skipped: 'Skipped', failed: 'Failed' }

/** What each step agent did in one run: engine, tokens (measured or estimated) and time. */
export default function TraceList({ trace }: { trace: StepTrace[] }) {
  const measured = trace.filter((t) => t.source === 'live')
  const inTok = measured.reduce((s, t) => s + t.inputTokens, 0)
  const outTok = measured.reduce((s, t) => s + t.outputTokens, 0)
  return (
    <details className="text-xs text-ink-700">
      <summary className="cursor-pointer font-semibold text-ink-700">
        {trace.length} step agent{trace.length === 1 ? '' : 's'} ran
        {measured.length > 0 && ` · ${formatTokens(inTok)} in, ${formatTokens(outTok)} out, measured`}
      </summary>
      <ol className="mt-2 space-y-1">
        {trace.map((t, i) => (
          <li key={`${t.agentId}-${i}`} className="flex flex-wrap gap-x-2">
            <span className="font-semibold text-ink-900">
              {i + 1}. {t.name}
            </span>
            <span className="text-ink-500">
              {SOURCE_TEXT[t.source]}
              {t.source !== 'skipped' && (t.inputTokens || t.outputTokens)
                ? ` · ${formatTokens(t.inputTokens)} in, ${formatTokens(t.outputTokens)} out${t.estimated ? ' (est.)' : ''}`
                : ''}
              {t.source === 'live' ? ` · ${(t.ms / 1000).toFixed(1)}s` : ''}
            </span>
            <span className="w-full pl-4 text-ink-500">
              {t.summary}
              {t.note ? ` ${t.note}` : ''}
            </span>
          </li>
        ))}
      </ol>
    </details>
  )
}
