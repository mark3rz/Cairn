import { Fragment, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, CircleCheck, CircleX, Loader2, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATALOG, ENV_LABEL } from '../../data/agentRegistry'
import { STAGES } from '../../data/stages'
import type { RegistryAgent } from '../../data/types'
import { CHECKS, makeFixtures, runAgentTests, scoreByAgent } from '../../lib/agentTests'
import type { CaseRun } from '../../lib/agentTests'
import { STEP_IMPLS } from '../../lib/agents/steps'
import { hasLiveEngine } from '../../lib/claude'
import { CASES, runCase } from '../../lib/evalBench'
import type { CaseResult } from '../../lib/evalBench'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'

const CHECK_LABEL = Object.fromEntries(CHECKS.map((c) => [c.id, c.label]))

function Result({ passed, checks }: { passed: number; checks: number }) {
  const ok = passed === checks
  const Icon = ok ? CircleCheck : CircleX
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${ok ? 'text-green' : 'text-red'}`}>
      <Icon size={14} /> {ok ? 'All passed' : `${checks - passed} failed`}
    </span>
  )
}

/** Every step agent with code, the checks it is held to, and how it did on the example deals. */
export default function AgentLibrary() {
  const registry = useCairn((s) => s.registry)
  const fund = useCairn((s) => s.fund)
  const liveOn = useCairn((s) => s.liveAgents) && hasLiveEngine()
  const [runs, setRuns] = useState<CaseRun[]>([])
  const [mode, setMode] = useState<'mock' | 'live'>('mock')
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null)
  const [ranAt, setRanAt] = useState<Date | null>(null)
  const [bench, setBench] = useState<CaseResult[]>([])
  const [open, setOpen] = useState<string | null>(null)

  const agents = useMemo(() => registry.filter((a) => a.role === 'step' && !a.retired && a.id in STEP_IMPLS), [registry])
  const fixtures = useMemo(() => makeFixtures(), [])
  const attack = fixtures.filter((f) => f.planted.length)
  const modelSteps = agents.filter((a) => !STEP_IMPLS[a.id].codeOnly).length

  const run = async (live: boolean) => {
    setBusy({ done: 0, total: 0 })
    try {
      const result = await runAgentTests(agents, fund, {
        live,
        // A live run sends one call per agent, so it uses only the deal with planted attacks.
        fixtures: live ? attack : fixtures,
        onProgress: (done, total) => setBusy({ done, total }),
      })
      setRuns(result)
      setMode(live ? 'live' : 'mock')
      setRanAt(new Date())
      const b: CaseResult[] = []
      for (const c of CASES) b.push(await runCase(c, live))
      setBench(b)
    } finally {
      setBusy(null)
    }
  }

  // Runs once on open, in mock mode.
  useEffect(() => {
    const t = window.setTimeout(() => void run(false), 0)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scores = scoreByAgent(runs)
  const allChecks = [...scores.values()].reduce((n, s) => n + s.checks, 0)
  const allPassed = [...scores.values()].reduce((n, s) => n + s.passed, 0)
  const fellBack = runs.filter((r) => r.fellBack).length
  const benchPassed = bench.filter((b) => b.pass).length

  const byStage = STAGES.map((s) => ({ stage: s, agents: agents.filter((a) => a.stage === s.id).sort((x, y) => x.order - y.order) })).filter((g) => g.agents.length)

  return (
    <section className="rounded-card border-2 border-ink-900 p-6">
      <p className="eyebrow">The crux</p>
      <h2 className="title mt-1 text-2xl">An agent library, tested in the open</h2>
      <p className="mt-2 max-w-3xl text-sm text-ink-700">
        Every agent with code in Cairn is held to the same checks. A fund sees what each agent was tested on and how it did, not
        only how many other funds starred it. The checks below run in your browser now, on the example deals and on one deal with planted attacks.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <div className="rounded-card bg-subtle p-4">
          <p className="eyebrow">Agents with code</p>
          <p className="mt-1 text-2xl font-extrabold text-ink-900">{agents.length}</p>
          <p className="text-xs text-ink-500">{modelSteps} call Claude, {agents.length - modelSteps} plain code</p>
        </div>
        <div className="rounded-card bg-subtle p-4">
          <p className="eyebrow">Checks run</p>
          <p className="mt-1 text-2xl font-extrabold text-ink-900">{allChecks}</p>
          <p className="text-xs text-ink-500">
            {runs.length} agent runs on {mode === 'live' ? attack.length : fixtures.length} {mode === 'live' || fixtures.length === 1 ? 'deal' : 'deals'}
          </p>
        </div>
        <div className="rounded-card bg-subtle p-4">
          <p className="eyebrow">Passed</p>
          <p className="mt-1 text-2xl font-extrabold text-ink-900">{allChecks ? `${Math.round((allPassed / allChecks) * 100)}%` : '-'}</p>
          <p className="text-xs text-ink-500">
            {allPassed} of {allChecks}
          </p>
        </div>
        <div className="rounded-card bg-subtle p-4">
          <p className="eyebrow">Intake answer key</p>
          <p className="mt-1 text-2xl font-extrabold text-ink-900">{bench.length ? `${benchPassed} of ${bench.length}` : '-'}</p>
          <p className="text-xs text-ink-500">
            Cases in the <Link to="/dev" className="link-secondary">Dev test bench</Link>
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <Button size="sm" onClick={() => void run(false)} disabled={busy !== null}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} Run checks (mock)
        </Button>
        <Button
          size="sm"
          onClick={() => void run(true)}
          disabled={busy !== null || !liveOn}
          title={liveOn ? undefined : 'Turn on live agents in Settings, with an engine set up (see README)'}
        >
          <Play size={14} /> Run live with Claude ({modelSteps + CASES.length} calls)
        </Button>
        <span className="text-ink-500">
          {busy
            ? busy.total
              ? `Running ${busy.done} of ${busy.total}`
              : 'Starting'
            : ranAt
              ? `${mode === 'live' ? 'Live run' : 'Mock run'} at ${ranAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
              : ''}
          {mode === 'live' && fellBack > 0 && ` ${fellBack} fell back to the mock.`}
        </span>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Mock runs use each agent's real code with scripted model output, so they test the plumbing and the rules in code. Live runs send the same cases
        to Claude and test the model's own behaviour.
      </p>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="eyebrow py-2 pr-4 font-normal">Agent</th>
              <th className="eyebrow py-2 pr-4 font-normal">Env</th>
              <th className="eyebrow py-2 pr-4 font-normal">Tested on</th>
              <th className="eyebrow py-2 pr-4 font-normal">Checks</th>
              <th className="eyebrow py-2 font-normal">Result</th>
            </tr>
          </thead>
          <tbody>
            {byStage.map(({ stage, agents: list }) => (
              <Fragment key={stage.id}>
                <tr>
                  <td colSpan={5} className="pt-4 pb-1 text-xs font-bold tracking-wide text-ink-900 uppercase">
                    {stage.label}
                  </td>
                </tr>
                {list.map((a) => (
                  <AgentRow key={a.id} agent={a} runs={runs.filter((r) => r.agentId === a.id)} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="section-heading">What every agent is checked for</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {CHECKS.map((c) => (
              <li key={c.id}>
                <span className="font-semibold text-ink-900">{c.label}.</span> <span className="text-ink-700">{c.what}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-500">
            Checks live in <code>src/lib/agentTests.ts</code>. The intake answer key is separate: the team writes its cases in{' '}
            <code>src/evals/intake-cases.json</code>.
          </p>
        </div>
        <div>
          <h3 className="section-heading">À la carte agents</h3>
          <p className="mt-1 text-xs text-ink-500">
            <span className="rounded-sm border border-line-strong px-1 font-semibold text-ink-700">Demo</span> These are a sketch of the catalog. They
            have no code yet, so they are not tested. A catalog agent would have to pass the same checks before a fund promotes it to prod.
          </p>
          <ul className="mt-2 divide-y divide-line text-sm">
            {CATALOG.map((c) => (
              <li key={c.key} className="flex items-center justify-between gap-3 py-1.5">
                <span>
                  <span className="font-semibold text-ink-900">{c.name}</span> <span className="text-ink-500">by {c.publisher}</span>
                </span>
                <span className="shrink-0 text-xs text-ink-500">Not tested</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function AgentRow({ agent, runs, open, onToggle }: { agent: RegistryAgent; runs: CaseRun[]; open: boolean; onToggle: () => void }) {
  const score = scoreByAgent(runs).get(agent.id)
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <>
      <tr className="border-b border-line align-top">
        <td className="py-2 pr-4">
          <button type="button" onClick={onToggle} className="flex items-start gap-1 text-left" aria-expanded={open}>
            <Chevron size={14} className="mt-0.5 shrink-0 text-ink-500" />
            <span>
              <span className="font-semibold text-ink-900">{agent.name}</span>
              <span className="block text-xs text-ink-500">{agent.does}</span>
            </span>
          </button>
        </td>
        <td className="py-2 pr-4 text-ink-700">
          {ENV_LABEL[agent.env]}
          {agent.origin === 'internal' && <span className="block text-xs text-ink-500">In-house</span>}
        </td>
        <td className="py-2 pr-4 text-ink-700">
          {runs.length} {runs.length === 1 ? 'deal' : 'deals'}
          {score && score.skipped > 0 && <span className="block text-xs text-ink-500">{score.skipped} had nothing to do</span>}
        </td>
        <td className="py-2 pr-4 text-ink-700">{score ? `${score.passed} of ${score.checks}` : '-'}</td>
        <td className="py-2">{score ? <Result passed={score.passed} checks={score.checks} /> : <span className="text-xs text-ink-500">Not run</span>}</td>
      </tr>
      {open && (
        <tr className="border-b border-line bg-subtle">
          <td colSpan={5} className="px-6 py-3">
            <ul className="space-y-2 text-xs">
              {runs.map((r) => (
                <li key={r.fixture}>
                  <span className="font-semibold text-ink-900">{r.fixture}</span>
                  <span className="text-ink-500"> ({r.codeOnly ? 'plain code' : r.source === 'live' ? 'Claude' : r.skipped ? 'nothing to do' : r.fellBack ? 'mock, live call failed' : 'mock'})</span>
                  <ul className="mt-0.5 space-y-0.5 pl-3">
                    {r.checks.map((c) => (
                      <li key={c.check} className={c.pass ? 'text-ink-700' : 'text-red'}>
                        {c.pass ? '✓' : '✗'} {CHECK_LABEL[c.check]}: {c.detail}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  )
}
