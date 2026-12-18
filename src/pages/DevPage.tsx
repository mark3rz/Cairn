import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AgentDrawer from '../components/dev/AgentDrawer'
import CallLog from '../components/dev/CallLog'
import CatalogPanel from '../components/dev/CatalogPanel'
import TestBench from '../components/dev/TestBench'
import FeedbackInbox from '../components/dev/FeedbackInbox'
import HealthBadge from '../components/dev/HealthBadge'
import NetworkMap from '../components/dev/NetworkMap'
import StatTile from '../components/fund/StatTile'
import { CATALOG, ENV_LABEL } from '../data/agentRegistry'
import { hasImpl } from '../lib/agents/steps'
import { liveEngine } from '../lib/claude'
import { personName } from '../data/seed'
import { stageDef, stageIndex } from '../data/stages'
import type { AgentEnv, StageId } from '../data/types'
import type { AgentStats, Health } from '../lib/agentOps'
import { agentStats, formatCost, formatTokens } from '../lib/agentOps'
import { percent } from '../lib/format'
import { formatDate } from '../lib/time'
import { usePageTitle } from '../lib/usePageTitle'
import { useNow } from '../lib/useNow'
import { useCairn } from '../store/useCairn'

const FILTERS: (AgentEnv | 'all')[] = ['all', 'prod', 'test', 'dev']
const HEALTH_ORDER: Record<Health, number> = { poor: 0, watch: 1, new: 2, reliable: 3 }

