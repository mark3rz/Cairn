import { useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import AttentionCard from '../components/markets/AttentionCard'
import type { Vertical } from '../data/types'
import { MARKETS, maxMentions } from '../lib/markets'
import { formatDate, formatDateTime } from '../lib/time'
import { usePageTitle } from '../lib/usePageTitle'
import { useCairn } from '../store/useCairn'

export default function MarketsPage() {
  usePageTitle('Markets')
  const companies = useCairn((s) => s.companies)
  const [selected, setSelected] = useState<Vertical>('Climate')
  const yMax = useMemo(() => maxMentions(MARKETS.verticals), [])
  const market = MARKETS.verticals.find((m) => m.vertical === selected) ?? MARKETS.verticals[0]
  const activeIn = (v: Vertical) => companies.filter((c) => c.status === 'active' && c.vertical === v).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="title text-3xl">Markets</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Attention index by fund vertical: weekly Hacker News stories and comments that match each query, weeks of{' '}
          {formatDate(`${MARKETS.weeks[0]}T12:00:00Z`)} to {formatDate(`${MARKETS.weeks[MARKETS.weeks.length - 1]}T12:00:00Z`)}. It measures
          discussion, not web traffic. Snapshot {formatDateTime(MARKETS.generatedAt)}, via Firecrawl.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MARKETS.verticals.map((m) => (
          <AttentionCard
            key={m.vertical}
            market={m}
            yMax={yMax}
            activeDeals={activeIn(m.vertical)}
            selected={m.vertical === selected}
            onSelect={() => setSelected(m.vertical)}
          />
        ))}
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="section-heading">{market.vertical} headlines</h2>
          {market.newsQuery && <span className="text-xs text-ink-500">News search: "{market.newsQuery}"</span>}
        </div>
        {market.headlines.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">No headlines in this snapshot. Run the refresh to pull them.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {market.headlines.map((h) => (
              <li key={h.url} className="py-2.5">
                <a href={h.url} target="_blank" rel="noreferrer noopener" className="group flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="group-hover-link block text-sm font-semibold text-ink-900">{h.title}</span>
                    <span className="text-xs text-ink-500">
                      {h.source} · {h.date}
                    </span>
                  </span>
                  <ExternalLink size={14} className="mt-1 shrink-0 text-ink-400" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-500">
          Headlines, sources and links only. Cairn stores no article text. Market data is public; it never feeds a deal's agents.
        </p>
      </section>

      <p className="text-xs text-ink-500">
        {MARKETS.method} Refresh with <code className="font-mono">npm run markets:refresh</code> and a Firecrawl key in{' '}
        <code className="font-mono">.env.local</code>.
      </p>
    </div>
  )
}
