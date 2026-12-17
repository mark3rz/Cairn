import type { InboundEmail } from '../data/types'
import type { IntakeFields } from '../store/useCairn'

export interface IntakeResult {
  isPitch: boolean
  confidence: number
  classificationReason: string
  fields: IntakeFields
  reasons: Partial<Record<keyof IntakeFields, string>>
  claims: string[]
  introBy: string | null
  source: 'mock' | 'live'
}

export function hasLiveKey(): boolean {
  return Boolean(import.meta.env.VITE_ANTHROPIC_API_KEY)
}

/** Mocked intake agent. Deterministic, reads only the one email it is given. */
export function mockIntake(email: InboundEmail): IntakeResult {
  const m = email.mock
  return {
    isPitch: m.isPitch,
    confidence: m.confidence,
    classificationReason: m.classificationReason,
    fields: {
      name: m.name,
      oneLiner: m.oneLiner,
      vertical: m.vertical,
      round: m.round,
      ownerId: m.ownerId,
      founderName: email.fromName,
      founderEmail: email.fromEmail,
      askUsd: m.askUsd,
      valuationUsd: m.valuationUsd,
    },
    reasons: m.reasons,
    claims: m.claims,
    introBy: m.introBy,
    source: 'mock',
  }
}

const MOCK_DELAY_MS = 1600

export interface IntakeRun {
  result: IntakeResult
  /** Set when live intake was requested but the mock was used instead. */
  fellBack: string | null
}

/** Runs intake for one email. Always resolves: any live failure falls back to the mock. */
export async function runIntake(email: InboundEmail, live: boolean): Promise<IntakeRun> {
  const delay = new Promise((resolve) => window.setTimeout(resolve, MOCK_DELAY_MS))
  if (live && hasLiveKey()) {
    try {
      const { liveIntake } = await import('./liveIntake')
      const [result] = await Promise.all([liveIntake(email), delay])
      return { result, fellBack: null }
    } catch (err) {
      console.warn('Live intake failed, using the mock', err)
      await delay
      return { result: mockIntake(email), fellBack: 'Live intake failed, so the mock was used.' }
    }
  }
  await delay
  return { result: mockIntake(email), fellBack: null }
}
