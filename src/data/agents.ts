import type { StageId } from './types'

export interface AgentDef {
  id: string
  stage: StageId
  name: string
  /** One line shown on the stage panel. */
  does: string
  /** What the agent reads, shown to the user. */
  reads: string[]
  /** Default instructions. The user can edit them per company. */
  instructions: string
}

/** One agent per stage. Agents only draft; a person accepts their output and approves every stage. */
export const AGENTS: AgentDef[] = [
  {
    id: 'intake',
    stage: 'inbound',
    name: 'Intake agent',
    does: 'Checks the pitch email and deck, and confirms the routing.',
    reads: ['Pitch email', 'Pitch deck'],
    instructions:
      'Confirm this is a real pitch. Restate the company, round, ask, and valuation in one paragraph. Flag anything missing from the email or deck that the screen will need.',
  },
  {
    id: 'thesis',
    stage: 'screen',
    name: 'Thesis fit agent',
    does: 'Drafts the one-page summary and the thesis fit checklist.',
    reads: ['Pitch deck', 'Pitch email', 'Fund thesis and check range'],
    instructions:
      'Write a one-page summary: problem, product, traction, market, team, ask. Then score fit against the fund: vertical, round, check size, valuation versus traction, and how the deal reached us. Be plain about weak points.',
  },
  {
    id: 'call',
    stage: 'first_call',
    name: 'Call agent',
    does: 'Writes the founder background and turns a call transcript into notes, or prepares questions if there is none yet.',
    reads: ['Pitch deck', 'Founder bio', 'Call transcript, if shared'],
    instructions:
      'Write a founder background from the bio and the team slide. If a call transcript is in the data room, summarize it into call notes and list what changed versus the deck. If not, write the ten questions that matter most for the first call.',
  },
  {
    id: 'diligence',
    stage: 'diligence',
    name: 'Diligence agent',
    does: 'Files the data room into the slots, checks every claim against its source, and drafts a data request.',
    reads: ['Data room', 'Pitch deck', 'Pitch email', 'Call notes'],
    instructions:
      'File the financials, cap table, and customer references from the data room. Check every number in the email and deck against the data room and flag each mismatch with both sources. Draft market and tech notes and a data request for the founder. The data request is a draft only.',
  },
  {
    id: 'memo',
    stage: 'ic_review',
    name: 'Memo agent',
    does: 'Drafts the IC memo and proposed terms from everything accepted so far.',
    reads: ['Accepted documents from earlier stages', 'Diligence findings', 'Fund check range'],
    instructions:
      'Draft an IC memo: recommendation, why now, risks, open diligence flags, and proposed check. Propose terms within the fund check range. Do not hide unresolved flags.',
  },
  {
    id: 'terms',
    stage: 'term_sheet',
    name: 'Terms agent',
    does: 'Drafts the term sheet from the proposed terms and checks it against them.',
    reads: ['Proposed terms', 'IC memo'],
    instructions:
      'Draft a term sheet from the proposed terms: amount, valuation, security, board, pro rata, information rights. List any term that differs from what IC approved. The signed copy must come from a person.',
  },
  {
    id: 'closing',
    stage: 'close',
    name: 'Closing agent',
    does: 'Builds the closing checklist and checks the wire amount against the check.',
    reads: ['Term sheet', 'Check size'],
    instructions:
      'Build a closing checklist: legal documents, signatures, wire details, and portfolio setup. Confirm the wire amount equals the approved check. Final legal docs and the wire confirmation must come from a person.',
  },
]

export function agentFor(stage: StageId): AgentDef {
  const agent = AGENTS.find((a) => a.stage === stage)
  if (!agent) throw new Error(`No agent for stage ${stage}`)
  return agent
}
