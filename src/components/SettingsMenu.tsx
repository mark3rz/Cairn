import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { PEOPLE, personName } from '../data/seed'
import { hasLiveKey } from '../lib/intake'
import { useCairn } from '../store/useCairn'
import Button from './ui/Button'
import Modal from './ui/Modal'
import PersonChip from './ui/PersonChip'

export default function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const currentUserId = useCairn((s) => s.currentUserId)
  const liveIntake = useCairn((s) => s.liveIntake)
  const setCurrentUser = useCairn((s) => s.setCurrentUser)
  const setLiveIntake = useCairn((s) => s.setLiveIntake)
  const resetDemo = useCairn((s) => s.resetDemo)
  const keyPresent = hasLiveKey()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-3 rounded-card px-2 py-1 hover:bg-subtle"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <PersonChip personId={currentUserId} />
        <Settings size={16} className="text-ink-500" aria-label="Settings" />
      </button>

      {open && (
        <div role="menu" className="card absolute right-0 top-full z-40 mt-2 w-72 p-4 text-sm shadow-pop">
          <label className="eyebrow block" htmlFor="current-user">
            Signed in as
          </label>
          <select
            id="current-user"
            className="field mt-1"
            value={currentUserId}
            onChange={(e) => setCurrentUser(e.target.value)}
          >
            {PEOPLE.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}, {p.role}
              </option>
            ))}
          </select>

          <div className="mt-4 flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-ink-900">Live intake</div>
              <div className="text-xs text-ink-500">
                {keyPresent ? 'Uses Claude to read the email. Falls back to the mock.' : 'No API key in .env.local. Using the mock.'}
              </div>
            </div>
            <input
              type="checkbox"
              role="switch"
              aria-label="Live intake"
              className="mt-1 h-4 w-4 accent-ink-900"
              checked={liveIntake && keyPresent}
              disabled={!keyPresent}
              onChange={(e) => setLiveIntake(e.target.checked)}
            />
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <Button variant="quiet" size="sm" className="-ml-3" onClick={() => setConfirmReset(true)}>
              Reset demo data
            </Button>
          </div>
        </div>
      )}

      {confirmReset && (
        <Modal
          title="Reset demo data?"
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() => {
                  resetDemo()
                  setConfirmReset(false)
                  setOpen(false)
                  navigate('/')
                }}
              >
                Reset
              </Button>
            </>
          }
        >
          <p>
            This restores the nine seed deals and the unprocessed Parcelwise email. Changes made by{' '}
            {personName(currentUserId)} and others in this browser will be lost.
          </p>
        </Modal>
      )}
    </div>
  )
}
