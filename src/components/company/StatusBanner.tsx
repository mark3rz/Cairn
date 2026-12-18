import { stageDef } from '../../data/stages'
import type { Company } from '../../data/types'
import { formatUsd } from '../../lib/format'
import { endedAt, formatDate } from '../../lib/time'

export default function StatusBanner({ company }: { company: Company }) {
  if (company.status === 'active') return null
  const at = endedAt(company)
  const when = at ? ` on ${formatDate(at)}` : ''
  const passNote = company.activity.find((a) => a.kind === 'passed')?.text
  return (
    <div className="rounded-card border border-line bg-subtle px-4 py-3 text-sm">
      {company.status === 'passed' ? (
        <>
          <span className="font-bold text-ink-900">Passed{when}</span>
          <span className="text-ink-700"> · {passNote ?? `${stageDef(company.currentStage).label}: ${company.passReason}`}</span>
        </>
      ) : (
        <>
          <span className="font-bold text-green">Portfolio</span>
          <span className="text-ink-700">
            {' '}
            · Closed{when}. {formatUsd(company.deployedUsd)} deployed.
          </span>
        </>
      )}
    </div>
  )
}
