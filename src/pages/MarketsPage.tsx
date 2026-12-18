import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import SignalBadge from '../components/markets/SignalBadge'
import SignalList from '../components/markets/SignalList'
import TopicChart from '../components/markets/TopicChart'
import TopicSparkCard from '../components/markets/TopicSparkCard'
import { MARKETS, dayLabel, rankSignals, rollingAverage, topicSignal } from '../lib/markets'
import { formatDateTime } from '../lib/time'
import { usePageTitle } from '../lib/usePageTitle'
import { useCairn } from '../store/useCairn'

export default function MarketsPage() {
  usePageTitle('Markets')
  const companies = useCairn((s) => s.companies)
  const signals = useMemo(() => rankSignals(MARKETS.topics.map((t) => topicSignal(t, companies))), [companies])
  const missing = signals.filter((s) => s.kind && s.covered.length === 0)
  const covered = signals.filter((s) => s.kind && s.covered.length > 0)
  const [selectedId, setSelectedId] = useState(() => (missing[0] ?? signals[0]).topic.id)
  const selected = signals.find((s) => s.topic.id === selectedId) ?? signals[0]
  const news = MARKETS.headlines.find((h) => h.vertical === selected.topic.vertical)
  const avg = rollingAverage(selected.topic.points).at(-1) ?? 0
  const first = MARKETS.days[0]
  const last = MARKETS.days[MARKETS.days.length - 1]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="title text-3xl">Markets</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Daily Hacker News stories and comments for {MARKETS.topics.length} emerging markets, {dayLabel(first)} to {dayLabel(last)}.
          Cairn flags spikes and rising trends, and calls out the ones no deal in Investors covers. It measures discussion, not web traffic.
          Updated {formatDateTime(MARKETS.generatedAt)}.
        </p>
      </div>

      {MARKETS.simulatedThrough && (
        <p className="rounded-card border border-line-strong bg-subtle px-4 py-3 text-sm text-ink-700">
          <span className="font-bold text-ink-900">Simulated history.</span> Every point through {dayLabel(MARKETS.simulatedThrough)} is
          made-up demo data, shaded in the chart. The first daily refresh replaces it with real counts.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <SignalList
          title="Markets we may be missing"
          note="Flagged, and no active or portfolio deal in Investors matches."
          signals={missing}
          selectedId={selected.topic.id}
          onSelect={setSelectedId}
          empty="Nothing flagged outside our deals right now."
        />
        <SignalList
          title="Moving in markets we cover"
          note="Flagged, and at least one deal in Investors matches."
          signals={covered}
          selectedId={selected.topic.id}
          onSelect={setSelectedId}
          empty="No flags in markets we cover."
        />
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="title text-xl">{selected.topic.label}</h2>
            <p className="text-xs text-ink-500">
              {selected.topic.vertical ?? 'Outside our verticals'} · Query: "{selected.topic.query}"
            </p>
            <div className="mt-1">
              <SignalBadge signal={selected} />
            </div>
          </div>
          <div className="flex gap-8 text-right">
            <div>
              <div className="eyebrow">7-day average</div>
              <div className="title text-2xl">{avg.toFixed(1)}</div>
            </div>
            <div>
              <div className="eyebrow">4 weeks vs prior 4</div>
              <div className="title text-2xl">
                {selected.trend >= 1 ? '+' : ''}
                {Math.round((selected.trend - 1) * 100)}%
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <TopicChart signal={selected} />
        </div>
        <p className="mt-2 text-xs text-ink-500">
          Thin line: daily mentions. Bold line: 7-day average. Amber dots: days at least twice their 28-day average and three deviations above it.
        </p>
        <p className="mt-3 text-sm text-ink-700">
          {selected.covered.length === 0 ? (
            'No deal in Investors covers this.'
          ) : (
            <>
              In Investors:{' '}
              {selected.covered.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && ', '}
                  <Link to={`/company/${c.id}`} className="link-secondary font-semibold">
                    {c.name}
                  </Link>
                </span>
              ))}
            </>
          )}
        </p>

        <div className="mt-5 border-t border-line pt-4">
          <h3 className="section-heading">{selected.topic.vertical ?? 'Topic'} headlines</h3>
          {!news || news.items.length === 0 ? (
            <p className="mt-2 text-sm text-ink-500">No headlines yet. The daily refresh pulls them for flagged markets.</p>
          ) : (
            <>
              <p className="text-xs text-ink-500">
                Firecrawl news search "{news.query}", pulled {dayLabel(news.pulledAt)}. Real headlines; Cairn stores no article text.
              </p>
              <ul className="mt-2 divide-y divide-line">
                {news.items.slice(0, 6).map((h) => (
                  <li key={h.url} className="py-2">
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
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="section-heading">All markets</h2>
        <p className="text-xs text-ink-500">7-day average, each on its own scale so the shape of the trend shows.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {signals.map((s) => (
            <TopicSparkCard key={s.topic.id} signal={s} selected={s.topic.id === selected.topic.id} onSelect={() => setSelectedId(s.topic.id)} />
          ))}
        </div>
      </section>

      <p className="text-xs text-ink-500">
        {MARKETS.method} Refreshed daily by a scheduled GitHub Action, or by hand with <code className="font-mono">npm run markets:refresh</code>.
      </p>
    </div>
  )
}
