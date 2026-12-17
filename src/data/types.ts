export type StageId =
  | 'inbound'
  | 'screen'
  | 'first_call'
  | 'diligence'
  | 'ic_review'
  | 'term_sheet'
  | 'close'

export type Vertical = 'Fintech' | 'Health' | 'Climate' | 'AI Infra' | 'Consumer' | 'Industrial'

export type CompanyStatus = 'active' | 'passed' | 'portfolio'

export type PassReason = 'Market' | 'Team' | 'Valuation' | 'Fit' | 'Timing' | 'Other'

export type MonogramTint = 'peach' | 'sand' | 'sage' | 'sky' | 'lilac' | 'stone'

export type Role = 'Partner' | 'Associate' | 'Analyst'

export interface Person {
  id: string
  name: string
  role: Role
  email: string
}

export interface DocumentItem {
  id: string
  name: string
  type: string
  /** Slot id from stages.ts, or null for an extra file. */
  requiredSlot: string | null
  uploadedBy: string
  uploadedAt: string
  sizeKb: number
}

export interface NextStep {
  id: string
  text: string
  ownerId: string
  due: string | null
  done: boolean
}

export interface Approval {
  by: string
  at: string
  note?: string
}

export interface StageRecord {
  summary: string
  nextSteps: NextStep[]
  documents: DocumentItem[]
  approval: Approval | null
  enteredAt: string | null
}

export type ActivityKind = 'created' | 'approved' | 'upload' | 'passed' | 'moved_back' | 'closed'

export interface ActivityEntry {
  id: string
  at: string
  by: string
  kind: ActivityKind
  stage: StageId
  text: string
}

export interface Company {
  id: string
  name: string
  oneLiner: string
  vertical: Vertical
  ownerId: string
  founderName: string
  founderEmail: string
  monogramColor: MonogramTint
  receivedAt: string
  currentStage: StageId
  stageEnteredAt: string
  status: CompanyStatus
  passReason: PassReason | null
  askUsd: number
  valuationUsd: number | null
  checkUsd: number | null
  deployedUsd: number
  stages: Record<StageId, StageRecord>
  /** Newest first. */
  activity: ActivityEntry[]
}

export interface InboundEmail {
  id: string
  fromName: string
  fromEmail: string
  to: string
  subject: string
  receivedAt: string
  body: string
  attachment: { name: string; pages: number; sizeKb: number }
}

export const VERTICALS: Vertical[] = ['Fintech', 'Health', 'Climate', 'AI Infra', 'Consumer', 'Industrial']

export const PASS_REASONS: PassReason[] = ['Market', 'Team', 'Valuation', 'Fit', 'Timing', 'Other']
