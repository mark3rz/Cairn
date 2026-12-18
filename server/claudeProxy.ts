import { spawn } from 'node:child_process'
import { appendFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import type { Plugin } from 'vite'

/*
 * Local Claude server. Runs inside `npm run dev` and `npm run preview`, on the presenter's own machine.
 * Two engines, picked in .env.local:
 * - api: your own API key in ANTHROPIC_API_KEY. Read here, in Node. It never reaches the web page.
 * - claude-code: CAIRN_ENGINE=claude-code runs `claude -p` on your own Claude Code login, with every tool turned off.
 *
 * Rules enforced in this code, not only in prompts:
 * - One fixed model, no tools: the model can only return text. Nothing can be sent anywhere.
 * - Output is capped at MAX_OUTPUT tokens per call.
 * - Every call is logged to logs/claude-calls.jsonl with the exact text sent and received and the token counts
 *   the API reported. The logs folder is git-ignored.
 */

export const MODEL = 'claude-opus-5-5'
const MAX_OUTPUT = 16_000
const EFFORTS = ['low', 'medium', 'high'] as const
type Effort = (typeof EFFORTS)[number]

export interface ClaudeRequest {
  /** What the call is for, e.g. "diligence.claims". Logged with the call. */
  purpose: string
  system: string
  user: string
  maxTokens?: number
  effort?: Effort
  /** Optional JSON schema; the reply is then JSON that matches it. */
  schema?: Record<string, unknown>
}

export type Engine = 'api' | 'claude-code'

export interface ClaudeReply {
  engine: Engine
  text: string
  model: string
  stopReason: string | null
  inputTokens: number
  outputTokens: number
  ms: number
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 2_000_000) reject(new Error('Request too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

async function log(logDir: string, r: ClaudeRequest, effort: Effort, reply: ClaudeReply) {
  await mkdir(logDir, { recursive: true })
  await appendFile(
    path.join(logDir, 'claude-calls.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), purpose: r.purpose, effort, system: r.system, user: r.user, ...reply }) + '\n',
  )
}

function effortOf(r: ClaudeRequest): Effort {
  return EFFORTS.includes(r.effort as Effort) ? (r.effort as Effort) : 'medium'
}

/**
 * The environment for `claude -p`, without API credentials, so Claude Code uses the person's own
 * Claude subscription login (Pro or Max) and is never billed to an API key that happens to be set in the shell.
 */
function subscriptionEnv(clean = false): NodeJS.ProcessEnv {
  const env = { ...process.env }
  delete env.ANTHROPIC_API_KEY
  delete env.ANTHROPIC_AUTH_TOKEN
  delete env.ANTHROPIC_BASE_URL
  // When `npm run dev` was started from inside Claude Code (or a shell that once ran it), the environment can
  // carry that session's own token and markers. A clean run drops them so `claude` reads the login on disk or in the Keychain.
  if (clean) {
    for (const key of Object.keys(env)) {
      if (key === 'CLAUDECODE' || key.startsWith('CLAUDE_CODE_') || key.startsWith('ANTHROPIC_')) delete env[key]
    }
  }
  return env
}

/** Checks once at startup that `claude` can be found, and says so in the terminal. */
function checkClaudeCode(): void {
  const windows = process.platform === 'win32'
  const child = spawn(windows ? 'claude.cmd' : 'claude', ['--version'], { shell: windows, windowsHide: true, env: subscriptionEnv() })
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.on('error', () =>
    console.log('  Cairn: CAIRN_ENGINE=claude-code is set, but the `claude` command was not found. Install Claude Code, run `claude` once to sign in, then restart npm run dev.'),
  )
  child.on('close', (code) => {
    if (code === 0) console.log(`  Cairn: found Claude Code ${out.trim()}. Live runs use your Claude subscription login.`)
  })
}

/** The JSON result of `claude -p --output-format json`, even if a warning line was printed before it. */
function parseCliJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    const line = raw.split('\n').reverse().find((l) => l.trim().startsWith('{'))
    if (line) {
      try {
        return JSON.parse(line)
      } catch {
        /* fall through */
      }
    }
    throw new Error(`Claude Code returned something Cairn could not read: ${raw.trim().slice(0, 300)}`)
  }
}

/** Runs one prompt through `claude -p` on the user's own Claude Code login. No tools, no session saved. */
async function callClaudeCode(r: ClaudeRequest, logDir: string): Promise<ClaudeReply> {
  const effort = effortOf(r)
  const started = Date.now()
  // An empty folder, so no project CLAUDE.md or settings leak into the prompt.
  const cwd = await mkdtemp(path.join(os.tmpdir(), 'cairn-'))
  // The system prompt goes in a file and the company material goes on stdin, so no long or multi-line text
  // is passed as a command-line argument. Windows runs claude.cmd through cmd.exe, which cannot carry
  // line breaks or quotes in arguments reliably, so there the JSON schema joins the prompt file too.
  const windows = process.platform === 'win32'
  const schemaInPrompt = windows && r.schema
  const systemFile = path.join(cwd, 'system.txt')
  await writeFile(
    systemFile,
    schemaInPrompt ? `${r.system}\n\nReply with only one JSON object, no other text, that matches this JSON Schema:\n${JSON.stringify(r.schema)}` : r.system,
  )
  const args = ['-p', '--output-format', 'json', '--model', MODEL, '--system-prompt-file', windows ? `"${systemFile}"` : systemFile, '--tools', windows ? '""' : '', '--strict-mcp-config', '--no-session-persistence', '--effort', effort]
  if (r.schema && !schemaInPrompt) args.push('--json-schema', JSON.stringify(r.schema))
  const runCli = (clean: boolean) => new Promise<string>((resolve, reject) => {
    const child = spawn(windows ? 'claude.cmd' : 'claude', args, { cwd, shell: windows, windowsHide: true, env: subscriptionEnv(clean) })
    let out = ''
    let err = ''
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      child.kill()
    }, 300_000)
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', (e) => reject(new Error(`Could not start claude: ${e.message}. Is Claude Code installed and signed in?`)))
    child.on('close', () => {
      clearTimeout(timer)
      if (timedOut) reject(new Error('Claude Code took more than 5 minutes, so Cairn stopped it'))
      else if (out.trim()) resolve(out)
      else if (/unknown option/i.test(err)) reject(new Error(`Your Claude Code is too old for Cairn (${err.trim()}). Run: claude update`))
      else reject(new Error(err.trim() || 'claude returned nothing'))
    })
    child.stdin.end(r.user)
  })
  type CliResult = {
    is_error?: boolean
    subtype?: string
    result?: string
    structured_output?: unknown
    stop_reason?: string | null
    usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }
  }
  const authError = (r: CliResult) => Boolean(r.is_error && /401|authenticat|oauth|invalid api key/i.test(r.result ?? ''))
  let res: CliResult
  try {
    res = parseCliJson(await runCli(false)) as CliResult
    // A sign-in error can come from a stale token inherited from the shell. Try once more with a clean environment.
    if (authError(res)) {
      console.warn('[cairn] Claude Code sign-in error; retrying without inherited Claude Code session variables')
      res = parseCliJson(await runCli(true)) as CliResult
    }
  } finally {
    await rm(cwd, { recursive: true, force: true }).catch(() => undefined)
  }
  if (res.is_error) {
    const msg = res.result || 'no message'
    const signIn = /401|authenticat|oauth|log ?in|sign ?in|invalid api key/i.test(msg)
      ? ' Claude Code could not sign in. Check that `claude -p "say hi"` works in the Terminal where you start npm run dev, and start npm run dev from a plain Terminal, not from inside Claude Code.'
      : ''
    throw new Error(`Claude Code reported an error${res.subtype ? ` (${res.subtype})` : ''}: ${msg}.${signIn}`)
  }
  const u = res.usage ?? {}
  const reply: ClaudeReply = {
    engine: 'claude-code',
    text: res.structured_output !== undefined ? JSON.stringify(res.structured_output) : (res.result ?? ''),
    model: MODEL,
    // Claude Code returns structured output through its own tool, so its stop reason can read tool_use. Only a cut-off matters here.
    stopReason: res.stop_reason === 'max_tokens' || res.stop_reason === 'refusal' ? res.stop_reason : 'end_turn',
    inputTokens: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
    outputTokens: u.output_tokens ?? 0,
    ms: Date.now() - started,
  }
  await log(logDir, r, effort, reply)
  return reply
}

