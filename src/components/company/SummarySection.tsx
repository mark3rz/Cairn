import type { Company, StageId } from '../../data/types'
import { isEditable } from '../../lib/rules'
import { useCairn } from '../../store/useCairn'

interface Props {
  company: Company
  stage: StageId
}

export default function SummarySection({ company, stage }: Props) {
  const updateSummary = useCairn((s) => s.updateSummary)
  const summary = company.stages[stage].summary
  const editable = isEditable(company, stage)

  return (
    <section>
      <h3 className="section-heading">Summary</h3>
      {editable ? (
        <textarea
          aria-label="Summary of findings"
          className="field mt-2 min-h-[112px] resize-y leading-relaxed"
          placeholder="What did we learn at this stage?"
          value={summary}
          onChange={(e) => updateSummary(company.id, stage, e.target.value)}
        />
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-ink-700">{summary || <span className="text-ink-400">No summary written.</span>}</p>
      )}
    </section>
  )
}
