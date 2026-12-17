// Refreshes src/data/markets.json, the snapshot behind the Markets page.
// Attention: weekly Hacker News stories and comments per vertical query (HN Algolia API, no key).
// Headlines: Firecrawl news search, using FIRECRAWL_API_KEY from .env.local.
// Stores headlines, sources, dates and links only. No article text.
// Usage: npm run markets:refresh [-- --weeks 12]

import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const VERTICALS = [
  { vertical: 'Fintech', query: 'fintech', newsQuery: 'fintech startup funding' },
  { vertical: 'Health', query: 'digital health', newsQuery: 'digital health startup funding' },
  { vertical: 'Climate', query: 'climate tech', newsQuery: 'climate tech startup funding' },
  { vertical: 'AI Infra', query: 'AI infrastructure', newsQuery: 'AI infrastructure startup funding' },
  { vertical: 'Consumer', query: 'consumer app', newsQuery: 'consumer startup funding' },
  { vertical: 'Industrial', query: 'industrial automation', newsQuery: 'industrial automation startup funding' },
]
const OUT = new URL('../src/data/markets.json', import.meta.url)
const WEEK_MS = 7 * 24 * 3600 * 1000

function readKey() {
  if (process.env.FIRECRAWL_API_KEY) return process.env.FIRECRAWL_API_KEY
  const env = new URL('../.env.local', import.meta.url)
  if (!existsSync(env)) return null
  const line = readFileSync(env, 'utf8').split('\n').find((l) => l.startsWith('FIRECRAWL_API_KEY='))
  return line ? line.slice('FIRECRAWL_API_KEY='.length).trim() || null : null
}

/** Mondays (UTC) of the last n full weeks, oldest first. */
function weekStarts(n) {
  const now = new Date()
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  return Array.from({ length: n }, (_, i) => new Date(monday.getTime() - (n - i) * WEEK_MS))
}

async function hnMentions(query, start) {
  const since = Math.floor(start.getTime() / 1000)
  const until = since + 7 * 24 * 3600 - 1
  const url = new URL('https://hn.algolia.com/api/v1/search')
  url.searchParams.set('query', query)
  url.searchParams.set('hitsPerPage', '0')
  url.searchParams.set('numericFilters', `created_at_i>=${since},created_at_i<=${until}`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HN ${res.status}`)
  return (await res.json()).nbHits
}

async function headlines(key, newsQuery) {
  const res = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: newsQuery, sources: ['news'], limit: 10, tbs: 'qdr:m' }),
  })
  if (!res.ok) throw new Error(`Firecrawl ${res.status}`)
  const body = await res.json()
  return (body.data?.news ?? []).map((n) => ({
    title: n.title,
    source: new URL(n.url).hostname.replace(/^www\./, ''),
    date: n.date ?? '',
    url: n.url,
  }))
}

const weeksArg = process.argv.indexOf('--weeks')
const n = weeksArg > -1 ? Number(process.argv[weeksArg + 1]) : 12
const starts = weekStarts(n)
const key = readKey()
if (!key) console.warn('No FIRECRAWL_API_KEY in .env.local: keeping the existing headlines.')
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { verticals: [] }

const verticals = []
for (const v of VERTICALS) {
  const series = []
  for (const s of starts) {
    let mentions = null
    try {
      mentions = await hnMentions(v.query, s)
    } catch (err) {
      console.warn(`${v.vertical} ${s.toISOString().slice(0, 10)}: ${err.message}`)
    }
    series.push({ week: s.toISOString().slice(0, 10), mentions })
  }
  let heads = previous.verticals.find((p) => p.vertical === v.vertical)?.headlines ?? []
  if (key) {
    try {
      heads = await headlines(key, v.newsQuery)
    } catch (err) {
      console.warn(`${v.vertical} headlines: ${err.message}`)
    }
  }
  verticals.push({ ...v, series, headlines: heads })
  console.log(`${v.vertical}: ${series.map((p) => p.mentions ?? '-').join(' ')} | ${heads.length} headlines`)
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      weeks: starts.map((s) => s.toISOString().slice(0, 10)),
      method:
        'Hacker News stories and comments matching the query, counted per week (Monday to Sunday, UTC) from the HN Algolia API. Headlines from Firecrawl news search.',
      verticals,
    },
    null,
    2,
  ) + '\n',
)
console.log(`Wrote ${OUT.pathname}`)
