import Anthropic from '@anthropic-ai/sdk'
import { agentFor } from '../../data/agents'
import { stageDef } from '../../data/stages'
import type { Finding } from '../../data/types'
import { packetText } from './context'
import type { AgentInput } from './context'
import type { AgentOutput } from './mock'

/*
 * Live stage agent. Loaded only when live agents are on and VITE_ANTHROPIC_API_KEY is set in .env.local.
 * Reads one company's packet, returns drafts for a person to accept. It cannot send anything.
 */

const GUARDRAILS = `You work inside Cairn, a venture fund's deal-flow tool. You draft; a person reviews and approves.
Rules: use only the material provided for this one company; never mention any other company or deal.
Cite the file or slide for every finding. Do not invent numbers. You cannot send email or messages; if a
message would help, draft it as a document and mark it as a draft that has not been sent.`

function client(): Anthropic {
  return new Anthropic({
    apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY,
    // Local demo only: the key comes from .env.local on the presenter's machine and is never committed.
    dangerouslyAllowBrowser: true,
    timeout: 120_000,
    maxRetries: 1,
  })
}

export async function liveAgent(input: AgentInput): Promise<AgentOutput> {
  const agent = agentFor(input.stage)
  const slots = stageDef(input.stage).slots
  const schema = {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'findings', 'drafts', 'next_steps', 'proposed_check_usd'],
    properties: {
      summary: { type: 'string' },
      findings: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['level', 'text', 'sources'],
          properties: {
            level: { type: 'string', enum: ['flag', 'note'] },
            text: { type: 'string' },
            sources: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      drafts: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['slot', 'name', 'content'],
          properties: {
            slot: { anyOf: [{ type: 'string', enum: slots.map((s) => s.id) }, { type: 'null' }] },
            name: { type: 'string' },
            content: { type: 'string' },
          },
        },
      },
      next_steps: { type: 'array', items: { type: 'string' } },
      proposed_check_usd: { anyOf: [{ type: 'number' }, { type: 'null' }] },
    },
  }

  const task = [
    `You are the ${agent.name} for the ${stageDef(input.stage).label} stage.`,
    `Your instructions:\n${input.instructions}`,
    `Document slots you can fill (use the slot id, or null for an extra document): ${slots.map((s) => `${s.id} = ${s.label}`).join('; ')}.`,
    'Write each draft as Markdown. File names end in .md. Keep the summary to two sentences.',
    input.stage === 'diligence' ? 'Data room files are filed into slots separately; draft only new writing.' : '',
    input.stage === 'ic_review' ? 'Set proposed_check_usd to the check you propose; otherwise null.' : 'Set proposed_check_usd to null.',
  ]
    .filter(Boolean)
    .join('\n\n')

  const response = await client().beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: GUARDRAILS,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: `${task}\n\n=== COMPANY MATERIAL ===\n\n${packetText(input)}` }],
  })

  if (response.stop_reason !== 'end_turn') throw new Error(`Agent stopped: ${response.stop_reason}`)
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const out = JSON.parse(text) as {
    summary: string
    findings: Finding[]
    drafts: { slot: string | null; name: string; content: string }[]
    next_steps: string[]
    proposed_check_usd: number | null
  }
  return {
    summary: out.summary,
    findings: out.findings,
    drafts: out.drafts,
    nextSteps: out.next_steps,
    ...(out.proposed_check_usd ? { proposedCheckUsd: out.proposed_check_usd } : {}),
  }
}

/** Short reply in the company chat. Scoped to the same one-company packet. */
export async function liveChatReply(input: AgentInput, message: string): Promise<string> {
  const response = await client().beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: `${GUARDRAILS}\nYou are answering the deal team in this company's chat. Reply in at most four sentences.`,
    output_config: { effort: 'low' },
    messages: [{ role: 'user', content: `=== COMPANY MATERIAL ===\n\n${packetText(input)}\n\n=== TEAM MESSAGE ===\n${message}` }],
  })
  if (response.stop_reason !== 'end_turn') throw new Error(`Chat stopped: ${response.stop_reason}`)
  return response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim()
}
