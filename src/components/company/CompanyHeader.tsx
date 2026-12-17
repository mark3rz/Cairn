import type { ReactNode } from 'react'
import { stageDef } from '../../data/stages'
import { personName } from '../../data/seed'
import type { Company } from '../../data/types'
import { SLA_TEXT } from '../../lib/board'
import { formatUsd } from '../../lib/format'
import { companySla, daysInProcess, daysInStage, dayLabel } from '../../lib/time'
import Monogram from '../ui/Monogram'

interface Props {
  company: Company
  now: Date
  actions: ReactNode
}

function Stat({ label, value, tone = 'text-ink-900' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-[96px]">
      <div className="eyebrow">{label}</div>
      <div className={`mt-1 text-lg font-bold ${tone}`}>{value}</div>
    </div>
  )
}

export default function CompanyHeader({ company, now, actions }: Props) {
  const sla = companySla(company, now)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Monogram name={company.name} tint={company.monogramColor} size={56} />
          <div>
            <h1 className="title text-3xl leading-tight">{company.name}</h1>
            <p className="mt-1 text-ink-700">{company.oneLiner}</p>
            <p className="mt-2 text-sm text-ink-500">
              {company.vertical} · Owner {personName(company.ownerId)} · Founder {company.founderName},{' '}
              {company.founderEmail}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">{actions}</div>
      </div>

      <div className="flex flex-wrap gap-x-10 gap-y-4 border-y border-line py-4">
        <Stat label="Ask" value={formatUsd(company.askUsd)} />
        <Stat label="Post-money" value={formatUsd(company.valuationUsd)} />
        <Stat label="Our check" value={formatUsd(company.checkUsd)} />
        <Stat label="Deployed" value={formatUsd(company.deployedUsd)} />
        <Stat label="In process" value={dayLabel(daysInProcess(company, now))} />
        <Stat
          label={company.status === 'active' ? `In ${stageDef(company.currentStage).label}` : 'Final stage'}
          value={dayLabel(daysInStage(company, now))}
          tone={SLA_TEXT[sla]}
        />
      </div>
    </div>
  )
}
