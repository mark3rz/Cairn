import { personName } from '../../data/seed'
import { initials } from '../../lib/format'

interface Props {
  personId: string
  showName?: boolean
  firstNameOnly?: boolean
  nameClassName?: string
}

export default function PersonChip({ personId, showName = true, firstNameOnly = false, nameClassName = '' }: Props) {
  const name = personName(personId)
  return (
    <span className="inline-flex items-center gap-2" title={name}>
      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white text-[10px] font-bold text-ink-900">
        {initials(name)}
      </span>
      {showName && <span className={`truncate text-sm text-ink-700 ${nameClassName}`}>{firstNameOnly ? name.split(' ')[0] : name}</span>}
    </span>
  )
}
