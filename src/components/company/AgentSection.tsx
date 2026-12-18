import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Loader2, Pencil } from 'lucide-react'
import { agentFor } from '../../data/agents'
import { personName } from '../../data/seed'
import type { Company, StageId } from '../../data/types'
import { formatCost, formatTokens, pipelineLoad, prodPipeline } from '../../lib/agentOps'
import { buildInput } from '../../lib/agents/context'
import { runAgent } from '../../lib/agents/run'
import type { RunProgress } from '../../lib/agents/run'
import { isEditable } from '../../lib/rules'
import { formatDateTime } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import AgentRunCard from './AgentRunCard'
import AgentUpdates from './AgentUpdates'
import FeedbackPrompt from './FeedbackPrompt'

interface Props {
  company: Company
  stage: StageId
}

const STATUS_TEXT = { proposed: 'Waiting for review', accepted: 'Accepted', discarded: 'Discarded' } as const

/** The stage agent: run it, edit its instructions, review and accept or discard what it drafts. */
export default function AgentSection({ company, stage }: Props) {
  const agent = agentFor(stage)
  const fund = useCairn((s) => s.fund)
  const inbox = useCairn((s) => s.inbox)
  const live = useCairn((s) => s.liveAgents)
  const currentUserId = useCairn((s) => s.currentUserId)
  const addAgentRun = useCairn((s) => s.addAgentRun)
  const acceptAgentRun = useCairn((s) => s.acceptAgentRun)
  const discardAgentRun = useCairn((s) => s.discardAgentRun)
  const setAgentInstructions = useCairn((s) => s.setAgentInstructions)
  const registry = useCairn((s) => s.registry)
  const feedback = useCairn((s) => s.feedback)

  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<RunProgress | null>(null)
  const [editing, setEditing] = useState(false)
  const custom = company.agentInstructions[stage]
  const [draft, setDraft] = useState(custom ?? agent.instructions)
  const [historyOpen, setHistoryOpen] = useState(false)

  const editable = isEditable(company, stage)
  const runs = company.stages[stage].agentRuns
  const pending = runs.find((r) => r.status === 'proposed') ?? null
  const history = runs.filter((r) => r !== pending)
  const steps = prodPipeline(registry, stage).filter((a) => a.role === 'step')
  const load = pipelineLoad(registry, stage)
  const lastDecided = runs.find((r) => r.status !== 'proposed')
  const askFeedback = editable && lastDecided && lastDecided === runs[0] && !feedback.some((f) => f.runId === lastDecided.id)

  const run = async () => {
    setRunning(true)
    try {
      const input = buildInput(company, stage, fund, inbox)
      const result = await runAgent(input, live, currentUserId, steps, setProgress)
      addAgentRun(company.id, stage, result)
    } finally {
      setRunning(false)
      setProgress(null)
    }
  }

  const saveInstructions = () => {
    setAgentInstructions(company.id, stage, draft.trim() === agent.instructions ? null : draft)
    setEditing(false)
  }

  return (
    <section className="rounded-card border border-line bg-subtle/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex gap-3">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white text-ink-900">
            <Bot size={16} />
          </span>
          <div>
            <h3 className="section-heading">{agent.name}</h3>
            <p className="text-sm text-ink-700">{agent.does}</p>
            <p className="mt-1 text-xs text-ink-500">
              Reads: {agent.reads.join(', ')}, and this company's chat. {custom ? 'Using your edited instructions.' : ''}
            </p>
            <p className="mt-0.5 text-xs text-ink-500">
              Runs {steps.length} step {steps.length === 1 ? 'agent' : 'agents'} · planned {formatTokens(load.tokensIn + load.tokensOut)} tokens,{' '}
              {formatCost(load.cost)} a run when live ·{' '}
              <Link to={`/dev?agent=${agent.id}`} className="link-tertiary">
                Dev view
              </Link>
            </p>
          </div>
        </div>
        {editable && (
          <div className="flex gap-2">
            <Button size="sm" variant="quiet" onClick={() => { setDraft(custom ?? agent.instructions); setEditing((v) => !v) }}>
              <Pencil size={14} /> Instructions
            </Button>
            <Button size="sm" onClick={run} disabled={running || pending !== null} title={pending ? 'Review the last run first' : undefined}>
              {running ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
              {running ? 'Running' : runs.length ? 'Run again' : 'Run agent'}
            </Button>
          </div>
        )}
      </div>

      {editing && (
        <div className="mt-4">
          <label className="eyebrow" htmlFor={`instr-${stage}`}>Instructions for this company</label>
          <textarea
            id={`instr-${stage}`}
            className="field mt-1 min-h-28 bg-white"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-2 flex justify-end gap-2">
            {custom && (
              <Button size="sm" variant="quiet" onClick={() => { setAgentInstructions(company.id, stage, null); setEditing(false) }}>
                Reset to default
              </Button>
            )}
            <Button size="sm" variant="quiet" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" onClick={saveInstructions} disabled={!draft.trim()}>Save instructions</Button>
          </div>
        </div>
      )}

      {running && (
        <div className="mt-4 text-sm text-ink-500">
          <p>
            Reading this company's file{live ? ' with Claude' : ''}. Nothing is saved until you accept.
            {live && ' Live steps can take a minute or two each.'}
          </p>
          {progress && progress.total > 0 && (
            <p className="mt-1 text-ink-700">
              {progress.current
                ? `Step ${progress.done + 1} of ${progress.total}: ${progress.current}`
                : `All ${progress.total} steps done. Putting the results together.`}
            </p>
          )}
        </div>
      )}

      {pending && !running && (
        <div className="mt-4 rounded-card border border-line-strong bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-ink-900">Proposed output</span>
            {editable && (
              <div className="flex gap-2">
                <Button size="sm" variant="quiet" onClick={() => discardAgentRun(company.id, stage, pending.id)}>Discard</Button>
                <Button size="sm" onClick={() => acceptAgentRun(company.id, stage, pending.id)}>Accept and file</Button>
              </div>
            )}
          </div>
          <AgentRunCard run={pending} stage={stage} />
          {editable && (
            <p className="mt-3 text-xs text-ink-500">
              Accepting files the drafts, adds the summary and next steps. It does not approve the stage.
            </p>
          )}
        </div>
      )}

      {!pending && !running && runs.length === 0 && (
        <p className="mt-3 text-sm text-ink-500">
          {editable ? 'Not run yet. The agent drafts; you decide what is kept.' : 'No agent runs at this stage.'}
        </p>
      )}

      {askFeedback && lastDecided && (
        <FeedbackPrompt key={lastDecided.id} companyId={company.id} stage={stage} run={lastDecided} agentName={agent.name} />
      )}

      <AgentUpdates stage={stage} agentId={agent.id} />

      {history.length > 0 && (
        <div className="mt-3">
          <button className="link-tertiary text-xs" onClick={() => setHistoryOpen((v) => !v)}>
            {historyOpen ? 'Hide' : 'Show'} earlier runs ({history.length})
          </button>
          {historyOpen && (
            <ul className="mt-2 space-y-3">
              {history.map((r) => (
                <li key={r.id} className="rounded-card border border-line bg-white p-3">
                  <div className="mb-2 text-xs font-semibold text-ink-700">
                    {STATUS_TEXT[r.status]}
                    {r.decidedBy && r.decidedAt ? ` by ${personName(r.decidedBy)}, ${formatDateTime(r.decidedAt)}` : ''}
                  </div>
                  <AgentRunCard run={r} stage={stage} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
