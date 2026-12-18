import type { FundConfig } from '../data/types'
import { formatUsd } from './format'

/** Keeps a proposed check inside the fund's check range, whatever an agent or the founder material says. */
export function clampCheck(usd: number | undefined | null, fund: FundConfig): { check: number | undefined; clampNote: string | null } {
  if (!usd || !Number.isFinite(usd) || usd <= 0) return { check: undefined, clampNote: null }
  const check = Math.min(fund.checkMaxUsd, Math.max(fund.checkMinUsd, Math.round(usd)))
  return check === Math.round(usd)
    ? { check, clampNote: null }
    : { check, clampNote: `An agent proposed ${formatUsd(usd)}, outside the fund's check range, so Cairn set it to ${formatUsd(check)}.` }
}
