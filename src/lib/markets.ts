import snapshot from '../data/markets.json'
import type { Vertical } from '../data/types'

export interface WeekPoint {
  week: string
  mentions: number | null
}

export interface Headline {
  title: string
  source: string
  /** As the news index reported it, relative to the snapshot date when not absolute. */
  date: string
  url: string
}

export interface VerticalMarket {
  vertical: Vertical
  query: string
  newsQuery?: string
  series: WeekPoint[]
  headlines: Headline[]
}

export interface MarketSnapshot {
  generatedAt: string
  weeks: string[]
  method: string
  verticals: VerticalMarket[]
}

export const MARKETS = snapshot as MarketSnapshot

function sum(points: WeekPoint[]): number | null {
  const known = points.filter((p) => p.mentions !== null)
  return known.length ? known.reduce((s, p) => s + (p.mentions ?? 0), 0) / known.length : null
}

/** Average weekly mentions over the last four weeks against the four before. Null without data. */
export function momentum(series: WeekPoint[]): { recent: number; prior: number; change: number } | null {
  if (series.length < 8) return null
  const recent = sum(series.slice(-4))
  const prior = sum(series.slice(-8, -4))
  if (recent === null || prior === null || prior === 0) return null
  return { recent, prior, change: recent / prior - 1 }
}

export function latest(series: WeekPoint[]): number | null {
  for (let i = series.length - 1; i >= 0; i--) if (series[i].mentions !== null) return series[i].mentions
  return null
}

export function maxMentions(markets: VerticalMarket[]): number {
  return Math.max(1, ...markets.flatMap((m) => m.series.map((p) => p.mentions ?? 0)))
}
