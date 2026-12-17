import { Link, useNavigate } from 'react-router-dom'
import { STAGES } from '../../data/stages'
import type { Company } from '../../data/types'
import { daysInProcess } from '../../lib/time'
import Monogram from '../ui/Monogram'
import PersonChip from '../ui/PersonChip'
import StageCell from './StageCell'

interface Props {
  companies: Company[]
  now: Date
}

export default function BoardTable({ companies, now }: Props) {
  const navigate = useNavigate()

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[960px] table-fixed border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-subtle">
            <th className="eyebrow w-auto px-4 py-3">Company</th>
            <th className="eyebrow w-[64px] px-3 py-3 xl:w-[120px]">Owner</th>
            <th className="eyebrow w-[64px] px-3 py-3 text-right xl:w-[76px]" title="Days since the pitch arrived">Days</th>
            {STAGES.map((s) => (
              <th key={s.id} className="eyebrow w-[80px] px-1 xl:w-[100px] py-3 text-center">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {companies.map((c) => (
            <tr
              key={c.id}
              className={`group cursor-pointer border-b border-line last:border-b-0 hover:bg-subtle ${
                c.status === 'passed' ? 'opacity-70' : ''
              }`}
              onClick={() => navigate(`/company/${c.id}`)}
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Monogram name={c.name} tint={c.monogramColor} />
                  <div className="min-w-0">
                    <Link
                      to={`/company/${c.id}`}
                      className="link-primary group-hover-link title text-[15px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {c.name}
                    </Link>
                    <div className="truncate text-xs text-ink-500">
                      {c.vertical} · {c.oneLiner}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-3 py-3">
                <PersonChip personId={c.ownerId} firstNameOnly nameClassName="hidden xl:inline" />
              </td>
              <td className="px-3 py-3 text-right">
                <span className="font-semibold text-ink-900">{daysInProcess(c, now)}</span>
                <span className="text-ink-500"> d</span>
              </td>
              {STAGES.map((s) => (
                <td key={s.id} className="px-1 py-3 text-center">
                  <StageCell company={c} stage={s.id} now={now} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
