import { useState } from 'react'
import { FileText, Flag, Info } from 'lucide-react'
import { stageDef } from '../../data/stages'
import type { AgentRun, DraftDoc, StageId } from '../../data/types'
import { formatUsd } from '../../lib/format'
import { formatDateTime } from '../../lib/time'
import { personName } from '../../data/seed'
import Markdown from '../ui/Markdown'
import DocViewer from '../ui/DocViewer'
import TraceList from '../dev/TraceList'

interface Props {
  run: AgentRun
  stage: StageId
}

/** The body of one agent run: summary, findings, drafts, next steps. */
export default function AgentRunCard({ run, stage }: Props) {
  const [open, setOpen] = useState<DraftDoc | null>(null)
  const slots = stageDef(stage).slots
  const slotLabel = (id: string | null) => slots.find((s) => s.id === id)?.label ?? 'Extra file'

  return (
    <div className="space-y-4 text-sm">
      <div className="text-xs text-ink-500">
        {run.source === 'live' ? 'Claude' : 'Mock agent'} · started by {personName(run.startedBy)}, {formatDateTime(run.at)}
      </div>
      {run.note && <p className="rounded-card bg-subtle px-3 py-2 text-xs text-ink-700">{run.note}</p>}
      {run.trace && run.trace.length > 0 && <TraceList trace={run.trace} />}

      <div>
        <div className="eyebrow">Summary</div>
        <div className="mt-1 text-ink-900">
          <Markdown text={run.summary} />
        </div>
      </div>

      {run.findings.length > 0 && (
        <div>
          <div className="eyebrow">Findings</div>
          <ul className="mt-1 space-y-1.5">
            {run.findings.map((f, i) => (
              <li key={i} className="flex gap-2">
                {f.level === 'flag' ? (
                  <Flag size={14} className="mt-0.5 shrink-0 text-amber" aria-label="Flag" />
                ) : (
                  <Info size={14} className="mt-0.5 shrink-0 text-ink-500" aria-label="Note" />
                )}
                <span className="text-ink-900">
                  {f.text}
                  {f.sources.length > 0 && <span className="text-xs text-ink-500"> ({f.sources.join(', ')})</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {run.drafts.length > 0 && (
        <div>
          <div className="eyebrow">Drafts</div>
          <ul className="mt-1 divide-y divide-line rounded-card border border-line">
            {run.drafts.map((d, i) => (
              <li key={i}>
                <button className="group flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-subtle" onClick={() => setOpen(d)}>
                  <FileText size={15} className="mt-0.5 shrink-0 text-ink-500" />
                  <span className="min-w-0">
                    <span className="group-hover-link block truncate font-medium text-ink-900">{d.name}</span>
                    <span className="text-xs text-ink-500">
                      {d.slot ? `Files to: ${slotLabel(d.slot)}` : 'Extra file'}
                      {d.fromDataRoom ? ' · from the data room' : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {run.nextSteps.length > 0 && (
        <div>
          <div className="eyebrow">Next steps</div>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-900">
            {run.nextSteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {run.proposedCheckUsd && (
        <p className="text-ink-900">
          <span className="eyebrow mr-2">Proposed check</span>
          {formatUsd(run.proposedCheckUsd)}
        </p>
      )}

      {open && (
        <DocViewer
          name={open.name}
          content={open.content}
          note={open.fromDataRoom ? 'Filed as it is from the data room.' : 'Draft written by the agent. Not saved until you accept the run.'}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
