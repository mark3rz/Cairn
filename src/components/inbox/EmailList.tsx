import { Paperclip } from 'lucide-react'
import type { InboundEmail } from '../../data/types'
import { benchCaseId } from '../../lib/benchInbox'
import { formatDateTime } from '../../lib/time'

interface Props {
  emails: InboundEmail[]
  selectedId: string
  onSelect: (id: string) => void
}

export default function EmailList({ emails, selectedId, onSelect }: Props) {
  return (
    <ul className="card divide-y divide-line overflow-hidden" aria-label="Inbox">
      {emails.map((e) => {
        const selected = e.id === selectedId
        return (
          <li key={e.id}>
            <button
              onClick={() => onSelect(e.id)}
              aria-current={selected ? 'true' : undefined}
              className={`block w-full px-4 py-3 text-left ${selected ? 'bg-subtle' : 'hover:bg-subtle'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-sm ${e.status === 'new' ? 'font-bold text-ink-900' : 'font-medium text-ink-500'}`}>
                  {e.fromName}
                </span>
                <span className="shrink-0 text-xs text-ink-500">{formatDateTime(e.receivedAt).split(',')[0]}</span>
              </div>
              <div className={`mt-0.5 line-clamp-2 text-xs ${e.status === 'new' ? 'text-ink-700' : 'text-ink-400'}`}>{e.subject}</div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-500">
                {e.deck && <Paperclip size={11} aria-label="Has deck" />}
                {benchCaseId(e.id) && <span className="rounded border border-line px-1">Test case {benchCaseId(e.id)}</span>}
                {e.status === 'created' && <span className="font-semibold text-green">Deal created</span>}
                {e.status === 'archived' && <span>Archived</span>}
                {e.status === 'new' && <span className="font-semibold text-ink-900">New</span>}
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
