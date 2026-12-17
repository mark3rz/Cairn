import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import EmailView from '../components/inbox/EmailView'
import IntakeForm from '../components/inbox/IntakeForm'
import ProcessingSteps from '../components/inbox/ProcessingSteps'
import Button from '../components/ui/Button'
import { runIntake } from '../lib/intake'
import type { IntakeResult } from '../lib/intake'
import { usePageTitle } from '../lib/usePageTitle'
import { useCairn } from '../store/useCairn'

type Phase = { kind: 'idle' } | { kind: 'running' } | { kind: 'review'; result: IntakeResult; note: string | null }

export default function InboxPage() {
  usePageTitle('Inbox')
  const navigate = useNavigate()
  const email = useCairn((s) => s.inboundEmail)
  const intakeCompanyId = useCairn((s) => s.intakeCompanyId)
  const created = useCairn((s) => s.companies.find((c) => c.id === s.intakeCompanyId))
  const createFromIntake = useCairn((s) => s.createFromIntake)
  const liveIntake = useCairn((s) => s.liveIntake)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })

  const process = async () => {
    setPhase({ kind: 'running' })
    const { result, fellBack } = await runIntake(email, liveIntake)
    setPhase({ kind: 'review', result, note: fellBack })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="title text-3xl">Inbox</h1>
        <p className="mt-1 text-sm text-ink-500">
          Pitches sent to deals@alderpeak.example. Cairn reads them and proposes a deal. You approve it.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr]">
        <EmailView email={email} processed={Boolean(intakeCompanyId)} />

        <section className="card p-6">
          <h2 className="section-heading text-lg">Intake</h2>

          {intakeCompanyId ? (
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-ink-700">This email has been processed and approved.</p>
              {created ? (
                <Link to={`/company/${created.id}`} className="link-primary">
                  Open {created.name}
                </Link>
              ) : (
                <p className="text-ink-500">The deal it created is no longer on the board.</p>
              )}
            </div>
          ) : phase.kind === 'idle' ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-ink-700">
                Cairn will check whether this is a pitch, pull out the company details, and suggest a vertical and owner.
                You review and edit everything before a deal is created.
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
                onCreate={(fields) => navigate(`/company/${createFromIntake(fields)}`)}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
