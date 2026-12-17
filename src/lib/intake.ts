import { PEOPLE } from '../data/seed'
import { VERTICALS } from '../data/types'
import type { InboundEmail, Vertical } from '../data/types'
import type { IntakeFields } from '../store/useCairn'

export interface FieldReason {
  field: keyof IntakeFields
  reason: string
}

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

function ownerIdByName(name: string): string {
  return PEOPLE.find((p) => p.name === name)?.id ?? 'mei'
}

/**
 * Mocked classifier and extractor. Deterministic so the demo never depends on a network call.
 * Reads only the one email it is given.
 */
export function mockIntake(email: InboundEmail): IntakeResult {
  return {
    isPitch: true,
    confidence: 0.97,
    classificationReason: 'Founder describes a product, traction, and a round size, with a deck attached.',
    fields: {
      name: 'Parcelwise',
      oneLiner: 'AI routing for last-mile delivery fleets',
      vertical: 'Industrial',
      ownerId: ownerIdByName('Mei Lin'),
      founderName: email.fromName,
      founderEmail: email.fromEmail,
      askUsd: 3_000_000,
      valuationUsd: 14_000_000,
    },
    reasons: {
      name: 'Named in the subject line and signature.',
      vertical: 'Logistics software for delivery fleets maps to Industrial.',
      ownerId: 'Mei Lin covers Industrial and has open capacity.',
      askUsd: 'Subject and body both say raising $3M.',
      valuationUsd: 'Body says $14M post-money.',
    },
    claims: [
      '9 fleet customers live',
      '$410K ARR',
      '23 percent fewer failed first-attempt deliveries',
      'Raising $3M at $14M post-money',
    ],
    introBy: 'Leo Marsh',
    source: 'mock',
  }
}

export function isVertical(value: string): value is Vertical {
  return (VERTICALS as string[]).includes(value)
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
