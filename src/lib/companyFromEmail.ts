import { SYSTEM_ID } from '../data/seed'
import { STAGES } from '../data/stages'
import type { ActivityEntry, Company, InboundEmail, StageId, StageRecord } from '../data/types'
import type { IntakeFields } from '../store/useCairn'
import { formatUsd } from './format'
import { newId } from './id'

export function emptyStage(): StageRecord {
  return { summary: '', nextSteps: [], documents: [], approval: null, enteredAt: null, agentRuns: [] }
}

function activity(by: string, kind: ActivityEntry['kind'], stage: StageId, text: string): ActivityEntry {
  return { id: newId('act'), at: new Date().toISOString(), by, kind, stage, text }
}

/** A new deal at Inbound, built from one email and the fields a person approved. Used by the store and the agent tests. */
export function companyFromEmail(email: InboundEmail, fields: IntakeFields, id: string, by: string, now: string): Company {
  const prefix = fields.name.replace(/[^A-Za-z0-9]/g, '') || 'Company'
  const stages = Object.fromEntries(STAGES.map((s) => [s.id, emptyStage()])) as Record<StageId, StageRecord>
  const emailText = `From: ${email.fromName} <${email.fromEmail}>\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.body}`
  stages.inbound = {
    ...emptyStage(),
    summary: `${fields.oneLiner}. ${fields.round} round, raising ${formatUsd(fields.askUsd)}${
      fields.valuationUsd ? ` at ${formatUsd(fields.valuationUsd)} post` : ''
    }.`,
    enteredAt: now,
    documents: [
      {
        id: newId('doc'),
        name: `${prefix}_pitch_email.eml`,
        type: 'EML',
        requiredSlot: 'pitch_email',
        uploadedBy: SYSTEM_ID,
        uploadedAt: now,
        sizeKb: Math.max(2, Math.round(emailText.length / 1024)),
        content: emailText,
        source: 'intake',
      },
      ...(email.deck
        ? [
            {
              id: newId('doc'),
              name: email.deck.fileName,
              type: 'PDF',
              requiredSlot: 'pitch_deck',
              uploadedBy: SYSTEM_ID,
              uploadedAt: now,
              sizeKb: email.deck.sizeKb,
              source: 'intake' as const,
            },
          ]
        : []),
    ],
  }
  const company: Company = {
    id,
    name: fields.name.trim(),
    oneLiner: fields.oneLiner.trim(),
    vertical: fields.vertical,
    round: fields.round,
    ownerId: fields.ownerId,
    founderName: fields.founderName.trim(),
    founderEmail: fields.founderEmail.trim(),
    monogramColor: email.monogramColor,
    receivedAt: now,
    currentStage: 'inbound',
    stageEnteredAt: now,
    status: 'active',
    passReason: null,
    askUsd: fields.askUsd,
    valuationUsd: fields.valuationUsd,
    checkUsd: null,
    deployedUsd: 0,
    stages,
    activity: [
      ...(email.deck
        ? [activity(SYSTEM_ID, 'upload', 'inbound', `Attached ${email.deck.fileName} from the pitch email`)]
        : []),
      activity(by, 'created', 'inbound', 'Deal created from the inbound email after review of intake fields'),
    ],
    deck: email.deck,
    dataRoom: email.dataRoom,
    claimChecks: email.claimChecks,
    chat: [],
    agentInstructions: {},
    sourceEmailId: email.id,
  }
  return company
}