export default function DevPage() {
  usePageTitle('Agent dev')
  const now = useNow()
  const registry = useCairn((s) => s.registry)
  const history = useCairn((s) => s.agentHistory)
  const companies = useCairn((s) => s.companies)
  const feedback = useCairn((s) => s.feedback)
  const changes = useCairn((s) => s.agentChanges)
  const installAgent = useCairn((s) => s.installAgent)
  const testRuns = useCairn((s) => s.testRuns)
  const [includeDemo, setIncludeDemo] = useState(true)
  const [params, setParams] = useSearchParams()
  const [env, setEnv] = useState<AgentEnv | 'all'>('all')
  const openId = params.get('agent')

  const stats = useMemo(() => {
    const m = new Map<string, AgentStats>()
    for (const a of registry) m.set(a.id, agentStats(a, history, companies, feedback, now, { includeDemo, testRuns }))
    return m
  }, [registry, history, companies, feedback, now, includeDemo, testRuns])

  const live = registry.filter((a) => !a.retired)
  const leads = live.filter((a) => a.role === 'lead')
  const leadStats = leads.map((a) => stats.get(a.id)!)
  const runs = leadStats.reduce((s, x) => s + x.runs, 0)
  const kept = leadStats.reduce((s, x) => s + x.accepted, 0)
  const decided = leadStats.reduce((s, x) => s + x.accepted + x.discarded, 0)
  const prodCost = live.filter((a) => a.env === 'prod').reduce((s, a) => s + stats.get(a.id)!.cost, 0)
  const openFeedback = feedback.filter((f) => f.status === 'new').length
  const poor = live.filter((a) => stats.get(a.id)!.health === 'poor').length
  const installedKeys = new Set(live.flatMap((a) => (a.catalogKey ? [a.catalogKey] : [])))
  const open = openId ? registry.find((a) => a.id === openId) : undefined

  const setOpen = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('agent', id)
    else next.delete('agent')
    setParams(next, { replace: true })
  }

  const install = (stage: StageId, key: string) => {
    const item = CATALOG.find((c) => c.key === key)
    if (!item) return
    const id = installAgent({
      stage,
      name: item.name,
      does: item.does,
      origin: 'catalog',
      tokensIn: item.tokensIn,
      tokensOut: item.tokensOut,
      connectors: item.connectors,
      catalogKey: item.key,
    })
    if (env !== 'all' && env !== 'dev') setEnv('all')
    setOpen(id)
  }

  const table = [...live].sort(
    (a, b) =>
      HEALTH_ORDER[stats.get(a.id)!.health] - HEALTH_ORDER[stats.get(b.id)!.health] ||
      stageIndex(a.stage) - stageIndex(b.stage) ||
      a.order - b.order,
  )

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Dev view</div>
        <h1 className="title text-3xl">Agents</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Investors see one agent per stage. Behind each one is a pipeline of step agents in prod, test and dev. Every Cairn
          agent here is real code: it runs on the built-in mock, or calls Claude when live agents are on (
          {liveEngine() ? `set up: ${liveEngine() === 'api' ? 'API key' : 'Claude Code login'}` : 'not set up on this computer'}). Usage and
          feedback come from the Investors view, and replies go back to it.
        </p>
        <label className="mt-2 inline-flex items-center gap-2 text-xs text-ink-700">
          <input type="checkbox" className="h-3.5 w-3.5 accent-ink-900" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />
          Include 30 days of demo history (made-up usage so the charts have shape). Off shows only runs made in this app.
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile label="Investor runs, 30 days" value={String(runs)} detail={`Across ${leads.length} stage agents`} />
        <StatTile label="Output kept" value={decided ? percent(kept / decided) : '-'} detail={`${kept} accepted of ${decided} reviewed`} />
        <StatTile label="Prod cost, 30 days" value={formatCost(prodCost)} detail={`All ${runs} runs across every deal${includeDemo ? ', demo history included' : ''}. Opus 5.5 list price.`} />
        <StatTile label="Poor returns" value={String(poor)} detail="Agents under 50% kept or thumbs up" />
        <StatTile label="New feedback" value={String(openFeedback)} detail="Waiting for a reply" />
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="section-heading">Agent network</h2>
            <p className="text-xs text-ink-500">
              Stages run left to right. Each lead runs its steps top to bottom. Solid is prod; dashed is test or dev. Click an agent for its numbers.
            </p>
          </div>
          <div className="flex gap-1" role="group" aria-label="Environment">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setEnv(f)}
                aria-pressed={env === f}
                className={`rounded-card px-3 py-1 text-xs font-semibold ${env === f ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-subtle'}`}
              >
                {f === 'all' ? 'All' : ENV_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <NetworkMap registry={registry} stats={stats} env={env} onOpen={setOpen} onDrop={install} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="card overflow-x-auto p-5">
          <h2 className="section-heading">Reliability and load</h2>
          <p className="text-xs text-ink-500">
            Worst first. Kept is the share of runs whose output an investor accepted. Tokens are averages per run: measured from live
            runs, or a planning estimate (marked est.) until an agent has run live. Cost uses list price.
          </p>
          <table className="mt-3 w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink-500">
                <th className="eyebrow py-2 pr-2">Agent</th>
                <th className="eyebrow py-2 pr-2">Env</th>
                <th className="eyebrow py-2 pr-2 text-right">Runs</th>
                <th className="eyebrow py-2 pr-2 text-right">Kept</th>
                <th className="eyebrow py-2 pr-2 text-right">Thumbs up</th>
                <th className="eyebrow py-2 pr-2 text-right">Tokens</th>
                <th className="eyebrow py-2 pr-2 text-right">Per run</th>
                <th className="eyebrow py-2 pr-2">Connectors</th>
                <th className="eyebrow py-2">Health</th>
              </tr>
            </thead>
            <tbody>
              {table.map((a) => {
                const s = stats.get(a.id)!
                return (
                  <tr key={a.id} className="group cursor-pointer border-b border-line last:border-b-0 hover:bg-subtle" onClick={() => setOpen(a.id)}>
                    <td className="py-2 pr-2">
                      <span className={`group-hover-link text-ink-900 ${a.role === 'lead' ? 'font-extrabold' : 'font-semibold'}`}>{a.name}</span>
                      <span className="block text-[11px] text-ink-500">
                        {stageDef(a.stage).label}
                        {!hasImpl(a.id) && a.role === 'step' && ' · Demo, no code'}
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-ink-700">{ENV_LABEL[a.env]}</td>
                    <td className="py-2 pr-2 text-right text-ink-900">
                      {s.runs}
                      {includeDemo && s.realRuns > 0 && <span className="block text-[11px] text-ink-500">{s.realRuns} real</span>}
                    </td>
                    <td className="py-2 pr-2 text-right text-ink-900">{s.acceptRate === null ? '-' : percent(s.acceptRate)}</td>
                    <td className="py-2 pr-2 text-right text-ink-900">{s.upRate === null || s.up + s.down < 3 ? '-' : percent(s.upRate)}</td>
                    <td className="py-2 pr-2 text-right text-ink-700">
                      {formatTokens(s.avgIn + s.avgOut)}
                      <span className="block text-[11px] text-ink-500">{s.tokensMeasured ? `measured, ${s.liveRuns} live` : 'est.'}</span>
                    </td>
                    <td className="py-2 pr-2 text-right text-ink-700">{formatCost(s.costPerRun)}</td>
                    <td className="py-2 pr-2 text-xs text-ink-500">{a.connectors.join(', ') || '-'}</td>
                    <td className="py-2">
                      <HealthBadge health={s.health} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
        <CatalogPanel installedKeys={installedKeys} onInstall={install} />
      </div>

      <FeedbackInbox />

      <TestBench />

      <CallLog />

      <section className="card p-5">
        <div className="flex items-center gap-2">
          <h2 className="section-heading">GitHub</h2>
          <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-500">Demo</span>
        </div>
        <p className="mt-1 max-w-3xl text-sm text-ink-700">
          Cairn's own agents live in Cairn's GitHub repository, so the source links and pre-filled issues here point there. A fund running
          Cairn would connect its own GitHub, write its own agents in that repository, and see them appear here in dev, then promote them
          to test and prod. Issues open on GitHub for a person to submit; Cairn never posts to GitHub itself.
        </p>
      </section>

      <section className="card p-5">
        <h2 className="section-heading">Change log</h2>
        <p className="text-xs text-ink-500">Prod changes also show on the stage panel investors use.</p>
        <ul className="mt-2 divide-y divide-line">
          {changes.slice(0, 12).map((c) => (
            <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
              <span className="text-ink-900">
                {c.text}
                {c.feedbackIds.length > 0 && <span className="text-ink-500"> Closes {c.feedbackIds.length} feedback.</span>}
              </span>
              <span className="text-xs text-ink-500">
                {personName(c.by)} · {formatDate(c.at)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-500">
          See a stage agent in action from any deal in{' '}
          <Link to="/" className="link-tertiary">
            Investors
          </Link>
          .
        </p>
      </section>

      {open && (
        <AgentDrawer
          agent={open}
          stats={stats.get(open.id)!}
          feedback={feedback.filter((f) => (open.role === 'lead' ? f.agentId === open.id : f.linkedAgentId === open.id))}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
