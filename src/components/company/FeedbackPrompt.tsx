import { useState } from 'react'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import type { AgentRun, StageId } from '../../data/types'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'

interface Props {
  companyId: string
  stage: StageId
  run: AgentRun
  agentName: string
}

/** Asked after an investor accepts or discards a run. Goes to the dev view's feedback inbox. */
export default function FeedbackPrompt({ companyId, stage, run, agentName }: Props) {
  const addFeedback = useCairn((s) => s.addFeedback)
  const [rating, setRating] = useState<'up' | 'down' | null>(null)
  const [comment, setComment] = useState('')
  const [suggestion, setSuggestion] = useState('')
  const [open, setOpen] = useState(false)

  const submit = () =>
    addFeedback({ stage, agentId: run.agentId, runId: run.id, companyId, rating, comment, suggestion })

  const pick = (r: 'up' | 'down') => {
    setRating(r)
    setOpen(true)
  }

  return (
    <div className="mt-4 rounded-card border border-line bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink-900">How did the {agentName.toLowerCase()} do?</span>
        <div className="flex gap-1">
          <Button size="sm" variant={rating === 'up' ? 'secondary' : 'quiet'} onClick={() => pick('up')} aria-label="Good run">
            <ThumbsUp size={14} />
          </Button>
          <Button size="sm" variant={rating === 'down' ? 'secondary' : 'quiet'} onClick={() => pick('down')} aria-label="Poor run">
            <ThumbsDown size={14} />
          </Button>
          {!open && (
            <Button size="sm" variant="quiet" onClick={() => setOpen(true)}>
              Suggest an agent
            </Button>
          )}
        </div>
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          <label className="block">
            <span className="text-xs font-semibold text-ink-700">What worked or missed</span>
            <textarea className="field mt-1 min-h-16" value={comment} onChange={(e) => setComment(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink-700">Idea for a new agent (optional)</span>
            <input
              className="field mt-1"
              placeholder="For example: recompute the cap table after the round"
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
            />
          </label>
          <p className="text-xs text-ink-500">Goes to the agent dev view. Keep deal details out of it; the team may copy it to GitHub.</p>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="quiet" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={submit} disabled={!rating && !comment.trim() && !suggestion.trim()}>
              Share feedback
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
