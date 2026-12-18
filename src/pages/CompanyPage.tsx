import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import ActivityLog from '../components/company/ActivityLog'
import ChatPanel from '../components/company/ChatPanel'
import CompanyHeader from '../components/company/CompanyHeader'
import DataRoomPanel from '../components/company/DataRoomPanel'
import MoveBackDialog from '../components/company/MoveBackDialog'
import PassDialog from '../components/company/PassDialog'
import StageBar from '../components/company/StageBar'
import StagePanel from '../components/company/StagePanel'
import StatusBanner from '../components/company/StatusBanner'
import Button from '../components/ui/Button'
import Tooltip from '../components/ui/Tooltip'
import { personName } from '../data/seed'
import { stageIndex } from '../data/stages'
import type { StageId } from '../data/types'
import { usePageTitle } from '../lib/usePageTitle'
import { useNow } from '../lib/useNow'
import { useCairn } from '../store/useCairn'

/** Keyed by id so the selected stage resets when moving between companies. */
export default function CompanyRoute() {
  const { id = '' } = useParams()
  return <CompanyPage key={id} id={id} />
}

function CompanyPage({ id }: { id: string }) {
  const company = useCairn((s) => s.companies.find((c) => c.id === id))
  const currentUserId = useCairn((s) => s.currentUserId)
  const now = useNow()
  const [selected, setSelected] = useState<StageId | null>(null)
  const [dialog, setDialog] = useState<'pass' | 'back' | null>(null)
  usePageTitle(company?.name ?? 'Not found')

  if (!company) {
    return (
      <div className="card mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="title text-2xl">Company not found</h1>
        <p className="mt-2 text-sm text-ink-500">It may have been removed by a demo reset.</p>
        <Link to="/" className="link-primary mt-4 inline-block text-sm">
          Back to Investors
        </Link>
      </div>
    )
  }

  const active = company.status === 'active'
  const stage = selected ?? company.currentStage
  const isOwner = company.ownerId === currentUserId
  const canMoveBack = active && stageIndex(company.currentStage) > 0

  return (
    <div className="space-y-8">
      <Link to="/" className="link-tertiary inline-flex items-center gap-1 text-sm">
        <ArrowLeft size={14} /> Investors
      </Link>

      <CompanyHeader
        company={company}
        now={now}
        actions={
          active && (
            <>
              {canMoveBack && (
                <Tooltip content={isOwner ? null : `Only the owner, ${personName(company.ownerId)}, can move a deal back.`}>
                  <Button size="sm" disabled={!isOwner} onClick={() => setDialog('back')}>
                    Move back
                  </Button>
                </Tooltip>
              )}
              <Button size="sm" variant="pass" onClick={() => setDialog('pass')}>
                Pass
              </Button>
            </>
          )
        }
      />

      <StatusBanner company={company} />

      <div className="px-2">
        <StageBar company={company} selected={stage} onSelect={setSelected} />
      </div>

      <StagePanel company={company} stage={stage} now={now} onApproved={() => setSelected(null)} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChatPanel company={company} />
        </div>
        <DataRoomPanel company={company} />
      </div>

      <ActivityLog entries={company.activity} />

      {dialog === 'pass' && <PassDialog company={company} onClose={() => setDialog(null)} />}
      {dialog === 'back' && (
        <MoveBackDialog
          company={company}
          onClose={() => {
            setDialog(null)
            setSelected(null)
          }}
        />
      )}
    </div>
  )
}
