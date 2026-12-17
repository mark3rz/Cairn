import type { StageId } from './types'

export interface DocSlot {
  id: string
  label: string
}

export interface StageDef {
  id: StageId
  label: string
  purpose: string
  slots: DocSlot[]
  approveLabel: string
  sla: { amber: number; red: number }
}

/** Canonical stage list. The only place stages, document slots, and SLAs are defined. */
export const STAGES: StageDef[] = [
  {
    id: 'inbound',
    label: 'Inbound',
    purpose: 'Confirm it is a real pitch and route it',
    slots: [
      { id: 'pitch_email', label: 'Pitch email' },
      { id: 'pitch_deck', label: 'Pitch deck' },
    ],
    approveLabel: 'Confirm and assign',
    sla: { amber: 2, red: 4 },
  },
  {
    id: 'screen',
    label: 'Screen',
    purpose: 'Quick fit check against thesis',
    slots: [
      { id: 'one_pager', label: 'One-page summary' },
      { id: 'thesis_fit', label: 'Thesis fit checklist' },
    ],
    approveLabel: 'Approve first call',
    sla: { amber: 5, red: 10 },
  },
  {
    id: 'first_call',
    label: 'First call',
    purpose: 'Meet the founder',
    slots: [
      { id: 'call_notes', label: 'Call notes or transcript' },
      { id: 'founder_background', label: 'Founder background' },
    ],
    approveLabel: 'Approve deep dive',
    sla: { amber: 7, red: 14 },
  },
  {
    id: 'diligence',
    label: 'Diligence',
    purpose: 'Verify the story',
    slots: [
      { id: 'financials', label: 'Financials' },
      { id: 'cap_table', label: 'Cap table' },
      { id: 'customer_refs', label: 'Customer references' },
      { id: 'market_tech', label: 'Market and tech notes' },
    ],
    approveLabel: 'Send to IC',
    sla: { amber: 21, red: 35 },
  },
  {
    id: 'ic_review',
    label: 'IC review',
    purpose: 'Partners decide',
    slots: [
      { id: 'ic_memo', label: 'IC memo' },
      { id: 'proposed_terms', label: 'Proposed terms' },
    ],
    approveLabel: 'Record IC approval',
    sla: { amber: 7, red: 14 },
  },
  {
    id: 'term_sheet',
    label: 'Term sheet',
    purpose: 'Negotiate and sign',
    slots: [
      { id: 'term_sheet_draft', label: 'Term sheet draft' },
      { id: 'term_sheet_signed', label: 'Signed term sheet' },
    ],
    approveLabel: 'Mark term sheet signed',
    sla: { amber: 10, red: 21 },
  },
  {
    id: 'close',
    label: 'Close',
    purpose: 'Legal docs and funds out',
    slots: [
      { id: 'legal_docs', label: 'Final legal docs' },
      { id: 'wire_confirmation', label: 'Wire confirmation' },
    ],
    approveLabel: 'Mark closed and deployed',
    sla: { amber: 14, red: 28 },
  },
]

export const STAGE_IDS: StageId[] = STAGES.map((s) => s.id)

export function stageDef(id: StageId): StageDef {
  const def = STAGES.find((s) => s.id === id)
  if (!def) throw new Error(`Unknown stage ${id}`)
  return def
}

export function stageIndex(id: StageId): number {
  return STAGE_IDS.indexOf(id)
}
