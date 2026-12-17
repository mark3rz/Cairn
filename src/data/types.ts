export type StageId =
  | 'inbound'
  | 'screen'
  | 'first_call'
  | 'diligence'
  | 'ic_review'
  | 'term_sheet'
  | 'close'

export type Vertical = 'Fintech' | 'Health' | 'Climate' | 'AI Infra' | 'Consumer' | 'Industrial'

export type Round = 'Seed' | 'Series A' | 'Series B' | 'Series C' | 'Growth' | 'Pre-IPO'

export const ROUNDS: Round[] = ['Seed', 'Series A', 'Series B', 'Series C', 'Growth', 'Pre-IPO']

export interface FundConfig {
  name: string
  sizeUsd: number
  vintage: number
  checkMinUsd: number
  checkMaxUsd: number
  /** Follow-on reserve as a multiple of the initial check, by the round we enter at. */
  reserveRatios: Record<Round, number>
}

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

export type DocumentSource = 'upload' | 'intake' | 'agent' | 'data_room'

export interface DocumentItem {
  id: string
  name: string
  type: string
  /** Slot id from stages.ts, or null for an extra file. */
  requiredSlot: string | null
  uploadedBy: string
  uploadedAt: string
  sizeKb: number
  /** Readable text for drafted or bundled documents. Uploads stay metadata only. */
  content?: string
  source?: DocumentSource
}

export interface Slide {
  title: string
  lines: string[]
}

export interface Deck {
  fileName: string
  sizeKb: number
  slides: Slide[]
}

export interface DataRoomFile {
  id: string
  name: string
  /** Slot this file can fill in Diligence, if any. */
  slot: string | null
  sizeKb: number
  content: string
}

/** A claim from the deck or email checked against a data room file. Used by the mock diligence agent. */
export interface ClaimCheck {
  claim: string
  claimed: string
  claimedIn: string
  found: string
  foundIn: string
  matches: boolean
}

export interface ChatMessage {
  id: string
  at: string
  /** Person id, or 'assistant' for Cairn's reply. */
  by: string
  text: string
  /** Null means the whole company; a stage id means only that stage's agent. */
  scope: StageId | null
}

export type FindingLevel = 'flag' | 'note'

export interface Finding {
  level: FindingLevel
  text: string
  sources: string[]
}

export interface DraftDoc {
  slot: string | null
  name: string
  content: string
  /** Set when the draft is a data room file filed into a slot rather than new writing. */
  fromDataRoom?: boolean
}

export interface AgentRun {
  id: string
  agentId: string
  startedBy: string
  at: string
  source: 'mock' | 'live'
  note: string | null
  summary: string
  findings: Finding[]
  drafts: DraftDoc[]
  nextSteps: string[]
  /** Check size the memo agent proposes; set on the company when accepted. */
  proposedCheckUsd?: number
  status: 'proposed' | 'accepted' | 'discarded'
  decidedBy?: string
  decidedAt?: string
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
  agentRuns: AgentRun[]
}

export type ActivityKind =
  | 'created'
  | 'approved'
  | 'upload'
  | 'passed'
  | 'moved_back'
  | 'closed'
  | 'agent_run'
  | 'agent_accepted'
  | 'agent_discarded'
  | 'chat'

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
  round: Round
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
  deck: Deck | null
  dataRoom: DataRoomFile[]
  claimChecks: ClaimCheck[]
  chat: ChatMessage[]
  /** Per-stage overrides of the agent's default instructions. */
  agentInstructions: Partial<Record<StageId, string>>
  sourceEmailId: string | null
}

export interface IntakeProposal {
  isPitch: boolean
  confidence: number
  classificationReason: string
  name: string
  oneLiner: string
  vertical: Vertical
  round: Round
  ownerId: string
  askUsd: number
  valuationUsd: number | null
  reasons: { name?: string; vertical?: string; ownerId?: string; askUsd?: string; valuationUsd?: string }
  claims: string[]
  introBy: string | null
}

export type EmailStatus = 'new' | 'created' | 'archived'

export interface InboundEmail {
  id: string
  fromName: string
  fromEmail: string
  to: string
  subject: string
  receivedAt: string
  body: string
  deck: Deck | null
  status: EmailStatus
  companyId: string | null
  /** What the mocked intake agent proposes for this email. */
  mock: IntakeProposal
  /** Bundled example material that arrives with the deal. */
  dataRoom: DataRoomFile[]
  claimChecks: ClaimCheck[]
  monogramColor: MonogramTint
}

export const VERTICALS: Vertical[] = ['Fintech', 'Health', 'Climate', 'AI Infra', 'Consumer', 'Industrial']

export const PASS_REASONS: PassReason[] = ['Market', 'Team', 'Valuation', 'Fit', 'Timing', 'Other']
