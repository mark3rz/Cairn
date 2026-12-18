import { Check, X } from 'lucide-react'
import { STAGES } from '../../data/stages'
import type { Company, StageId } from '../../data/types'
import { stageState } from '../../lib/rules'

interface Props {
  company: Company
  selected: StageId
  onSelect: (stage: StageId) => void
}

function Stone({ company, stage }: { company: Company; stage: StageId }) {
  const state = stageState(company, stage)
  if (state === 'past') {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink-900 text-white">
        <Check size={12} strokeWidth={3} />
      </span>
    )
  }
  if (state === 'future') {
    return <span className="block h-5 w-5 rounded-full border-2 border-line-strong bg-white" />
  }
  if (company.status === 'passed') {
    return (
      <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-ink-400 text-white">
        <X size={14} strokeWidth={3} />
      </span>
    )
  }
  return (
    <span
      className="block h-[26px] w-[26px] rounded-full bg-orange"
      style={{ boxShadow: '0 0 0 6px var(--orange-100)' }}
    />
  )
}

export default function StageBar({ company, selected, onSelect }: Props) {
  return (
    <ol className="flex items-start">
      {STAGES.map((s, i) => {
        const state = stageState(company, s.id)
        const clickable = state !== 'future'
        const isSelected = selected === s.id
        const nextState = STAGES[i + 1] ? stageState(company, STAGES[i + 1].id) : null
        const segmentDone = nextState !== null && nextState !== 'future'
        return (
          <li key={s.id} className="relative flex flex-1 flex-col items-center">
            {i < STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-1/2 top-[13px] h-0.5 w-full ${segmentDone ? 'bg-ink-900' : 'bg-line'}`}
              />
            )}
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onSelect(s.id)}
              aria-current={isSelected ? 'step' : undefined}
              className="group relative z-10 flex flex-col items-center gap-2 rounded-card px-2 disabled:cursor-default"
            >
              <span className="flex h-[26px] items-center">
                <Stone company={company} stage={s.id} />
              </span>
              <span
                className={`text-xs ${
                  isSelected
                    ? 'font-bold text-ink-900 underline decoration-ink-900 decoration-2 underline-offset-4'
                    : clickable
                      ? 'font-semibold text-ink-700 group-hover:underline group-hover:decoration-orange group-hover:decoration-2 group-hover:underline-offset-4'
                      : 'font-medium text-ink-400'
                }`}
              >
                {s.label}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
