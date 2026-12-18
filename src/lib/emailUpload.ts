import { DEFAULT_USER_ID } from '../data/seed'
import { ROUNDS } from '../data/types'
import type { InboundEmail, IntakeProposal, MonogramTint, Round, Vertical } from '../data/types'
import { newId } from './id'
import { quarantine } from './injection'

/*
 * Turns an uploaded or pasted email (.eml or plain text) into an inbox item.
 * Demo stand-in for a mail connection: in production Cairn would read the fund's deal inbox
 * from Outlook or Gmail, read-only. The mock proposal below is simple rule-based extraction;
 * live intake has Claude read the email instead.
 */

const TINTS: MonogramTint[] = ['peach', 'sand', 'sage', 'sky', 'lilac', 'stone']

const VERTICAL_WORDS: [Vertical, RegExp][] = [
  ['Fintech', /\b(payments?|bank|lending|fintech|invoice|credit|insurance|accounting|stablecoin)\b/i],
  ['Health', /\b(health|clinic|patient|medical|care|pharma|hospital|therapy)\b/i],
  ['Climate', /\b(climate|carbon|energy|solar|battery|grid|emissions|ev|heat pump|compostable|plastic|recycl\w*|seaweed)\b/i],
  ['AI Infra', /\b(gpu|inference|llm|model|ml ops|eval|vector|ai infrastructure|agents?)\b/i],
  ['Consumer', /\b(consumer|shoppers?|app store|creators?|subscription box|dating|fitness)\b/i],
  ['Industrial', /\b(logistics|fleet|warehouse|manufactur|routing|couriers?|supply chain|robotics)\b/i],
]

function header(text: string, name: string): string | null {
  return text.match(new RegExp(`^${name}:\\s*(.+)$`, 'im'))?.[1].trim() ?? null
}

function money(s: string): number | null {
  const m = s.match(/\$\s?([\d.,]+)\s*(k|m|mm|million|thousand|b|billion)?/i)
  if (!m) return null
  const n = Number(m[1].replace(/,/g, ''))
  const unit = (m[2] ?? '').toLowerCase()
  if (unit.startsWith('b')) return n * 1e9
  if (unit.startsWith('m')) return n * 1e6
  if (unit === 'k' || unit === 'thousand') return n * 1e3
  return n
}

function guessCompany(subject: string, fromEmail: string): string {
  const s = subject.replace(/^(re|fwd?):\s*/i, '')
  const m = s.match(/^([A-Z][\w&.-]*(?:\s[A-Z][\w&.-]*){0,2})\s*[:|,-]/) ?? s.match(/\b(?:introducing|meet|intro to)\s+([A-Z][\w&.-]*(?:\s[A-Z][\w&.-]*){0,2})/i)
  if (m) return m[1].trim()
  const domain = fromEmail.split('@')[1]?.split('.')[0] ?? 'New company'
  return domain.charAt(0).toUpperCase() + domain.slice(1)
}

/** Rule-based reading of one email. Used by the mock intake; a person reviews every field. */
export function ruleBasedProposal(subject: string, body: string, fromEmail: string): IntakeProposal {
  const text = `${quarantine(subject).kept}\n${quarantine(body).kept}`
  const name = guessCompany(subject, fromEmail)
  const askLine = text.split('\n').find((l) => /\b(raising|raise|round|seeking)\b/i.test(l) && /\$/.test(l)) ?? ''
  const askUsd = money(askLine) ?? 0
  const postLine = text.split('\n').find((l) => /post[- ]?money|valuation|\bpost\b/i.test(l)) ?? ''
  const postMatch = postLine.match(/at\s+(\$\s?[\d.,]+\s*[kmb]?\w*)\s*(post|valuation|cap)/i) ?? postLine.match(/(\$\s?[\d.,]+\s*[kmb]?\w*)\s*(post|valuation|cap)/i)
  const valuationUsd = postMatch ? money(postMatch[1]) : null
  const round: Round = (ROUNDS.find((r) => new RegExp(`\\b${r.replace('-', '[- ]?')}\\b`, 'i').test(text)) ?? 'Seed') as Round
  const vertical = (VERTICAL_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'AI Infra') as Vertical
  const pitchSignals = [/\braising\b/i, /\bdeck\b/i, /\b(seed|series [a-c]|pre-seed)\b/i, /\binvest/i, /\bround\b/i].filter((re) => re.test(text)).length
  const isPitch = pitchSignals >= 2
  const claims = text
    .split(/(?<=[.!?])\s+|\n/)
    .map((l) => l.trim().replace(/^[-*]\s*/, ''))
    .filter((l) => /(\$[\d.]+|\d+\s?%|\b\d{2,}\b\s+(customers|users|clinics|fleets|companies|vans|sites))/i.test(l) && l !== askLine.trim())
    .slice(0, 5)
  const intro = text.match(/\b(?:introduced by|intro(?:duced)? (?:from|via)|referred by)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/)?.[1] ?? null
  return {
    isPitch,
    confidence: isPitch ? 0.6 + Math.min(pitchSignals, 4) * 0.08 : 0.3,
    classificationReason: isPitch
      ? `Rule-based mock: found ${pitchSignals} pitch signals (raising, round, deck, invest). Turn on live agents for Claude to read it.`
      : 'Rule-based mock: few pitch signals. Turn on live agents for Claude to read it.',
    name,
    oneLiner: quarantine(body).kept.split('\n').map((l) => l.trim()).find((l) => l.length > 30 && !/^(hi|hello|dear)\b/i.test(l))?.slice(0, 140) ?? subject,
    vertical,
    round,
    ownerId: DEFAULT_USER_ID,
    askUsd,
    valuationUsd,
    reasons: {
      name: 'From the subject line or sender domain.',
      vertical: `Keyword match for ${vertical}.`,
      ownerId: 'Default owner for uploaded email.',
      askUsd: askLine ? `From: "${askLine.trim().slice(0, 90)}"` : 'No raise amount found.',
      valuationUsd: postLine ? `From: "${postLine.trim().slice(0, 90)}"` : 'No valuation found.',
    },
    claims,
    introBy: intro,
  }
}

/** Parses an .eml or pasted email. Headers are optional; anything before the first blank line that looks like a header is read. */
export function emailFromText(raw: string, fallbackSubject = 'Uploaded email'): InboundEmail {
  const text = raw.replace(/\r\n/g, '\n').trim()
  const hasHeaders = /^(from|subject|to|date):/im.test(text.split('\n\n')[0] ?? '')
  const head = hasHeaders ? text.split('\n\n')[0] : ''
  const body = hasHeaders ? text.slice(head.length).trim() : text
  const from = header(head, 'From') ?? ''
  const fromEmail = from.match(/<([^>]+)>/)?.[1] ?? from.match(/[\w.+-]+@[\w.-]+/)?.[0] ?? 'unknown@sender.example'
  const fromName = from.replace(/<[^>]+>/, '').replace(/"/g, '').trim() || fromEmail.split('@')[0]
  const subject = header(head, 'Subject') ?? fallbackSubject
  return {
    id: newId('email'),
    fromName,
    fromEmail,
    to: header(head, 'To') ?? 'deals@alderpeak.example',
    subject,
    receivedAt: new Date().toISOString(),
    body,
    deck: null,
    status: 'new',
    companyId: null,
    mock: ruleBasedProposal(subject, body, fromEmail),
    dataRoom: [],
    claimChecks: [],
    monogramColor: TINTS[Math.floor(Math.random() * TINTS.length)],
  }
}
