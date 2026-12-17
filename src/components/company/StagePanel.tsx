import { Lock } from 'lucide-react'
import { stageDef, stageIndex } from '../../data/stages'
import type { Company, StageId } from '../../data/types'
import { isEditable } from '../../lib/rules'
import { formatDate } from '../../lib/time'
import AgentSection from './AgentSection'
import ApprovalSection from './ApprovalSection'
import DocumentsSection from './DocumentsSection'
import NextStepsSection from './NextStepsSection'
import SummarySection from './SummarySection'

interface Props {
  company: Company
  stage: StageId
  now: Date
  onApproved: () => void
}

export default function StagePanel({ company, stage, now, onApproved }: Props) {
  const def = stageDef(stage)
  const record = company.stages[stage]
  const editable = isEditable(company, stage)

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <div className="eyebrow">
            Stage {stageIndex(stage) + 1} of 7{record.enteredAt ? ` · Entered ${formatDate(record.enteredAt)}` : ''}
          </div>
          <h2 className="title mt-1 text-2xl">{def.label}</h2>
          <p className="text-sm text-ink-500">{def.purpose}</p>
        </div>
        {!editable && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink-500">
            <Lock size={12} /> Read-only
          </span>
        )}
      </div>

      <div className="mt-6">
        <AgentSection key={`${company.id}-${stage}`} company={company} stage={stage} />
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <DocumentsSection company={company} stage={stage} />
        <div className="space-y-8">
          <SummarySection company={company} stage={stage} />
          <NextStepsSection key={`${company.id}-${stage}`} company={company} stage={stage} now={now} />
        </div>
      </div>

      <div className="mt-8">
        <ApprovalSection key={`${company.id}-${stage}`} company={company} stage={stage} onApproved={onApproved} />
      </div>
    </div>
  )
}
