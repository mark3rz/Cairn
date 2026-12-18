import { useState } from 'react'
import { Paperclip } from 'lucide-react'
import type { InboundEmail } from '../../data/types'
import { formatSize } from '../../lib/format'
import { formatDateTime } from '../../lib/time'
import DeckViewer from '../ui/DeckViewer'

const STATUS_LABEL = { new: 'New', created: 'Deal created', archived: 'Archived' } as const

export default function EmailView({ email }: { email: InboundEmail }) {
  const [deckOpen, setDeckOpen] = useState(false)
  return (
    <article className="card overflow-hidden">
      <header className="border-b border-line bg-subtle px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{STATUS_LABEL[email.status]}</span>
          <span className="text-xs text-ink-500">{formatDateTime(email.receivedAt)}</span>
        </div>
        <h2 className="title mt-2 text-xl leading-snug">{email.subject}</h2>
        <dl className="mt-3 grid grid-cols-[48px_1fr] gap-y-1 text-sm">
          <dt className="text-ink-500">From</dt>
          <dd className="text-ink-900">
            <span className="font-semibold">{email.fromName}</span> {email.fromEmail}
          </dd>
          <dt className="text-ink-500">To</dt>
          <dd className="text-ink-700">{email.to}</dd>
        </dl>
      </header>
      <div className="whitespace-pre-line px-5 py-5 text-sm leading-relaxed text-ink-700">{email.body}</div>
      <footer className="border-t border-line px-5 py-3">
        {email.deck ? (
          <button
            onClick={() => setDeckOpen(true)}
            className="group inline-flex items-center gap-2 rounded-card border border-line px-3 py-2 text-sm hover:border-ink-900"
          >
            <Paperclip size={14} className="text-ink-500" />
            <span className="link-primary group-hover-link">{email.deck.fileName}</span>
            <span className="text-ink-500">
              {email.deck.slides.length} slides · {formatSize(email.deck.sizeKb)}
            </span>
          </button>
        ) : (
          <span className="text-sm text-ink-400">No attachments</span>
        )}
      </footer>
      {deckOpen && email.deck && <DeckViewer deck={email.deck} onClose={() => setDeckOpen(false)} />}
    </article>
  )
}
