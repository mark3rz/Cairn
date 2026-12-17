import { agentFor } from '../../data/agents'
import { stageDef } from '../../data/stages'
import type { AgentRun, DraftDoc } from '../../data/types'
import { hasLiveKey } from '../intake'
import { newId } from '../id'
import type { AgentInput } from './context'
import { mockAgent } from './mock'

const MOCK_DELAY_MS = 1400

/**
 * Runs the stage agent. Always resolves: a failed live run falls back to the mock and says so.
 * `steps` are the prod step agents for the stage, recorded on the run for the dev view.
 */
export async function runAgent(input: AgentInput, live: boolean, startedBy: string, steps: string[] = []): Promise<AgentRun> {
  const delay = new Promise((resolve) => window.setTimeout(resolve, MOCK_DELAY_MS))
  let source: AgentRun['source'] = 'mock'
  let note: string | null = live && !hasLiveKey() ? 'Live agents are on but no API key is set, so the mock ran.' : null
  let output = mockAgent(input)

  if (live && hasLiveKey()) {
    try {
      const { liveAgent } = await import('./live')
      const [result] = await Promise.all([liveAgent(input), delay])
      output = result
      source = 'live'
      if (input.stage === 'diligence') {
        // Data room files are filed as they are, never rewritten by the model.
        const filed: DraftDoc[] = input.company.dataRoom
          .filter((f) => f.slot)
          .map((f) => ({ slot: f.slot, name: f.name, content: f.content, fromDataRoom: true }))
        output = { ...output, drafts: [...filed, ...output.drafts] }
      }
    } catch (err) {
      console.warn(`${agentFor(input.stage).name} live run failed, using the mock`, err)
      note = 'The live run failed, so the mock ran instead.'
    }
  }
  if (source === 'mock') {
    await delay
    if (input.instructionsEdited || input.chatNotes.length) {
      note = [note, 'Mock run: your instructions and chat context are listed in each draft. Turn on live agents for Claude to act on them.']
        .filter(Boolean)
        .join(' ')
    }
  }

  // Keep only slots that belong to this stage.
  const slots = new Set(stageDef(input.stage).slots.map((s) => s.id))
  const drafts = output.drafts.map((d) => (d.slot && !slots.has(d.slot) ? { ...d, slot: null } : d))

  return {
    id: newId('run'),
    agentId: agentFor(input.stage).id,
    startedBy,
    at: new Date().toISOString(),
    source,
    note,
    summary: output.summary,
    findings: output.findings,
    drafts,
    nextSteps: output.nextSteps,
    steps,
    ...(output.proposedCheckUsd ? { proposedCheckUsd: output.proposedCheckUsd } : {}),
    status: 'proposed',
  }
}
