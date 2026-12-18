import snapshot from '../data/markets.json'
import type { Company, Vertical } from '../data/types'

export interface Headline {
  title: string
  source: string
  /** As the news index reported it, relative to the pull date when not absolute. */
  date: string
  url: string
}

export interface MarketTopic {
  id: string
  label: string
  vertical: Vertical | null
  query: string
  /** Words that mean a deal on our board already covers this topic. */
  keywords: string[]
  /** Daily mentions, aligned with the snapshot's days. */
  points: number[]
}

export interface VerticalNews {
  vertical: Vertical
  query: string
  pulledAt: string
  items: Headline[]
}

export interface MarketSnapshot {
  generatedAt: string
  days: string[]
  /** Days on or before this date are simulated. Null once real history is backfilled. */
  simulatedThrough: string | null
  method: string
  topics: MarketTopic[]
  headlines: VerticalNews[]
}

export const MARKETS = snapshot as MarketSnapshot

export type SignalKind = 'spike' | 'rising'

export interface TopicSignal {
  topic: MarketTopic
  kind: SignalKind | null
  /** Spike: peak over its 28-day baseline. Rising: last 28 days over the 28 before. */
  ratio: number
  /** Indexes of days that broke out of their trailing 28-day range. */
  spikeDays: number[]
  /** Last 28 days against the 28 before. */
  trend: number
  covered: Company[]
}

const BASELINE = 28
const RECENT = 7

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0
}

function std(xs: number[]): number {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
}

/** Trailing seven-day average, null until a full week exists. */
export function rollingAverage(points: number[], window = RECENT): (number | null)[] {
  return points.map((_, i) => (i + 1 < window ? null : mean(points.slice(i + 1 - window, i + 1))))
}

/** A day spikes when it is at least twice its trailing 28-day mean and three deviations above it. */
export function spikeDays(points: number[]): number[] {
  const out: number[] = []
  for (let i = BASELINE; i < points.length; i++) {
    const window = points.slice(i - BASELINE, i)
    const m = mean(window)
    if (points[i] >= 5 && points[i] >= 2 * m && points[i] >= m + 3 * std(window)) out.push(i)
  }
  return out
}

/** Deals already on the board (active or portfolio) whose name or one-liner matches the topic. */
export function coveringDeals(topic: MarketTopic, companies: Company[]): Company[] {
  return companies.filter(
    (c) =>
      c.status !== 'passed' &&
      topic.keywords.some((k) => `${c.name} ${c.oneLiner}`.toLowerCase().includes(k.toLowerCase())),
  )
}

export function topicSignal(topic: MarketTopic, companies: Company[]): TopicSignal {
  const p = topic.points
  const n = p.length
  const spikes = spikeDays(p)
  const recentSpikes = spikes.filter((i) => i >= n - RECENT)
  const last = mean(p.slice(-BASELINE))
  const prior = mean(p.slice(-2 * BASELINE, -BASELINE))
  const trend = prior > 0 ? last / prior : 1
  let kind: SignalKind | null = null
  let ratio = trend
  if (recentSpikes.length) {
    const peak = recentSpikes.reduce((a, b) => (p[b] > p[a] ? b : a))
    kind = 'spike'
    ratio = p[peak] / Math.max(1, mean(p.slice(peak - BASELINE, peak)))
  } else if (trend >= 1.3 && last >= 3) {
    kind = 'rising'
  }
  return { topic, kind, ratio, spikeDays: spikes, trend, covered: coveringDeals(topic, companies) }
}

/** Flagged topics first: spikes, then rising trends, each by strength; quiet topics after. */
export function rankSignals(signals: TopicSignal[]): TopicSignal[] {
  const order = { spike: 0, rising: 1, none: 2 }
  return [...signals].sort((a, b) => order[a.kind ?? 'none'] - order[b.kind ?? 'none'] || b.ratio - a.ratio)
}

export function isSimulated(day: string): boolean {
  return MARKETS.simulatedThrough !== null && day <= MARKETS.simulatedThrough
}

export function dayLabel(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
