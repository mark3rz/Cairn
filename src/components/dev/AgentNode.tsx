import { ENV_LABEL } from '../../data/agentRegistry'
import type { RegistryAgent } from '../../data/types'
import type { AgentStats } from '../../lib/agentOps'
import { formatTokens } from '../../lib/agentOps'
import HealthBadge from './HealthBadge'

interface Props {
  agent: RegistryAgent
  stats: AgentStats
  onOpen: () => void
}

const ORIGIN_TEXT = { cairn: 'Cairn', internal: 'Internal', catalog: 'À la carte' } as const

/** One agent in the network. Prod is solid, test and dev are dashed. */
export default function AgentNode({ agent, stats, onOpen }: Props) {
  const lead = agent.role === 'lead'
  const border = agent.env === 'prod' ? 'border-solid' : 'border-dashed'
  return (
    <button
      onClick={onOpen}
      className={`group w-full rounded-card border ${border} ${lead ? 'border-ink-900 bg-white' : 'border-line-strong bg-white'} p-2 text-left shadow-sm hover:bg-subtle`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className={`group-hover-link text-[13px] leading-tight text-ink-900 ${lead ? 'font-extrabold' : 'font-semibold'}`}>{agent.name}</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-500">
        <span>{ENV_LABEL[agent.env]}</span>
        <span>· {lead ? 'Investor-facing' : ORIGIN_TEXT[agent.origin]}</span>
        {agent.version > 1 && <span>· v{agent.version}</span>}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <HealthBadge health={stats.health} />
        <span className="text-[11px] text-ink-500" title="Runs in the last 30 days, and average tokens per run">
          {stats.runs} runs · {formatTokens(agent.tokensIn + agent.tokensOut)}
        </span>
      </div>
    </button>
  )
}
