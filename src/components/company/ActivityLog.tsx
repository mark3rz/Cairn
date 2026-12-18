import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { stageDef } from '../../data/stages'
import { personName } from '../../data/seed'
import type { ActivityEntry } from '../../data/types'
import { formatDateTime } from '../../lib/time'

const KIND_LABEL: Record<ActivityEntry['kind'], string> = {
  created: 'Created',
  approved: 'Approved',
  upload: 'Upload',
  passed: 'Passed',
  moved_back: 'Moved back',
  closed: 'Closed',
  agent_run: 'Agent',
  agent_accepted: 'Accepted',
  agent_discarded: 'Discarded',
  chat: 'Chat',
}

export default function ActivityLog({ entries }: { entries: ActivityEntry[] }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="card">
      <button
        type="button"
        className="flex w-full items-center gap-2 px-5 py-4 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className="section-heading">Activity</span>
        <span className="text-sm text-ink-500">{entries.length} entries</span>
      </button>
      {open && (
        <ol className="border-t border-line px-5 py-2">
          {entries.map((a) => (
            <li key={a.id} className="grid grid-cols-[132px_96px_1fr] gap-3 border-b border-line py-2.5 text-sm last:border-b-0">
              <span className="text-ink-500">{formatDateTime(a.at)}</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-500">{KIND_LABEL[a.kind]}</span>
              <span className="text-ink-700">
                <span className="font-semibold text-ink-900">{personName(a.by)}</span> · {stageDef(a.stage).label} · {a.text}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
