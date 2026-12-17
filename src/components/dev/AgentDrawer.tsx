import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { ExternalLink } from 'lucide-react'
import { ENV_LABEL, sourceUrl } from '../../data/agentRegistry'
import { personName } from '../../data/seed'
import { stageDef } from '../../data/stages'
import type { AgentEnv, AgentFeedback, RegistryAgent } from '../../data/types'
import type { AgentStats } from '../../lib/agentOps'
import { formatCost, formatTokens } from '../../lib/agentOps'
import { FEEDBACK_STATUS_TEXT, promotionIssueUrl } from '../../lib/feedback'
import { percent } from '../../lib/format'
import { formatDate } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { hasImpl } from '../../lib/agents/steps'
import HealthBadge from './HealthBadge'
import StepTester from './StepTester'

const NEXT: Record<AgentEnv, AgentEnv | null> = { dev: 'test', test: 'prod', prod: null }
const PREV: Record<AgentEnv, AgentEnv | null> = { prod: 'test', test: 'dev', dev: null }

interface Props {
  agent: RegistryAgent
  stats: AgentStats
  feedback: AgentFeedback[]
  onClose: () => void
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="mt-0.5 text-base font-bold text-ink-900">{value}</div>
    </div>
  )
}

export default function AgentDrawer({ agent, stats, feedback, onClose }: Props) {
  const moveAgent = useCairn((s) => s.moveAgent)
  const retireAgent = useCairn((s) => s.retireAgent)
  const registry = useCairn((s) => s.registry)
  const next = NEXT[agent.env]
  const prev = PREV[agent.env]
  const replaces = agent.replaces ? registry.find((a) => a.id === agent.replaces) : undefined
  const runnable = agent.role === 'step' && hasImpl(agent.id)
  const demoOnly = agent.role === 'step' && !hasImpl(agent.id)
  const data = stats.perDay.map((runs, i) => ({ i, runs, label: `${stats.perDay.length - 1 - i} days ago` }))

  return (
    <Modal title={agent.name} wide onClose={onClose}>
      <p className="text-ink-700">{agent.does}</p>
      <p className="text-xs text-ink-500">
        {stageDef(agent.stage).label} · {agent.role === 'lead' ? 'Investor-facing lead' : 'Step agent'} · {ENV_LABEL[agent.env]} · v{agent.version} ·{' '}
        {agent.origin === 'cairn' ? 'Cairn offering' : agent.origin === 'catalog' ? 'À la carte' : 'Built in-house'}
        {replaces ? ` · Replaces ${replaces.name} when it reaches prod` : ''}
      </p>

      <div className="grid grid-cols-2 gap-4 rounded-card border border-line p-4 sm:grid-cols-4">
        <Fact label="Runs, 30 days" value={`${stats.runs}${stats.realRuns ? ` (${stats.realRuns} real)` : ''}`} />
        <Fact label="Output kept" value={stats.acceptRate === null ? '-' : percent(stats.acceptRate)} />
        <Fact label="Thumbs up" value={stats.upRate === null ? '-' : `${percent(stats.upRate)} of ${stats.up + stats.down}`} />
        <div>
          <div className="eyebrow">Health</div>
          <div className="mt-1">
            <HealthBadge health={stats.health} />
          </div>
        </div>
        <Fact
          label={stats.tokensMeasured ? `Tokens per run (measured, ${stats.liveRuns} live)` : 'Tokens per run (estimate)'}
          value={`${formatTokens(stats.avgIn)} in, ${formatTokens(stats.avgOut)} out`}
        />
        <Fact label="Cost per run" value={formatCost(stats.costPerRun)} />
        <Fact label="Cost, 30 days" value={formatCost(stats.cost)} />
        <Fact label="Connectors" value={agent.connectors.join(', ') || 'None'} />
      </div>

      <div>
        <div className="eyebrow">Runs per day, last 30 days</div>
        <div className="mt-2 h-24" role="img" aria-label={`Runs per day: ${stats.perDay.join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
              <XAxis dataKey="i" hide />
              <Tooltip
                cursor={{ fill: 'var(--bg-subtle)' }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-card border border-line bg-white px-2 py-1 text-xs shadow-pop">
                      {payload[0].payload.label}: {payload[0].payload.runs} runs
                    </div>
                  ) : null
                }
              />
              <Bar dataKey="runs" fill="var(--ink-900)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-1 text-xs text-ink-500">Runs made in this app, plus demo history when that box is ticked on the dev page.</p>
      </div>

      {demoOnly && (
        <p className="rounded-card border border-line bg-subtle p-3 text-sm text-ink-700">
          <span className="font-semibold text-ink-900">Demo agent.</span> À la carte agents show how a fund would add agents from other
          publishers. This one has no code behind it, so it cannot run or move past dev.
        </p>
      )}
      {runnable && <StepTester agent={agent} />}

      <div>
        <div className="eyebrow">Investor feedback</div>
        {feedback.length === 0 ? (
          <p className="mt-1 text-sm text-ink-500">None yet.</p>
        ) : (
          <ul className="mt-1 space-y-2">
            {feedback.map((f) => (
              <li key={f.id} className="text-sm">
                <span className="font-semibold text-ink-900">{personName(f.by)}</span>
                <span className="text-ink-500">
                  {' '}
                  · {formatDate(f.at)} · {FEEDBACK_STATUS_TEXT[f.status]}
                  {f.rating ? ` · ${f.rating === 'up' ? 'thumbs up' : 'thumbs down'}` : ''}
                </span>
                <div className="text-ink-700">{f.comment || f.suggestion}</div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-500" title="Links go to Cairn's own repository. A fund would connect its own GitHub for its own agents.">
            GitHub demo
          </span>
          {!demoOnly && (
            <a href={sourceUrl(agent.sourcePath)} target="_blank" rel="noreferrer noopener" className="link-secondary inline-flex items-center gap-1">
              Source <ExternalLink size={12} />
            </a>
          )}
          {next && (
            <a
              href={promotionIssueUrl(agent, next)}
              target="_blank"
              rel="noreferrer noopener"
              className="link-secondary inline-flex items-center gap-1"
            >
              Open a promotion issue <ExternalLink size={12} />
            </a>
          )}
        </div>
        {agent.role === 'step' && (
          <div className="flex gap-2">
            <Button size="sm" variant="pass" onClick={() => { retireAgent(agent.id); onClose() }}>
              Retire
            </Button>
            {prev && (
              <Button size="sm" variant="quiet" onClick={() => moveAgent(agent.id, 'demote')}>
                Back to {ENV_LABEL[prev]}
              </Button>
            )}
            {next && (
              <Button size="sm" disabled={demoOnly} title={demoOnly ? 'Demo agent: no code behind it' : undefined} onClick={() => moveAgent(agent.id, 'promote')}>
                Promote to {ENV_LABEL[next]}
              </Button>
            )}
          </div>
        )}
      </div>
      {agent.role === 'lead' && (
        <p className="text-xs text-ink-500">The lead is what investors click. Change it by changing its steps.</p>
      )}
    </Modal>
  )
}
