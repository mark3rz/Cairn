import { useState } from 'react'
import type { DragEvent } from 'react'
import { STAGES } from '../../data/stages'
import type { AgentEnv, RegistryAgent, StageId } from '../../data/types'
import type { AgentStats } from '../../lib/agentOps'
import AgentNode from './AgentNode'

export const DRAG_TYPE = 'application/x-cairn-catalog'

interface Props {
  registry: RegistryAgent[]
  stats: Map<string, AgentStats>
  env: AgentEnv | 'all'
  onOpen: (id: string) => void
  onDrop: (stage: StageId, catalogKey: string) => void
}

/**
 * The agent network: one column per stage, left to right in deal order. Each lead agent
 * (what the investor sees) runs its step agents top to bottom, then hands off to the next stage.
 */
export default function NetworkMap({ registry, stats, env, onOpen, onDrop }: Props) {
  const [over, setOver] = useState<StageId | null>(null)

  const drop = (stage: StageId) => (e: DragEvent) => {
    e.preventDefault()
    setOver(null)
    const key = e.dataTransfer.getData(DRAG_TYPE)
    if (key) onDrop(stage, key)
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid min-w-[1120px] grid-cols-7 gap-3">
        {STAGES.map((s, i) => {
          const agents = registry
            .filter((a) => a.stage === s.id && !a.retired)
            .filter((a) => a.role === 'lead' || env === 'all' || a.env === env)
            .sort((a, b) => a.order - b.order)
          const lead = agents.find((a) => a.role === 'lead')
          const steps = agents.filter((a) => a.role === 'step')
          return (
            <div key={s.id} className="flex flex-col">
              <div className="mb-2 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-ink-500">
                <span>
                  {i + 1}. {s.label}
                </span>
                {i < STAGES.length - 1 && <span aria-hidden="true" className="ml-auto text-ink-400">→</span>}
              </div>
              {lead && <AgentNode agent={lead} stats={stats.get(lead.id)!} onOpen={() => onOpen(lead.id)} />}
              <ol className="ml-3 border-l border-line-strong pl-2" aria-label={`${s.label} steps`}>
                {steps.map((a) => (
                  <li key={a.id} className="relative pt-2 before:absolute before:-left-2 before:top-6 before:h-px before:w-2 before:bg-line-strong">
                    <AgentNode agent={a} stats={stats.get(a.id)!} onOpen={() => onOpen(a.id)} />
                  </li>
                ))}
                {steps.length === 0 && <li className="pt-2 text-xs text-ink-400">No {env === 'all' ? '' : `${env} `}steps</li>}
              </ol>
              <div
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes(DRAG_TYPE)) {
                    e.preventDefault()
                    setOver(s.id)
                  }
                }}
                onDragLeave={() => setOver(null)}
                onDrop={drop(s.id)}
                className={`mt-2 rounded-card border border-dashed px-2 py-3 text-center text-[11px] ${
                  over === s.id ? 'border-ink-900 bg-subtle text-ink-900' : 'border-line-strong text-ink-400'
                }`}
              >
                Drop an agent here. It lands in dev.
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
