import { stageDef, stageIndex } from '../data/stages'
import type { DocSlot } from '../data/stages'
import type { Company, StageId } from '../data/types'

/** Required slots in a stage that have no document yet. */
export function missingSlots(company: Company, stage: StageId): DocSlot[] {
  const docs = company.stages[stage].documents
  return stageDef(stage).slots.filter((slot) => !docs.some((d) => d.requiredSlot === slot.id))
}

export function canApprove(company: Company): boolean {
  return company.status === 'active' && missingSlots(company, company.currentStage).length === 0
}

export type StageState = 'past' | 'current' | 'future'

export function stageState(company: Company, stage: StageId): StageState {
  const diff = stageIndex(stage) - stageIndex(company.currentStage)
  if (diff < 0) return 'past'
  if (diff > 0) return 'future'
  if (company.status === 'portfolio') return 'past'
  return 'current'
}

/** Editing is allowed only on the current stage of an active deal. */
export function isEditable(company: Company, stage: StageId): boolean {
  return company.status === 'active' && stage === company.currentStage
}
