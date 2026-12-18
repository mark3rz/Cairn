import { agentFor } from '../../data/agents'
import { stageDef } from '../../data/stages'
import type { AgentRun, Finding, RegistryAgent, StepTrace } from '../../data/types'
import { estimateTokens, hasLiveEngine } from '../claude'
import { newId } from '../id'
import { clampCheck } from '../check'
import { mockReason } from '../intake'
import { hasBankDetails } from '../injection'
import { bankDetailSources, packetText, removedLines } from './context'
import type { AgentInput } from './context'
import { STEP_IMPLS, leadSummary } from './steps'
import type { StepContext, StepOutput } from './steps'

const MOCK_DELAY_MS = 900

/** Runs one step agent. Always resolves: a failed live call falls back to the mock and says so on the trace. */
export async function runStep(agent: RegistryAgent, ctx: StepContext, live: boolean): Promise<{ output: StepOutput; trace: StepTrace }> {
  const impl = STEP_IMPLS[agent.id]
  const started = Date.now()
  const base = { agentId: agent.id, name: agent.name }
  if (!impl) {
    const why = 'Demo agent: no code behind it yet, so it did not run.'
    return { output: { summary: why, findings: [], drafts: [], nextSteps: [], skipped: why }, trace: { ...base, source: 'skipped', inputTokens: 0, outputTokens: 0, estimated: false, ms: 0, summary: why, note: null } }
  }

  let note: string | null = null
  if (live && hasLiveEngine() && !impl.codeOnly) {
    try {
      const { liveStep } = await import('./live')
      const { output, reply } = await liveStep(agent, impl, ctx)
      return {
        output,
        trace: { ...base, source: 'live', inputTokens: reply.inputTokens, outputTokens: reply.outputTokens, estimated: false, ms: reply.ms, summary: output.summary, note: null },
      }
    } catch (err) {
      console.warn(`${agent.name} live run failed, using the mock`, err)
      note = `Live call failed (${err instanceof Error ? err.message : 'error'}), so the mock ran.`
    }
  }

  const output = impl.mock(ctx)
  const sent = impl.codeOnly ? 0 : estimateTokens(packetText(ctx.input)) + 400
  const received = impl.codeOnly ? 0 : estimateTokens(JSON.stringify({ s: output.summary, f: output.findings, d: output.drafts.filter((d) => !d.fromDataRoom) }))
  return {
    output,
    trace: {
      ...base,
      source: output.skipped ? 'skipped' : 'mock',
      inputTokens: output.skipped ? 0 : sent,
      outputTokens: output.skipped ? 0 : received,
      estimated: true,
      ms: Date.now() - started,
      summary: output.summary,
      note: [impl.codeOnly ? 'Plain code, no model needed.' : null, note, output.note ?? null].filter(Boolean).join(' ') || null,
    },
  }
}

/**
 * Runs the stage agent: its prod step agents in order, each seeing what the earlier steps found.
 * Always resolves. Only prod steps run here; test and dev steps run from the dev view.
 */
export interface RunProgress {
  /** Steps finished so far. */
  done: number
  total: number
  /** The step running now, or null when all are done. */
  current: string | null
}

export async function runAgent(
  input: AgentInput,
  live: boolean,
  startedBy: string,
  steps: RegistryAgent[] = [],
  onProgress?: (p: RunProgress) => void,
): Promise<AgentRun> {
  const delay = new Promise((resolve) => window.setTimeout(resolve, MOCK_DELAY_MS))
  const prior = new Map<string, StepOutput>()
  const trace: StepTrace[] = []
  for (const [i, step] of steps.entries()) {
    onProgress?.({ done: i, total: steps.length, current: step.name })
    const { output, trace: t } = await runStep(step, { input, prior }, live)
    prior.set(step.id, output)
    trace.push(t)
  }
  onProgress?.({ done: steps.length, total: steps.length, current: null })
  await delay

  const parts = [...prior.values()]
  const anyLive = trace.some((t) => t.source === 'live')
  const failed = trace.filter((t) => t.note?.startsWith('Live call failed')).length
  const notes: string[] = []
  if (!live || !hasLiveEngine()) notes.push(mockReason(live))
  const firstFail = trace.find((t) => t.note?.startsWith('Live call failed'))
  const why = firstFail?.note?.match(/^Live call failed \((.*)\), so the mock ran\./s)?.[1]
  if (failed) notes.push(`${failed} step${failed === 1 ? '' : 's'} fell back to the mock.${why ? ` Reason: ${why}` : ''}`)
  if (!anyLive && (input.instructionsEdited || input.chatNotes.length)) notes.push('Mock run: your instructions and chat context are listed in each draft. Turn on live agents for Claude to act on them.')
  if (!steps.length) notes.push('No prod step agents in this stage. Add or promote one in the dev view.')

  // Keep only slots that belong to this stage, and drop duplicate drafts for the same slot (last step wins).
  const slots = new Set(stageDef(input.stage).slots.map((s) => s.id))
  const drafts = parts.flatMap((p) => p.drafts).map((d) => (d.slot && !slots.has(d.slot) ? { ...d, slot: null } : d))
  const deduped = drafts.filter((d, i) => !d.slot || drafts.findLastIndex((x) => x.slot === d.slot) === i)
  const proposed = parts.map((p) => p.proposedCheckUsd).find((v) => v)
  const { check, clampNote } = clampCheck(proposed, input.fund)
  if (clampNote) notes.push(clampNote)

  return {
    id: newId('run'),
    agentId: agentFor(input.stage).id,
    startedBy,
    at: new Date().toISOString(),
    source: anyLive ? 'live' : 'mock',
    note: notes.join(' ') || null,
    summary: leadSummary(parts) || 'Nothing to do at this stage.',
    findings: [...safetyFindings(input, deduped), ...parts.flatMap((p) => p.findings)],
    drafts: deduped,
    nextSteps: [...new Set(parts.flatMap((p) => p.nextSteps))],
    steps: steps.map((s) => s.id),
    trace,
    ...(check ? { proposedCheckUsd: check } : {}),
    status: 'proposed',
  }
}

/** Flags added in code on every run: hidden instructions that were removed, and bank details to confirm by phone. */
function safetyFindings(input: AgentInput, drafts: AgentRun['drafts']): Finding[] {
  const out: Finding[] = removedLines(input).map(({ source, line }) => ({
    level: 'flag',
    text: `Hidden instruction removed. This line tried to instruct an AI, so Cairn removed it in code before any agent read it: "${line}"`,
    sources: [source],
  }))
  const sources = bankDetailSources(input)
  if (sources.length) {
    out.push({
      level: 'flag',
      text: 'The founder material mentions bank or wire details, or says an account changed. Treat them as unverified and confirm by phone with a contact you already know before any money moves.',
      sources,
    })
  }
  for (const d of drafts) {
    if (!d.fromDataRoom && hasBankDetails(d.content)) {
      out.push({ level: 'flag', text: `The draft ${d.name} contains bank or wire details. Confirm them by phone with a known contact before anyone uses them.`, sources: [d.name] })
    }
  }
  return out
}
