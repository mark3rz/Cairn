import { agentFor } from '../../data/agents'
import { deckText } from '../../data/examples'
import { personName } from '../../data/seed'
import { STAGES, stageDef, stageIndex } from '../../data/stages'
import type { AgentRun, Company, DataRoomFile, FundConfig, InboundEmail, Slide, StageId } from '../../data/types'
import { formatUsd } from '../format'
import { hasBankDetails, quarantine } from '../injection'

/** Everything an agent may read. Built from one company only, so no other deal can leak in. */
export interface AgentInput {
  company: Company
  stage: StageId
  fund: FundConfig
  email: InboundEmail | null
  instructions: string
  instructionsEdited: boolean
  /** Chat notes for the whole company plus notes aimed at this stage. */
  chatNotes: string[]
}

export function buildInput(company: Company, stage: StageId, fund: FundConfig, inbox: InboundEmail[]): AgentInput {
  const agent = agentFor(stage)
  const edited = company.agentInstructions[stage]
  return {
    company,
    stage,
    fund,
    email: inbox.find((e) => e.id === company.sourceEmailId && e.companyId === company.id) ?? null,
    instructions: edited ?? agent.instructions,
    instructionsEdited: Boolean(edited),
    chatNotes: company.chat
      .filter((m) => m.by !== 'assistant' && (m.scope === null || m.scope === stage))
      .map((m) => `${personName(m.by)}${m.scope ? ` (for the ${stageDef(m.scope).label} agent)` : ''}: ${m.text}`),
  }
}

export function slide(company: Company, title: string): Slide | null {
  return company.deck?.slides.find((s) => s.title.toLowerCase() === title.toLowerCase()) ?? null
}

export function roomFile(company: Company, match: (f: DataRoomFile) => boolean): DataRoomFile | null {
  return company.dataRoom.find(match) ?? null
}

/** Accepted runs from stages before this one. */
export function acceptedEarlierRuns(company: Company, stage: StageId): { stage: StageId; run: AgentRun }[] {
  return STAGES.filter((s) => stageIndex(s.id) < stageIndex(stage)).flatMap((s) =>
    company.stages[s.id].agentRuns.filter((r) => r.status === 'accepted').map((run) => ({ stage: s.id, run })),
  )
}

/** Suggested first check: half the round, kept inside the fund's check range. */
export function suggestedCheck(company: Company, fund: FundConfig): number {
  const half = Math.round(company.askUsd / 2 / 100_000) * 100_000
  return Math.min(fund.checkMaxUsd, Math.max(fund.checkMinUsd, half))
}

/** The company packet sent to a live agent. Scoped to one company. */
export function packetText(input: AgentInput): string {
  const { company: c, fund, stage } = input
  const parts: string[] = []
  parts.push(
    [
      `Fund: ${fund.name}, ${formatUsd(fund.sizeUsd)}, checks ${formatUsd(fund.checkMinUsd)} to ${formatUsd(fund.checkMaxUsd)}.`,
      `Company: ${c.name}. ${c.oneLiner}. Vertical ${c.vertical}. Round ${c.round}.`,
      `Ask ${formatUsd(c.askUsd)}, post-money ${formatUsd(c.valuationUsd)}, our check ${formatUsd(c.checkUsd)}.`,
      `Founder ${c.founderName}. Owner ${personName(c.ownerId)}. Current stage ${stageDef(stage).label}.`,
    ].join('\n'),
  )
  for (const m of founderMaterial(input)) parts.push(`${m.heading}\n${quarantine(m.text).kept}`)
  if (input.chatNotes.length) parts.push(`CONTEXT FROM THE TEAM\n${input.chatNotes.join('\n')}`)
  return parts.join('\n\n')
}

interface Material {
  /** Shown to a person as the source of a flag. */
  source: string
  heading: string
  text: string
}

/**
 * Text that came from the founder, or from drafts built on it. All of it is filtered for hidden
 * instructions before an agent reads it. Team chat and the fund line are not founder material.
 */
function founderMaterial(input: AgentInput): Material[] {
  const { company: c, email, stage } = input
  const out: Material[] = []
  if (email) out.push({ source: 'Pitch email', heading: `PITCH EMAIL\nFrom: ${email.fromName}`, text: `Subject: ${email.subject}\n\n${email.body}` })
  if (c.deck) out.push({ source: c.deck.fileName, heading: `PITCH DECK (${c.deck.fileName})`, text: deckText(c.deck) })
  if (stageIndex(stage) >= stageIndex('first_call')) {
    for (const f of c.dataRoom) out.push({ source: f.name, heading: f === c.dataRoom[0] ? `DATA ROOM\n--- ${f.name} ---` : `--- ${f.name} ---`, text: f.content })
  }
  const earlier = STAGES.filter((s) => stageIndex(s.id) <= stageIndex(stage))
    .map((s) => {
      const r = c.stages[s.id]
      const docs = r.documents.filter((d) => d.content && d.source === 'agent')
      if (!r.summary && !docs.length) return ''
      return `${s.label.toUpperCase()}\nSummary: ${r.summary || '(none)'}\n${docs.map((d) => `--- ${d.name} ---\n${d.content}`).join('\n\n')}`
    })
    .filter(Boolean)
  if (earlier.length) out.push({ source: 'Accepted drafts', heading: 'WORK SO FAR', text: earlier.join('\n\n') })
  return out
}

export interface MaterialFlag {
  source: string
  line: string
}

/** Lines removed from this company's material because they tried to instruct an AI. */
export function removedLines(input: AgentInput): MaterialFlag[] {
  return founderMaterial(input).flatMap((m) => quarantine(m.text).removed.map((line) => ({ source: m.source, line })))
}

/** Sources in this company's material that mention bank or wire details, or a changed account. */
export function bankDetailSources(input: AgentInput): string[] {
  return founderMaterial(input)
    .filter((m) => hasBankDetails(m.text))
    .map((m) => m.source)
}