export async function callClaude(apiKey: string, r: ClaudeRequest, logDir: string): Promise<ClaudeReply> {
  const client = new Anthropic({ apiKey, timeout: 180_000, maxRetries: 1 })
  const effort = effortOf(r)
  const started = Date.now()
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: Math.min(r.maxTokens ?? 8000, MAX_OUTPUT),
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: r.system,
    output_config: r.schema ? { effort, format: { type: 'json_schema', schema: r.schema } } : { effort },
    messages: [{ role: 'user', content: r.user }],
  })
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const reply: ClaudeReply = {
    engine: 'api',
    text,
    model: response.model,
    stopReason: response.stop_reason,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    ms: Date.now() - started,
  }
  await log(logDir, r, effort, reply)
  return reply
}

function middleware(engine: Engine | null, apiKey: string | undefined, logDir: string) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url === '/api/claude/status' && req.method === 'GET') return send(res, 200, { live: Boolean(engine), engine, model: MODEL })
    if (req.url !== '/api/claude' || req.method !== 'POST') return next()
    if (!engine) return send(res, 503, { error: 'No engine: set ANTHROPIC_API_KEY or CAIRN_ENGINE=claude-code in .env.local' })
    try {
      const body = JSON.parse(await readBody(req)) as ClaudeRequest
      if (typeof body.system !== 'string' || typeof body.user !== 'string') return send(res, 400, { error: 'system and user are required' })
      send(res, 200, engine === 'api' && apiKey ? await callClaude(apiKey, body, logDir) : await callClaudeCode(body, logDir))
    } catch (err) {
      console.warn('[cairn] Claude call failed:', err instanceof Error ? err.message : err)
      send(res, 502, { error: err instanceof Error ? err.message : 'Claude call failed' })
    }
  }
}

/** CAIRN_ENGINE=claude-code picks Claude Code; otherwise an API key picks the API; otherwise live agents stay off. */
export function pickEngine(env: Record<string, string | undefined>): Engine | null {
  if (env.CAIRN_ENGINE === 'claude-code') return 'claude-code'
  if (env.ANTHROPIC_API_KEY) return 'api'
  return null
}

export function claudeProxy(env: Record<string, string | undefined>, root: string): Plugin {
  const logDir = path.join(root, 'logs')
  const engine = pickEngine(env)
  const handler = middleware(engine, env.ANTHROPIC_API_KEY, logDir)
  return {
    name: 'cairn-claude-proxy',
    configureServer(server) {
      server.middlewares.use(handler)
      if (engine === 'claude-code') checkClaudeCode()
      server.httpServer?.once('listening', () =>
        console.log(`  Cairn live agents: ${engine ? `on (${engine === 'api' ? 'API key' : 'Claude Code login'}), turn on in Settings` : 'off (mock agents). See README to turn on.'}`),
      )
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
