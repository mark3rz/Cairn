import { useState } from 'react'
import { Loader2, Play } from 'lucide-react'
import type { RegistryAgent } from '../../data/types'
import { buildInput } from '../../lib/agents/context'
import { runStep } from '../../lib/agents/run'
import type { StepOutput } from '../../lib/agents/steps'
import { newId } from '../../lib/id'
import { formatDateTime } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import TraceList from './TraceList'

/**
 * Runs one step agent against one company from the dev view. This is how test and dev agents are tried before
 * promotion. The output is shown here only; it never files anything on the company.
 */
export default function StepTester({ agent }: { agent: RegistryAgent }) {
  const companies = useCairn((s) => s.companies)
  const fund = useCairn((s) => s.fund)
  const inbox = useCairn((s) => s.inbox)
  const live = useCairn((s) => s.liveAgents)
  const currentUserId = useCairn((s) => s.currentUserId)
  const testRuns = useCairn((s) => s.testRuns)
  const addTestRun = useCairn((s) => s.addTestRun)
  const withRoom = companies.filter((c) => c.status !== 'passed')
  const [companyId, setCompanyId] = useState(withRoom.find((c) => c.dataRoom.length)?.id ?? withRoom[0]?.id ?? '')
  const [running, setRunning] = useState(false)
  const last = testRuns.find((r) => r.agentId === agent.id)

  const run = async () => {
    const company = companies.find((c) => c.id === companyId)
    if (!company) return
    setRunning(true)
    try {
      const input = buildInput(company, agent.stage, fund, inbox)
      const { output, trace } = await runStep(agent, { input, prior: new Map<string, StepOutput>() }, live)
      addTestRun({
        id: newId('test'),
        agentId: agent.id,
        companyId,
        at: new Date().toISOString(),
        by: currentUserId,
        summary: output.summary,
        findings: output.findings,
        drafts: output.drafts.map((d) => ({ name: d.name, slot: d.slot, content: d.content })),
        trace,
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="rounded-card border border-line p-4">
      <div className="eyebrow">Try it on a deal</div>
      <p className="mt-1 text-xs text-ink-500">
        Runs only this agent, {live ? 'with Claude if set up' : 'on the mock (turn on live agents in Settings for Claude)'}. Nothing is filed on the deal.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select className="field w-56" value={companyId} onChange={(e) => setCompanyId(e.target.value)} aria-label="Company to test on">
          {withRoom.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.dataRoom.length ? '' : ' (no data room)'}
            </option>
          ))}
        </select>
        <Button size="sm" variant="secondary" onClick={run} disabled={running || !companyId}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
          {running ? 'Running' : 'Run this agent'}
        </Button>
      </div>
      {last && (
        <div className="mt-3 space-y-2 text-sm">
          <div className="text-xs text-ink-500">
            Last run on {companies.find((c) => c.id === last.companyId)?.name}, {formatDateTime(last.at)}
          </div>
          <p className="text-ink-900">{last.summary}</p>
          {last.findings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-ink-700">
              {last.findings.map((f, i) => (
                <li key={i}>
                  <span className={f.level === 'flag' ? 'font-semibold text-red' : ''}>{f.level === 'flag' ? 'Flag: ' : ''}</span>
                  {f.text}
                </li>
              ))}
            </ul>
          )}
          {last.drafts.length > 0 && (
            <details>
              <summary className="cursor-pointer text-xs font-semibold text-ink-700">{last.drafts.length} draft(s)</summary>
              {last.drafts.map((d) => (
                <pre key={d.name} className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-card bg-subtle p-2 text-xs text-ink-700">
                  {d.name}
                  {'\n\n'}
                  {d.content}
                </pre>
              ))}
            </details>
          )}
          <TraceList trace={[last.trace]} />
        </div>
      )}
    </div>
  )
}
