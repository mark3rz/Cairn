import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { STAGES, stageDef, stageIndex } from '../../data/stages'
import { personName } from '../../data/seed'
import type { Company, StageId } from '../../data/types'
import { formatUsd } from '../../lib/format'
import { isEditable, missingSlots } from '../../lib/rules'
import { formatDateTime } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'

interface Props {
  company: Company
  stage: StageId
  onApproved: () => void
}

export default function ApprovalSection({ company, stage, onApproved }: Props) {
  const approveStage = useCairn((s) => s.approveStage)
  const currentUserId = useCairn((s) => s.currentUserId)
  const [note, setNote] = useState('')
  const def = stageDef(stage)
  const approval = company.stages[stage].approval
  const next = STAGES[stageIndex(stage) + 1]

  if (approval) {
    return (
      <section className="rounded-card border border-line bg-subtle p-4">
        <div className="flex items-center gap-2 text-sm">
          <ShieldCheck size={16} className="text-green" />
          <span className="font-semibold text-ink-900">{def.approveLabel}</span>
        </div>
        <p className="mt-1 text-sm text-ink-700">
          Approved by {personName(approval.by)}, {formatDateTime(approval.at)}
        </p>
        {approval.note && <p className="mt-2 text-sm italic text-ink-700">"{approval.note}"</p>}
      </section>
    )
  }

  if (!isEditable(company, stage)) {
    return (
      <section className="rounded-card border border-line bg-subtle p-4 text-sm text-ink-500">
        {company.status === 'passed'
          ? `Passed at this stage: ${company.passReason}. No approval was recorded.`
          : 'Not approved.'}
      </section>
    )
  }

  const missing = missingSlots(company, stage)
  const blocked = missing.length > 0
  const outcome = next
    ? `Moves ${company.name} to ${next.label}.`
    : `Moves ${company.name} to the portfolio and records ${formatUsd(company.checkUsd ?? 0)} deployed.`

  return (
    <section className="rounded-card border border-line p-4">
      <h3 className="section-heading">Approval</h3>
      <p className="mt-1 text-sm text-ink-500">
        {outcome} Approving as {personName(currentUserId)}.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          className="field min-w-48 flex-1"
          placeholder="Note (optional)"
          aria-label="Approval note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Tooltip
          content={
            blocked ? (
              <>
                Missing before you can approve:
                <ul className="mt-1 list-disc pl-4">
                  {missing.map((m) => (
                    <li key={m.id}>{m.label}</li>
                  ))}
                </ul>
              </>
            ) : null
          }
        >
          <Button
            variant="primary"
            disabled={blocked}
            onClick={() => {
              approveStage(company.id, note)
              setNote('')
              onApproved()
            }}
          >
            {def.approveLabel}
          </Button>
        </Tooltip>
      </div>
      {blocked && (
        <p className="mt-2 text-xs text-ink-500">
          {missing.length} required {missing.length === 1 ? 'document' : 'documents'} missing.
        </p>
      )}
    </section>
  )
}
