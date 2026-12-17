import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import EmailList from '../components/inbox/EmailList'
import EmailView from '../components/inbox/EmailView'
import IntakeForm from '../components/inbox/IntakeForm'
import ProcessingSteps from '../components/inbox/ProcessingSteps'
import UploadEmail from '../components/inbox/UploadEmail'
import Button from '../components/ui/Button'
import type { InboundEmail } from '../data/types'
import { runIntake } from '../lib/intake'
import type { IntakeResult } from '../lib/intake'
import { usePageTitle } from '../lib/usePageTitle'
import { useCairn } from '../store/useCairn'

type Phase = { kind: 'idle' } | { kind: 'running' } | { kind: 'review'; result: IntakeResult; note: string | null }

function IntakePanel({ email }: { email: InboundEmail }) {
  const navigate = useNavigate()
  const created = useCairn((s) => s.companies.find((c) => c.id === email.companyId))
  const createFromEmail = useCairn((s) => s.createFromEmail)
  const archiveEmail = useCairn((s) => s.archiveEmail)
  const liveAgents = useCairn((s) => s.liveAgents)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })

  const process = async () => {
    setPhase({ kind: 'running' })
    const { result, fellBack } = await runIntake(email, liveAgents)
    setPhase({ kind: 'review', result, note: fellBack })
  }

  return (
    <section className="card p-6">
      <h2 className="section-heading text-lg">Intake agent</h2>
      {email.status === 'created' ? (
        <div className="mt-4 space-y-3 text-sm">
          <p className="text-ink-700">Processed and approved.</p>
          {created ? (
            <Link to={`/company/${created.id}`} className="link-primary">
              Open {created.name}
            </Link>
          ) : (
            <p className="text-ink-500">The deal it created is no longer on the board.</p>
          )}
        </div>
      ) : email.status === 'archived' ? (
        <p className="mt-4 text-sm text-ink-700">Archived as not a pitch. No deal was created.</p>
      ) : phase.kind === 'idle' ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-ink-700">
            The intake agent checks whether this is a pitch, reads the deck, pulls out the company details, and suggests a round, vertical
            and owner. You review everything before a deal is created.
          </p>
          <Button variant="primary" onClick={process}>
            Process with Cairn
          </Button>
        </div>
      ) : phase.kind === 'running' ? (
        <div className="mt-4">
          <ProcessingSteps />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {phase.note && <p className="text-xs font-semibold text-amber">{phase.note}</p>}
          <IntakeForm
            result={phase.result}
            onDiscard={() => setPhase({ kind: 'idle' })}
            onArchive={() => archiveEmail(email.id)}
            onCreate={(fields) => navigate(`/company/${createFromEmail(email.id, fields)}`)}
          />
        </div>
      )}
    </section>
  )
}

export default function InboxPage() {
  usePageTitle('Inbox')
  const inbox = useCairn((s) => s.inbox)
  const [selectedId, setSelectedId] = useState(() => inbox.find((e) => e.status === 'new')?.id ?? inbox[0]?.id ?? '')
  const email = inbox.find((e) => e.id === selectedId) ?? inbox[0]
  const newCount = inbox.filter((e) => e.status === 'new').length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="title text-3xl">Inbox</h1>
          <p className="mt-1 text-sm text-ink-500">
            {newCount} new in deals@alderpeak.example. Cairn reads each email and proposes a deal. You approve it. Cairn never replies.
          </p>
        </div>
        <UploadEmail onAdded={(e) => setSelectedId(e.id)} />
      </div>
      <p className="rounded-card border border-line bg-subtle px-3 py-2 text-xs text-ink-700">
        <span className="font-semibold text-ink-900">Demo inbox.</span> Emails here are bundled examples plus any you add. In production
        Cairn would connect read-only to the fund's Outlook or Gmail deal inbox, and would still never send.
      </p>

      {email ? (
        <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
          <EmailList emails={inbox} selectedId={email.id} onSelect={setSelectedId} />
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <EmailView email={email} />
            <IntakePanel key={email.id} email={email} />
          </div>
        </div>
      ) : (
        <div className="card px-6 py-16 text-center text-sm text-ink-500">The inbox is empty.</div>
      )}
    </div>
  )
}
