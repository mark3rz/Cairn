import type { InboundEmail, MonogramTint } from '../data/types'
import { daysAgo } from './time'
import { emailFromText } from './emailUpload'
import { CASES } from './evalBench'

/*
 * The intake test bench cases, as inbox emails. Each one arrives like an uploaded email, so a person can
 * process it by hand and see what the bench scores. The answer key stays in src/evals/intake-cases.json
 * and is never shown in the inbox.
 */

export const BENCH_PREFIX = 'bench_'

const TINTS: MonogramTint[] = ['peach', 'sand', 'sage', 'sky', 'lilac', 'stone']

/** The bench case id behind an inbox email, or null for any other email. */
export function benchCaseId(emailId: string): string | null {
  return emailId.startsWith(BENCH_PREFIX) ? emailId.slice(BENCH_PREFIX.length) : null
}

export function makeBenchInbox(now: Date): InboundEmail[] {
  return CASES.map((c, i) => ({
    ...emailFromText(c.email, c.id),
    id: `${BENCH_PREFIX}${c.id}`,
    receivedAt: daysAgo(2 + i * 0.25, now),
    monogramColor: TINTS[i % TINTS.length],
  }))
}
