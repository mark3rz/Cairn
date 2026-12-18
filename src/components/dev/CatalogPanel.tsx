import { GripVertical, Star } from 'lucide-react'
import { CATALOG, costPerRun } from '../../data/agentRegistry'
import { STAGES } from '../../data/stages'
import type { StageId } from '../../data/types'
import { formatCost, formatTokens } from '../../lib/agentOps'
import { useCairn } from '../../store/useCairn'
import { DRAG_TYPE } from './NetworkMap'

interface Props {
  installedKeys: Set<string>
  onInstall: (stage: StageId, key: string) => void
}

/** À la carte agents. Stars and fund counts are across every fund on Cairn; drag one onto a stage. */
export default function CatalogPanel({ installedKeys, onInstall }: Props) {
  const starred = useCairn((s) => s.starred)
  const toggleStar = useCairn((s) => s.toggleStar)
  const items = [...CATALOG].sort((a, b) => b.stars - a.stars)

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-heading">À la carte agents</h2>
        <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-500">Demo</span>
      </div>
      <p className="text-xs text-ink-500">
        Demo: shows how a fund would add agents other funds use. Publishers, stars and fund counts are made up, and these agents have no
        code, so they stay in dev. Drag one onto a stage in the map, or pick a stage.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {items.map((c) => {
          const mine = starred.includes(c.key)
          const installed = installedKeys.has(c.key)
          return (
            <li
              key={c.key}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(DRAG_TYPE, c.key)
                e.dataTransfer.effectAllowed = 'copy'
              }}
              className="flex cursor-grab items-start gap-2 py-3 active:cursor-grabbing"
            >
              <GripVertical size={14} className="mt-0.5 shrink-0 text-ink-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-ink-900">{c.name}</span>
                  <button
                    onClick={() => toggleStar(c.key)}
                    aria-pressed={mine}
                    className="inline-flex items-center gap-1 rounded-card border border-line px-1.5 py-0.5 text-xs font-semibold text-ink-700 hover:bg-subtle"
                    title={mine ? 'Unstar' : 'Star'}
                  >
                    <Star size={12} className={mine ? 'fill-ink-900 text-ink-900' : ''} aria-hidden="true" />
                    {c.stars + (mine ? 1 : 0)}
                  </button>
                </div>
                <p className="text-xs text-ink-700">{c.does}</p>
                <p className="mt-0.5 text-[11px] text-ink-500">
                  {c.publisher} · {c.funds} funds in prod · {formatTokens(c.tokensIn + c.tokensOut)} tokens, {formatCost(costPerRun(c.tokensIn, c.tokensOut))} a run
                  {c.connectors.length ? ` · needs ${c.connectors.join(', ')}` : ''}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  {installed && <span className="text-[11px] font-semibold text-green">Installed</span>}
                  <label className="sr-only" htmlFor={`add-${c.key}`}>
                    Add {c.name} to a stage
                  </label>
                  <select
                    id={`add-${c.key}`}
                    className="field h-7 w-auto py-0 text-[11px]"
                    value=""
                    onChange={(e) => e.target.value && onInstall(e.target.value as StageId, c.key)}
                  >
                    <option value="">Add to stage...</option>
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                        {c.suggested.includes(s.id) ? ' (suggested)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
