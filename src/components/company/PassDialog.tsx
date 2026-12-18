import { useState } from 'react'
import { PASS_REASONS } from '../../data/types'
import type { Company, PassReason } from '../../data/types'
import { stageDef } from '../../data/stages'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

export default function PassDialog({ company, onClose }: { company: Company; onClose: () => void }) {
  const passCompany = useCairn((s) => s.passCompany)
  const [reason, setReason] = useState<PassReason | ''>('')
  const [note, setNote] = useState('')

  return (
    <Modal
      title={`Pass on ${company.name}?`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="secondary"
            className="hover:border-red hover:text-red"
            disabled={!reason}
            onClick={() => {
              if (!reason) return
              passCompany(company.id, reason, note)
              onClose()
            }}
          >
            Pass
          </Button>
        </>
      }
    >
      <p className="text-ink-700">
        The deal leaves the board at {stageDef(company.currentStage).label}. Its paper trail stays.
      </p>
      <label className="block">
        <span className="eyebrow">Reason</span>
        <select
          className="field mt-1"
          value={reason}
          onChange={(e) => setReason(e.target.value as PassReason)}
        >
          <option value="" disabled>
            Choose a reason
          </option>
          {PASS_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="eyebrow">Note (optional)</span>
        <textarea className="field mt-1 min-h-20" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </Modal>
  )
}
