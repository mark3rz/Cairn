/*
 * Browser side of live agents. The page never holds an API key: it posts the prompt to the local Cairn server
 * (server/claudeProxy.ts), which calls Claude with the key or Claude Code login on the presenter's machine.
 */

export type Engine = 'api' | 'claude-code'

export interface ClaudeRequest {
  purpose: string
  system: string
  user: string
  maxTokens?: number
  effort?: 'low' | 'medium' | 'high'
  schema?: Record<string, unknown>
}

export interface ClaudeReply {
  engine: Engine
  text: string
  model: string
  stopReason: string | null
  inputTokens: number
  outputTokens: number
  ms: number
}

/** One real call, kept for the dev view's "exact text sent" panel. */
export interface CallRecord extends ClaudeReply {
  id: string
  at: string
  purpose: string
  system: string
  user: string
}

let engine: Engine | null = null
const listeners = new Set<(cb: CallRecord) => void>()

/** Asks the local server once at startup whether a live engine is set up. */
export async function loadLiveStatus(): Promise<void> {
  try {
    const res = await fetch('/api/claude/status')
    if (res.ok) engine = ((await res.json()) as { engine: Engine | null }).engine
  } catch {
    engine = null
  }
}

export function liveEngine(): Engine | null {
  return engine
}

export function hasLiveEngine(): boolean {
  return engine !== null
}

export function onClaudeCall(fn: (cb: CallRecord) => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const MAX_KEPT = 40_000

export async function askClaude(r: ClaudeRequest): Promise<ClaudeReply> {
  const res = await fetch('/api/claude', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) })
  const body = (await res.json()) as ClaudeReply & { error?: string }
  if (!res.ok) throw new Error(body.error ?? `Claude call failed (${res.status})`)
  const record: CallRecord = {
    ...body,
    id: `call_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    purpose: r.purpose,
    system: r.system.slice(0, MAX_KEPT),
    user: r.user.slice(0, MAX_KEPT),
    text: body.text.slice(0, MAX_KEPT),
  }
  listeners.forEach((fn) => fn(record))
  return body
}

/** Parses a JSON reply; throws if the model stopped early. */
export function parseJson<T>(reply: ClaudeReply): T {
  if (reply.stopReason && !['end_turn', 'stop_sequence'].includes(reply.stopReason)) throw new Error(`Stopped: ${reply.stopReason}`)
  const t = reply.text.trim()
  const start = t.indexOf('{')
  return JSON.parse(start > 0 ? t.slice(start, t.lastIndexOf('}') + 1) : t) as T
}

/** Rough token count for mock runs: about four characters per token. Shown as an estimate. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}
