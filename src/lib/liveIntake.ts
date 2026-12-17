import Anthropic from '@anthropic-ai/sdk'
import { deckText } from '../data/examples'
import { DEFAULT_USER_ID, PEOPLE } from '../data/seed'
import { ROUNDS, VERTICALS } from '../data/types'
import type { InboundEmail } from '../data/types'
import type { IntakeResult } from './intake'

/*
 * Optional live intake. Loaded only when the toggle is on and VITE_ANTHROPIC_API_KEY is set in .env.local.
 * It reads one email and returns proposed fields. It never sends anything anywhere except this one API call,
 * and a person still reviews and approves every field.
 */

const SYSTEM = `You are the intake step of a venture fund's deal-flow tool. You read exactly one inbound email and
decide whether it is a startup pitch, then extract fields for a human to review. Use only facts stated in this email.
Do not invent numbers. If a value is not stated, use null. Owners: ${PEOPLE.map((p) => `${p.name} (${p.role})`).join(', ')}.
Verticals: ${VERTICALS.join(', ')}. Rounds: ${ROUNDS.join(', ')}. Keep each reason to one short sentence.`

const nullable = (type: 'string' | 'number') => ({ anyOf: [{ type }, { type: 'null' }] })

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'is_pitch',
    'confidence',
    'classification_reason',
    'company_name',
    'one_liner',
    'vertical',
    'vertical_reason',
    'round',
    'owner_name',
    'owner_reason',
    'founder_name',
    'founder_email',
    'ask_usd',
    'ask_reason',
    'post_money_usd',
    'post_money_reason',
    'claims',
    'intro_by',
  ],
  properties: {
    is_pitch: { type: 'boolean' },
    confidence: { type: 'number' },
    classification_reason: { type: 'string' },
    company_name: { type: 'string' },
    one_liner: { type: 'string' },
    vertical: { type: 'string', enum: VERTICALS },
    vertical_reason: { type: 'string' },
    round: { type: 'string', enum: ROUNDS },
    owner_name: { type: 'string', enum: PEOPLE.map((p) => p.name) },
    owner_reason: { type: 'string' },
    founder_name: { type: 'string' },
    founder_email: { type: 'string' },
    ask_usd: nullable('number'),
    ask_reason: { type: 'string' },
    post_money_usd: nullable('number'),
    post_money_reason: { type: 'string' },
    claims: { type: 'array', items: { type: 'string' } },
    intro_by: nullable('string'),
  },
}

interface LiveOutput {
  is_pitch: boolean
  confidence: number
  classification_reason: string
  company_name: string
  one_liner: string
  vertical: (typeof VERTICALS)[number]
  vertical_reason: string
  round: (typeof ROUNDS)[number]
  owner_name: string
  owner_reason: string
  founder_name: string
  founder_email: string
  ask_usd: number | null
  ask_reason: string
  post_money_usd: number | null
  post_money_reason: string
  claims: string[]
  intro_by: string | null
}

export async function liveIntake(email: InboundEmail): Promise<IntakeResult> {
  const client = new Anthropic({
    apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY,
    // Local demo only: the key comes from .env.local on the presenter's machine and is never committed.
    dangerouslyAllowBrowser: true,
    timeout: 60_000,
    maxRetries: 1,
  })

  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [
      {
        role: 'user',
        content: [
          `From: ${email.fromName} <${email.fromEmail}>`,
          `To: ${email.to}`,
          `Subject: ${email.subject}`,
          '',
          email.body,
          '',
          email.deck ? `Attached deck ${email.deck.fileName}:\n${deckText(email.deck)}` : 'No attachment.',
        ].join('\n'),
      },
    ],
  })

  if (response.stop_reason !== 'end_turn') throw new Error(`Intake stopped: ${response.stop_reason}`)
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const out = JSON.parse(text) as LiveOutput
  const owner = PEOPLE.find((p) => p.name === out.owner_name)

  return {
    isPitch: out.is_pitch,
    confidence: Math.min(1, Math.max(0, out.confidence)),
    classificationReason: out.classification_reason,
    fields: {
      name: out.company_name,
      oneLiner: out.one_liner,
      vertical: out.vertical,
      round: out.round,
      ownerId: owner?.id ?? DEFAULT_USER_ID,
      founderName: out.founder_name || email.fromName,
      founderEmail: out.founder_email || email.fromEmail,
      askUsd: out.ask_usd ?? 0,
      valuationUsd: out.post_money_usd,
    },
    reasons: {
      vertical: out.vertical_reason,
      ownerId: out.owner_reason,
      askUsd: out.ask_reason,
      valuationUsd: out.post_money_reason,
    },
    claims: out.claims,
    introBy: out.intro_by,
    source: 'live',
  }
}
