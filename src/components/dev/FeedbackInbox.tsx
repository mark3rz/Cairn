import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, ThumbsDown, ThumbsUp } from 'lucide-react'
import { personName } from '../../data/seed'
import { stageDef } from '../../data/stages'
import type { AgentFeedback, FeedbackStatus, RegistryAgent } from '../../data/types'
import { FEEDBACK_STATUS_TEXT, feedbackIssueUrl } from '../../lib/feedback'
import { formatDate } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'

const STATUSES: FeedbackStatus[] = ['new', 'in_dev', 'shipped', 'declined']

function FeedbackRow({ f, registry }: { f: AgentFeedback; registry: RegistryAgent[] }) {
  const respond = useCairn((s) => s.respondToFeedback)
  const companies = useCairn((s) => s.companies)
  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState<FeedbackStatus>(f.status)
  const [reply, setReply] = useState(f.response)
  const [linked, setLinked] = useState(f.linkedAgentId ?? '')
  const lead = registry.find((a) => a.id === f.agentId)
  const stageAgents = registry.filter((a) => a.stage === f.stage && a.role === 'step' && !a.retired)
  const company = f.companyId ? companies.find((c) => c.id === f.companyId) : undefined
  const linkedAgent = registry.find((a) => a.id === f.linkedAgentId)

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm">
            {f.rating === 'up' && <ThumbsUp size={13} className="text-ink-700" aria-label="Thumbs up" />}
            {f.rating === 'down' && <ThumbsDown size={13} className="text-ink-700" aria-label="Thumbs down" />}
            <span className="font-bold text-ink-900">{lead?.name ?? f.agentId}</span>
            <span className="text-xs text-ink-500">
              {personName(f.by)} · {formatDate(f.at)} · {stageDef(f.stage).label}
              {company && (
                <>
                  {' '}
                  ·{' '}
                  <Link to={`/company/${company.id}`} className="link-tertiary">
                    {company.name}
                  </Link>
                </>
              )}
            </span>
          </div>
          {f.comment && <p className="mt-0.5 text-sm text-ink-700">{f.comment}</p>}
          {f.suggestion && (
            <p className="mt-0.5 text-sm text-ink-700">
              <span className="font-semibold text-ink-900">Idea: </span>
              {f.suggestion}
            </p>
          )}
          {!editing && (f.response || linkedAgent) && (
            <p className="mt-1 text-xs text-ink-500">
              Reply: {f.response || '-'}
              {linkedAgent ? ` · Linked to ${linkedAgent.name} (${linkedAgent.env})` : ''}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs font-semibold text-ink-700">{FEEDBACK_STATUS_TEXT[f.status]}</span>
          <a
            href={feedbackIssueUrl(f, lead?.name ?? f.agentId)}
            target="_blank"
            rel="noreferrer noopener"
            className="link-tertiary inline-flex items-center gap-1 text-xs"
          >
            GitHub issue (demo) <ExternalLink size={11} />
          </a>
          {!editing && (
            <Button size="sm" variant="quiet" onClick={() => setEditing(true)}>
              Respond
            </Button>
          )}
        </div>
      </div>
      {editing && (
        <div className="mt-2 grid gap-2 rounded-card border border-line p-3 sm:grid-cols-[1fr_160px_200px]">
          <input className="field" placeholder="Reply the investor will see in Investors" value={reply} onChange={(e) => setReply(e.target.value)} />
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value as FeedbackStatus)} aria-label="Status">
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {FEEDBACK_STATUS_TEXT[s]}
              </option>
            ))}
          </select>
          <select className="field" value={linked} onChange={(e) => setLinked(e.target.value)} aria-label="Linked agent">
            <option value="">No linked agent</option>
            {stageAgents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.env})
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <Button size="sm" variant="quiet" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                respond(f.id, status, reply, linked || null)
                setEditing(false)
              }}
            >
              Save reply
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}

/** Every rating, comment and agent idea from the Investors view. Replies and statuses show back there. */
export default function FeedbackInbox() {
  const feedback = useCairn((s) => s.feedback)
  const registry = useCairn((s) => s.registry)
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('all')
  const rows = feedback.filter((f) => filter === 'all' || f.status === filter)

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="section-heading">Investor feedback</h2>
          <p className="text-xs text-ink-500">
            From the stage panels in Investors. Your reply and status show back to the investor there. Link a step agent and it ships when that agent reaches prod.
          </p>
        </div>
        <select className="field h-8 w-auto py-0 text-xs" value={filter} onChange={(e) => setFilter(e.target.value as FeedbackStatus | 'all')} aria-label="Filter">
          <option value="all">All ({feedback.length})</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {FEEDBACK_STATUS_TEXT[s]} ({feedback.filter((f) => f.status === s).length})
            </option>
          ))}
        </select>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {rows.map((f) => (
          <FeedbackRow key={f.id} f={f} registry={registry} />
        ))}
        {rows.length === 0 && <li className="py-3 text-sm text-ink-500">Nothing here.</li>}
      </ul>
    </section>
  )
}
