// Rebuilds src/data/markets.json, the snapshot behind the Markets page. Meant to run once a day.
// Attention: daily Hacker News stories and comments per topic (HN Algolia API, no key needed).
//   The first real run replaces any simulated history; later runs reuse stored days and recount the last 3.
// Headlines: Firecrawl news search for the verticals of flagged topics, using FIRECRAWL_API_KEY
//   from the environment or .env.local. Titles, sources, dates and links only. No article text.
// Usage: npm run markets:refresh [-- --days 120]

import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const OUT = new URL('../src/data/markets.json', import.meta.url)
const TOPICS = JSON.parse(readFileSync(new URL('../src/data/market-topics.json', import.meta.url), 'utf8'))
const NEWS_QUERIES = {
  Fintech: 'fintech startup funding',
  Health: 'digital health startup funding',
  Climate: 'climate tech startup funding',
  'AI Infra': 'AI infrastructure startup funding',
  Consumer: 'consumer startup funding',
  Industrial: 'industrial robotics startup funding',
}
const RECOUNT_DAYS = 3
const MAX_NEWS_PULLS = 3
const NEWS_STALE_DAYS = 3
const DAY = 86_400_000

function readKey() {
  if (process.env.FIRECRAWL_API_KEY) return process.env.FIRECRAWL_API_KEY
  const env = new URL('../.env.local', import.meta.url)
  if (!existsSync(env)) return null
  const line = readFileSync(env, 'utf8').split('\n').find((l) => l.startsWith('FIRECRAWL_API_KEY='))
  return line ? line.slice('FIRECRAWL_API_KEY='.length).trim() || null : null
}

/** The last n full UTC days, oldest first, ending yesterday. */
function lastDays(n) {
  const today = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate())
  return Array.from({ length: n }, (_, i) => new Date(today - (n - i) * DAY).toISOString().slice(0, 10))
}

async function hnCount(query, day) {
  const since = Date.parse(`${day}T00:00:00Z`) / 1000
  const url = new URL('https://hn.algolia.com/api/v1/search')
  url.searchParams.set('query', query)
  url.searchParams.set('hitsPerPage', '0')
  url.searchParams.set('numericFilters', `created_at_i>=${since},created_at_i<${since + 86400}`)
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url)
    if (res.ok) return (await res.json()).nbHits
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)))
  }
  throw new Error(`HN failed for ${query} on ${day}`)
}

async function pool(jobs, size) {
  const results = new Array(jobs.length)
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < jobs.length) {
        const i = next++
        results[i] = await jobs[i]()
      }
    }),
  )
  return results
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const std = (xs) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)))

/** Same rule as src/lib/markets.ts: a spike in the last 7 days, or the last 28 days at least 1.3x the 28 before. */
function flagged(points) {
  const n = points.length
  for (let i = Math.max(28, n - 7); i < n; i++) {
    const w = points.slice(i - 28, i)
    if (points[i] >= 5 && points[i] >= 2 * mean(w) && points[i] >= mean(w) + 3 * std(w)) return true
  }
  const last = mean(points.slice(-28))
  const prior = mean(points.slice(-56, -28))
  return prior > 0 && last / prior >= 1.3 && last >= 3
}

async function headlines(key, query) {
  const res = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, sources: ['news'], limit: 10, tbs: 'qdr:w' }),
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

const daysArg = process.argv.indexOf('--days')
const days = lastDays(daysArg > -1 ? Number(process.argv[daysArg + 1]) : 120)
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null
const realBefore = previous && previous.simulatedThrough === null
const recount = new Set(days.slice(-RECOUNT_DAYS))

const topics = []
for (const t of TOPICS) {
  const old = realBefore ? previous.topics.find((p) => p.id === t.id) : null
  const stored = new Map(old ? previous.days.map((d, i) => [d, old.points[i]]) : [])
  const jobs = days.map((d) => async () => (stored.has(d) && !recount.has(d) ? stored.get(d) : hnCount(t.query, d)))
  const points = await pool(jobs, 6)
  topics.push({ ...t, points })
  console.log(`${t.label.padEnd(28)} last 7 days: ${points.slice(-7).join(' ')}${flagged(points) ? '  FLAGGED' : ''}`)
}

const key = readKey()
const news = previous?.headlines ?? []
if (!key) {
  console.warn('No FIRECRAWL_API_KEY: keeping the stored headlines.')
} else {
  const today = days[days.length - 1]
  const wanted = [...new Set(topics.filter((t) => t.vertical && flagged(t.points)).map((t) => t.vertical))]
  const stale = wanted.filter((v) => {
    const have = news.find((n) => n.vertical === v)
    return !have || Date.parse(today) - Date.parse(have.pulledAt) >= NEWS_STALE_DAYS * DAY
  })
  for (const vertical of stale.slice(0, MAX_NEWS_PULLS)) {
    try {
      const items = await headlines(key, NEWS_QUERIES[vertical])
      const entry = { vertical, query: NEWS_QUERIES[vertical], pulledAt: today, items }
      const i = news.findIndex((n) => n.vertical === vertical)
      if (i > -1) news[i] = entry
      else news.push(entry)
      console.log(`${vertical}: ${items.length} headlines`)
    } catch (err) {
      console.warn(`${vertical} headlines: ${err.message}`)
    }
  }
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      days,
      simulatedThrough: null,
      method:
        'Daily count of Hacker News stories and comments matching each topic query (UTC days), from the HN Algolia API. Headlines from Firecrawl news search.',
      topics,
      headlines: news,
    },
    null,
    1,
  ) + '\n',
)
console.log(`Wrote ${OUT.pathname}`)
