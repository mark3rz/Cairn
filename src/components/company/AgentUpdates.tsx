import { Link } from 'react-router-dom'
import type { StageId } from '../../data/types'
import { FEEDBACK_STATUS_TEXT } from '../../lib/feedback'
import { formatDate } from '../../lib/time'
import { useCairn } from '../../store/useCairn'

/** The other half of the feedback loop: what the dev side shipped, and where your feedback stands. */
export default function AgentUpdates({ stage, agentId }: { stage: StageId; agentId: string }) {
  const changes = useCairn((s) => s.agentChanges)
  const registry = useCairn((s) => s.registry)
  const feedback = useCairn((s) => s.feedback)
  const currentUserId = useCairn((s) => s.currentUserId)

  const prodIds = new Set(registry.filter((a) => a.stage === stage && a.env === 'prod').map((a) => a.id))
  const shipped = changes.filter((c) => c.stage === stage && prodIds.has(c.agentId) && /live|in prod/.test(c.text)).slice(0, 2)
  const mine = feedback.filter((f) => f.agentId === agentId && f.by === currentUserId).slice(0, 3)
  if (!shipped.length && !mine.length) return null

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-3 text-sm">
      {shipped.length > 0 && (
        <div>
          <div className="eyebrow">What changed</div>
          <ul className="mt-1 space-y-1">
            {shipped.map((c) => (
              <li key={c.id} className="text-ink-700">
                {formatDate(c.at)}: {c.text}
                {c.feedbackIds.length > 0 && <span className="text-ink-500"> From investor feedback.</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {mine.length > 0 && (
        <div>
          <div className="eyebrow">Your feedback</div>
          <ul className="mt-1 space-y-1.5">
            {mine.map((f) => (
              <li key={f.id}>
                <span className="font-semibold text-ink-900">{FEEDBACK_STATUS_TEXT[f.status]}</span>
                <span className="text-ink-700"> · {f.comment || f.suggestion || (f.rating === 'up' ? 'Thumbs up' : 'Thumbs down')}</span>
                {f.response && <div className="text-xs text-ink-500">Dev reply: {f.response}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link to={`/dev?agent=${agentId}`} className="link-tertiary text-xs">
        See this agent in the dev view
      </Link>
    </div>
  )
}
