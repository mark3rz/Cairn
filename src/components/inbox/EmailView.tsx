import { Paperclip } from 'lucide-react'
import type { InboundEmail } from '../../data/types'
import { formatSize } from '../../lib/format'
import { formatDateTime } from '../../lib/time'

export default function EmailView({ email, processed }: { email: InboundEmail; processed: boolean }) {
  return (
    <article className="card overflow-hidden">
      <header className="border-b border-line bg-subtle px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{processed ? 'Processed' : 'New pitch'}</span>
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
        <span className="inline-flex items-center gap-2 rounded-card border border-line px-3 py-2 text-sm">
          <Paperclip size={14} className="text-ink-500" />
          <span className="font-semibold text-ink-900">{email.attachment.name}</span>
          <span className="text-ink-500">
            {email.attachment.pages} pages · {formatSize(email.attachment.sizeKb)}
          </span>
        </span>
      </footer>
    </article>
  )
}
