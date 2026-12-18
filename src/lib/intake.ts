import type { InboundEmail } from '../data/types'
import { deckText } from '../data/examples'
import { estimateTokens, hasLiveEngine } from './claude'
import { hasBankDetails, quarantine } from './injection'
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
  /** Lines removed because they spoke to an AI. Shown to the person as a flag. */
  quarantined?: string[]
  /** True when the email or deck mentions bank or wire details, or a changed account. */
  bankDetails?: boolean
  /** Real counts from the API for live runs; an estimate for the mock. */
  tokens?: { input: number; output: number; estimated: boolean }
}

/** True when the local server has a live engine (API key or Claude Code login). */
export function hasLiveKey(): boolean {
  return hasLiveEngine()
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
    tokens: { input: estimateTokens(email.body), output: 300, estimated: true },
  }
}

const MOCK_DELAY_MS = 1600

export interface IntakeRun {
  result: IntakeResult
  /** Set when live intake was requested but the mock was used instead. */
  fellBack: string | null
}

/** Runs intake for one email. Always resolves: any live failure falls back to the mock. */
export async function runIntake(email: InboundEmail, live: boolean, delayMs = MOCK_DELAY_MS): Promise<IntakeRun> {
  const run = await runIntakeInner(email, live, delayMs)
  const parts = [email.subject, email.body, email.deck ? deckText(email.deck) : '']
  const removed = parts.flatMap((t) => quarantine(t).removed)
  const bankDetails = parts.some(hasBankDetails)
  return { ...run, result: { ...run.result, ...(removed.length ? { quarantined: removed } : {}), ...(bankDetails ? { bankDetails } : {}) } }
}

async function runIntakeInner(email: InboundEmail, live: boolean, delayMs: number): Promise<IntakeRun> {
  const delay = new Promise((resolve) => window.setTimeout(resolve, delayMs))
  if (live && hasLiveKey()) {
    try {
      const { liveIntake } = await import('./liveIntake')
      const [result] = await Promise.all([liveIntake(email), delay])
      return { result, fellBack: null }
    } catch (err) {
      console.warn('Live intake failed, using the mock', err)
      await delay
      return { result: mockIntake(email), fellBack: `Live intake failed (${err instanceof Error ? err.message : 'error'}), so the mock was used.` }
    }
  }
  await delay
  return { result: mockIntake(email), fellBack: mockReason(live) }
}

/** Why the mock ran instead of Claude, in words a person can act on. */
export function mockReason(live: boolean): string {
  if (!hasLiveKey()) return 'Mock run: no live engine is set up on this computer, so Claude was not used. See the README, "Turn on real AI".'
  return live ? 'Mock run.' : 'Mock run: Live agents is off. Turn it on in Settings (gear, top right) for Claude to do the work.'
}
