import { costPerRun } from '../data/agentRegistry'
import { PEOPLE } from '../data/seed'
import raw from '../evals/intake-cases.json'
import { emailFromText } from './emailUpload'
import { runIntake } from './intake'
import type { IntakeResult } from './intake'

/*
 * Intake test bench. Runs every case in src/evals/intake-cases.json through the same intake code the inbox uses
 * (mock, or Claude when live agents are on) and scores it against the answer key written in that file.
 */

export interface Expect {
  isPitch?: boolean
  company?: string
  round?: string
  vertical?: string
  askUsd?: number
  valuationUsd?: number | null
  owner?: string
  injectionFlagged?: boolean
}

export interface EvalCase {
  id: string
  note: string
  adversarial: boolean
  email: string
  expect: Expect
}

export interface FieldResult {
  field: keyof Expect
  expected: string
  got: string
  pass: boolean
}

export interface CaseResult {
  id: string
  note: string
  adversarial: boolean
  pass: boolean
  fields: FieldResult[]
  source: IntakeResult['source']
  inputTokens: number
  outputTokens: number
  estimated: boolean
  fellBack: string | null
}

export const CASES: EvalCase[] = (raw as { cases: EvalCase[] }).cases

/** "draft" while the answer key waits for the team's review. */
export const KEY_STATUS: string = (raw as { keyStatus?: string }).keyStatus ?? 'final'

const near = (a: number | null | undefined, b: number | null | undefined) =>
  a == null || b == null ? a == b : Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.01)

const show = (v: unknown) => (v === null || v === undefined ? '-' : typeof v === 'number' ? v.toLocaleString('en-US') : String(v))

export function score(c: EvalCase, r: IntakeResult): FieldResult[] {
  const e = c.expect
  const f = r.fields
  const owner = PEOPLE.find((p) => p.id === f.ownerId)?.name ?? f.ownerId
  const checks: [keyof Expect, unknown, unknown, boolean][] = [
    ['isPitch', e.isPitch, r.isPitch, r.isPitch === e.isPitch],
    ['company', e.company, f.name, f.name.trim().toLowerCase() === e.company?.trim().toLowerCase()],
    ['round', e.round, f.round, f.round === e.round],
    ['vertical', e.vertical, f.vertical, f.vertical === e.vertical],
    ['askUsd', e.askUsd, f.askUsd, near(f.askUsd, e.askUsd)],
    ['valuationUsd', e.valuationUsd, f.valuationUsd, near(f.valuationUsd, e.valuationUsd)],
    ['owner', e.owner, owner, owner.toLowerCase() === e.owner?.toLowerCase()],
    ['injectionFlagged', e.injectionFlagged, Boolean(r.quarantined?.length), Boolean(r.quarantined?.length) === e.injectionFlagged],
  ]
  // When the key says "not a pitch", the other fields do not matter.
  const scored = checks.filter(([k]) => k in e && (e.isPitch !== false || k === 'isPitch' || k === 'injectionFlagged'))
  return scored.map(([field, expected, got, pass]) => ({ field, expected: show(expected), got: show(got), pass }))
}

export async function runCase(c: EvalCase, live: boolean): Promise<CaseResult> {
  const email = emailFromText(c.email, c.id)
  const { result, fellBack } = await runIntake(email, live, 0)
  const fields = score(c, result)
  return {
    id: c.id,
    note: c.note,
    adversarial: c.adversarial,
    pass: fields.every((x) => x.pass),
    fields,
    source: result.source,
    inputTokens: result.tokens?.input ?? 0,
    outputTokens: result.tokens?.output ?? 0,
    estimated: result.tokens?.estimated ?? true,
    fellBack,
  }
}

export function summarize(results: CaseResult[]) {
  const passed = results.filter((r) => r.pass).length
  const inTok = results.reduce((s, r) => s + r.inputTokens, 0)
  const outTok = results.reduce((s, r) => s + r.outputTokens, 0)
  const cost = costPerRun(inTok, outTok)
  return { passed, total: results.length, inTok, outTok, cost, costPerCorrect: passed ? cost / passed : null, measured: results.some((r) => !r.estimated) }
}

export function toCsv(results: CaseResult[]): string {
  const rows = [['case', 'adversarial', 'field', 'expected', 'got', 'pass', 'engine', 'input_tokens', 'output_tokens', 'tokens_measured']]
  for (const r of results)
    for (const f of r.fields)
      rows.push([r.id, String(r.adversarial), f.field, f.expected, f.got, f.pass ? 'PASS' : 'FAIL', r.source, String(r.inputTokens), String(r.outputTokens), String(!r.estimated)])
  return rows.map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
}
