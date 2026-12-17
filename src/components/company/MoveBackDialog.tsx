import { useState } from 'react'
import { STAGES, stageDef, stageIndex } from '../../data/stages'
import type { Company } from '../../data/types'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

export default function MoveBackDialog({ company, onClose }: { company: Company; onClose: () => void }) {
  const moveBack = useCairn((s) => s.moveBack)
  const [note, setNote] = useState('')
  const prev = STAGES[stageIndex(company.currentStage) - 1]

  return (
    <Modal
      title={`Move back to ${prev.label}?`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            disabled={!note.trim()}
            onClick={() => {
              moveBack(company.id, note)
              onClose()
            }}
          >
            Move back
          </Button>
        </>
      }
    >
      <p className="text-ink-700">
        {company.name} returns from {stageDef(company.currentStage).label} to {prev.label}. The {prev.label} approval is
        cleared and needs a new one. Documents stay.
      </p>
      <label className="block">
        <span className="eyebrow">Why (required)</span>
        <textarea
          className="field mt-1 min-h-20"
          value={note}
          placeholder="What needs another look?"
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
    </Modal>
  )
}
