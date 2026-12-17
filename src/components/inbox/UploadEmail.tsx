import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Upload } from 'lucide-react'
import type { InboundEmail } from '../../data/types'
import { emailFromText } from '../../lib/emailUpload'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

const MAX_BYTES = 500_000

/** Adds an email to the inbox from an .eml or text file, or pasted text. Demo stand-in for an Outlook or Gmail connection. */
export default function UploadEmail({ onAdded }: { onAdded: (email: InboundEmail) => void }) {
  const addInboundEmail = useCairn((s) => s.addInboundEmail)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setOpen(false)
    setText('')
    setFileName(null)
    setError(null)
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BYTES) return setError('That file is over 500 KB. Upload the email as .eml or plain text.')
    setError(null)
    setFileName(file.name)
    setText(await file.text())
  }

  const add = () => {
    const email = emailFromText(text, fileName?.replace(/\.(eml|txt|md)$/i, '') ?? 'Pasted email')
    addInboundEmail(email)
    onAdded(email)
    close()
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Upload size={14} /> Add email
      </Button>
      {open && (
        <Modal
          title="Add an email to the inbox"
          onClose={close}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="quiet" onClick={close}>
                Cancel
              </Button>
              <Button onClick={add} disabled={!text.trim()}>
                Add to inbox
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink-700">
            Upload an <code>.eml</code> or <code>.txt</code> file, or paste the email with its From and Subject lines. Use made-up emails
            only. In production Cairn would read the fund's deal inbox from Outlook or Gmail instead.
          </p>
          <input type="file" accept=".eml,.txt,.md,message/rfc822,text/plain" onChange={onFile} className="text-sm" aria-label="Email file" />
          {error && <p className="text-sm text-red">{error}</p>}
          <label className="eyebrow block" htmlFor="email-text">
            Email text
          </label>
          <textarea
            id="email-text"
            className="field min-h-48 font-mono text-xs"
            placeholder={'From: Jane Doe <jane@acme.example>\nSubject: Acme: raising a $2M seed\n\nHi team, ...'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Modal>
      )}
    </>
  )
}
