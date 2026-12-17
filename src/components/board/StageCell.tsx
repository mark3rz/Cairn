import { Check } from 'lucide-react'
import { stageIndex } from '../../data/stages'
import type { Company, StageId } from '../../data/types'
import { formatUsd } from '../../lib/format'
import { daysInStage, slaStatus } from '../../lib/time'
import { SLA_TEXT } from '../../lib/board'

interface Props {
  company: Company
  stage: StageId
  now: Date
}

export default function StageCell({ company, stage, now }: Props) {
  const diff = stageIndex(stage) - stageIndex(company.currentStage)

  if (diff < 0 || (diff === 0 && company.status === 'portfolio')) {
    if (stage === 'close') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-green">
          <Check size={14} strokeWidth={3} /> {formatUsd(company.deployedUsd)} in
        </span>
      )
    }
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink-900 text-white" title="Done">
        <Check size={12} strokeWidth={3} />
      </span>
    )
  }

  if (diff > 0) return <span className="inline-block h-2 w-2 rounded-full border border-line-strong" aria-hidden="true" />

  if (company.status === 'passed') {
    return (
      <span className="text-xs leading-tight text-ink-500">
        <span className="font-semibold">Passed</span>
        <br />
        {company.passReason}
      </span>
    )
  }

  const days = daysInStage(company, now)
  const sla = slaStatus(stage, days)
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border border-orange bg-orange-100 px-2 py-0.5 text-[11px] font-bold ${SLA_TEXT[sla]}`}
      title={`Day ${days} in stage. ${sla === 'ok' ? 'Within SLA' : sla === 'amber' ? 'Past amber SLA' : 'Past red SLA'}`}
    >
      Day {days}
      <span className="hidden xl:inline">&nbsp;in stage</span>
    </span>
  )
}
