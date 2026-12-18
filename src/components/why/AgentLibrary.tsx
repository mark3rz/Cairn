import { CATALOG, ENV_LABEL } from '../../data/agentRegistry'
import { STAGES } from '../../data/stages'
import { CHECKS } from '../../lib/agentTests'
import { STEP_IMPLS } from '../../lib/agents/steps'
import { useCairn } from '../../store/useCairn'

/** Last full run of the rule checks in src/lib/agentTests.ts. Not rerun on this page. */
const LAST_RUN = { date: 'Dec 18, 2026', agents: 22, checks: 556, passed: 556, mode: 'mock' }

/** The agents a fund can use, and the rule checks every one is held to before any performance test. */
export default function AgentLibrary() {
  const registry = useCairn((s) => s.registry)
  const agents = registry.filter((a) => a.role === 'step' && !a.retired && a.id in STEP_IMPLS)
  const byStage = STAGES.map((s) => ({ stage: s, list: agents.filter((a) => a.stage === s.id).sort((x, y) => x.order - y.order) })).filter((g) => g.list.length)

  return (
    <section className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <div>
        <h2 className="section-heading">The agent library</h2>
        <p className="mt-1 text-sm text-ink-700">
          {agents.length} step agents with code behind the seven stage agents. Each one is held to the same rule checks before any performance
          test.
        </p>
        <ul className="mt-3 space-y-3 text-sm">
          {byStage.map(({ stage, list }) => (
            <li key={stage.id}>
              <span className="text-xs font-bold tracking-wide text-ink-900 uppercase">{stage.label}</span>
              <span className="block text-ink-700">
                {list.map((a, i) => (
                  <span key={a.id}>
                    {i > 0 && ', '}
                    {a.name}
                    {a.env !== 'prod' && <span className="text-ink-500"> ({ENV_LABEL[a.env]})</span>}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="section-heading">Rule checks every agent passes</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {CHECKS.map((c) => (
              <li key={c.id}>
                <span className="font-semibold text-ink-900">{c.label}.</span> <span className="text-ink-700">{c.what}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-500">
            Last full run {LAST_RUN.date}, {LAST_RUN.mode}: {LAST_RUN.passed} of {LAST_RUN.checks} checks passed across {LAST_RUN.agents} agents.
            The checks live in <code>src/lib/agentTests.ts</code>.
          </p>
        </div>
        <div>
          <h3 className="section-heading">À la carte agents</h3>
          <p className="mt-1 text-xs text-ink-500">
            <span className="rounded-sm border border-line-strong px-1 font-semibold text-ink-700">Demo</span> A sketch of the catalog. These have
            no code yet, so they have not been tested.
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
