import { useRef, useState } from 'react'
import { CircleCheck, Circle, FileText, Upload } from 'lucide-react'
import { stageDef } from '../../data/stages'
import { personName } from '../../data/seed'
import type { Company, DocumentItem, DocumentSource, StageId } from '../../data/types'
import { formatSize } from '../../lib/format'
import { isEditable } from '../../lib/rules'
import { formatDate } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import DocViewer from '../ui/DocViewer'

interface Props {
  company: Company
  stage: StageId
}

const SOURCE_TEXT: Record<DocumentSource, string | null> = { agent: 'Agent draft', data_room: 'Data room', intake: 'From email', upload: null }

function FileRow({ doc }: { doc: DocumentItem }) {
  const [open, setOpen] = useState(false)
  const source = doc.source ? SOURCE_TEXT[doc.source] : null
  const name = doc.content ? (
    <button className="group-hover-link block max-w-full truncate text-left font-medium text-ink-900" title={`Open ${doc.name}`} onClick={() => setOpen(true)}>
      {doc.name}
    </button>
  ) : (
    <div className="truncate font-medium text-ink-900" title={doc.name}>
      {doc.name}
    </div>
  )
  return (
    <li className="group flex items-start gap-2 py-1.5 text-sm">
      <FileText size={15} className="mt-0.5 shrink-0 text-ink-500" />
      <div className="min-w-0">
        {name}
        <div className="text-xs text-ink-500">
          {source ? `${source} · ` : ''}
          {doc.type} · {formatSize(doc.sizeKb)} · {personName(doc.uploadedBy)}, {formatDate(doc.uploadedAt)}
        </div>
      </div>
      {open && doc.content && <DocViewer name={doc.name} content={doc.content} onClose={() => setOpen(false)} />}
    </li>
  )
}

export default function DocumentsSection({ company, stage }: Props) {
  const uploadDocument = useCairn((s) => s.uploadDocument)
  const inputRef = useRef<HTMLInputElement>(null)
  const [pendingSlot, setPendingSlot] = useState<string | null>(null)
  const editable = isEditable(company, stage)
  const def = stageDef(stage)
  const docs = company.stages[stage].documents
  const extras = docs.filter((d) => d.requiredSlot === null)

  const pick = (slot: string | null) => {
    setPendingSlot(slot)
    inputRef.current?.click()
  }

  return (
    <section>
      <h3 className="section-heading">Documents</h3>
      <p className="mt-1 text-xs text-ink-500">Files are recorded as metadata only. Nothing is stored or sent.</p>

      <ul className="mt-3 divide-y divide-line rounded-card border border-line">
        {def.slots.map((slot) => {
          const inSlot = docs.filter((d) => d.requiredSlot === slot.id)
          const filled = inSlot.length > 0
          return (
            <li key={slot.id} className="px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {filled ? (
                    <CircleCheck size={16} className="text-green" aria-label="Filled" />
                  ) : (
                    <Circle size={16} className="text-ink-400" aria-label="Missing" />
                  )}
                  <span className={`text-sm font-semibold ${filled ? 'text-ink-900' : 'text-ink-700'}`}>
                    {slot.label}
                  </span>
                  {!filled && <span className="text-xs text-ink-500">Required</span>}
                </div>
                {editable && (
                  <Button size="sm" variant="quiet" onClick={() => pick(slot.id)} aria-label={`Upload ${slot.label}`}>
                    <Upload size={14} /> Upload
                  </Button>
                )}
              </div>
              {filled && (
                <ul className="ml-6 mt-1">
                  {inSlot.map((d) => (
                    <FileRow key={d.id} doc={d} />
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-4 flex items-center justify-between">
        <span className="eyebrow">Other files</span>
        {editable && (
          <Button size="sm" variant="quiet" onClick={() => pick(null)}>
            <Upload size={14} /> Add file
          </Button>
        )}
      </div>
      {extras.length > 0 ? (
        <ul className="mt-1">
          {extras.map((d) => (
            <FileRow key={d.id} doc={d} />
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-ink-400">None</p>
      )}

      <input
        ref={inputRef}
        type="file"
        className="hidden"
        data-testid="file-input"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) uploadDocument(company.id, stage, pendingSlot, { name: file.name, sizeKb: file.size / 1024 })
          e.target.value = ''
        }}
      />
    </section>
  )
}
