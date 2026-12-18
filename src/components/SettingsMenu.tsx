import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { PEOPLE, personName } from '../data/seed'
import { liveEngine } from '../lib/claude'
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
  const liveAgents = useCairn((s) => s.liveAgents)
  const setCurrentUser = useCairn((s) => s.setCurrentUser)
  const setLiveAgents = useCairn((s) => s.setLiveAgents)
  const resetDemo = useCairn((s) => s.resetDemo)
  const engine = liveEngine()
  const keyPresent = engine !== null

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
              <div className="font-semibold text-ink-900">Live agents</div>
              <div className="text-xs text-ink-500">
                {keyPresent
                  ? `Agents call Claude through your ${engine === 'api' ? 'API key' : 'Claude Code login'} on this computer. Falls back to the mock.`
                  : 'No engine set up in .env.local, so agents use the mock. See the README.'}
              </div>
            </div>
            <input
              type="checkbox"
              role="switch"
              aria-label="Live agents"
              className="mt-1 h-4 w-4 accent-ink-900"
              checked={liveAgents && keyPresent}
              disabled={!keyPresent}
              onChange={(e) => setLiveAgents(e.target.checked)}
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
            This restores the nine seed deals, the example inbox, and the default fund settings. Changes made by{' '}
            {personName(currentUserId)} and others in this browser will be lost.
          </p>
        </Modal>
      )}
    </div>
  )
}
