import { costPerRun } from '../../data/agentRegistry'
import { formatCost, formatTokens } from '../../lib/agentOps'
import { liveEngine } from '../../lib/claude'
import { formatDateTime } from '../../lib/time'
import { useCairn } from '../../store/useCairn'

/** Behind the scenes: every real Claude call from this browser, with the exact text sent and received. */
export default function CallLog() {
  const calls = useCairn((s) => s.callLog)
  const totalIn = calls.reduce((s, c) => s + c.inputTokens, 0)
  const totalOut = calls.reduce((s, c) => s + c.outputTokens, 0)

  return (
    <section className="card p-5">
      <h2 className="section-heading">Claude calls</h2>
      <p className="text-xs text-ink-500">
        Every live call from this browser, newest first, with the exact text sent and the token counts Claude reported. The local
        server also writes each call to <code>logs/claude-calls.jsonl</code>.
        {calls.length > 0 && ` Last ${calls.length}: ${formatTokens(totalIn)} in, ${formatTokens(totalOut)} out, about ${formatCost(costPerRun(totalIn, totalOut))}.`}
      </p>
      {calls.length === 0 ? (
        <p className="mt-3 text-sm text-ink-500">
          {liveEngine()
            ? 'No live calls yet. Turn on live agents in Settings, then run an agent.'
            : 'Live agents are not set up on this computer, so every run so far used the mock. See the README to add an API key or use Claude Code.'}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {calls.map((c) => (
            <li key={c.id} className="py-2">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink-900">{c.purpose}</span>
                  <span className="text-xs text-ink-500">
                    {formatTokens(c.inputTokens)} in, {formatTokens(c.outputTokens)} out · {formatCost(costPerRun(c.inputTokens, c.outputTokens))} ·{' '}
                    {(c.ms / 1000).toFixed(1)}s · {c.engine === 'api' ? 'API' : 'Claude Code'} · {formatDateTime(c.at)}
                  </span>
                </summary>
                <div className="mt-2 grid gap-2 lg:grid-cols-3">
                  {(
                    [
                      ['System prompt sent', c.system],
                      ['Message sent', c.user],
                      ['Reply received', c.text],
                    ] as const
                  ).map(([label, text]) => (
                    <div key={label}>
                      <div className="eyebrow">{label}</div>
                      <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded-card bg-subtle p-2 text-[11px] text-ink-700">{text}</pre>
                    </div>
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
