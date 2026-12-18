/*
 * Runs the intake test bench from the command line, with the same code as Dev, Intake test bench.
 *   node scripts/bench.mjs mock
 *   node scripts/bench.mjs live     (needs an engine in .env.local)
 * An optional third word names the output files, so a rerun keeps the earlier ones: node scripts/bench.mjs live live-after
 * Writes report.local/intake-<name>.csv and a JSON file with the filter result for each case.
 * The report.local folder is git-ignored, so results stay on this computer.
 * Cases run one at a time. Live calls also land in logs/claude-calls.jsonl.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const mode = process.argv[2]
const name = process.argv[3] ?? mode
if ((mode !== 'mock' && mode !== 'live') || !/^[\w-]+$/.test(name)) {
  console.error('Usage: node scripts/bench.mjs mock|live [name]')
  process.exit(1)
}

const server = await createServer({ server: { port: 5199, host: '127.0.0.1' }, logLevel: 'warn' })
await server.listen()
const base = `http://127.0.0.1:${server.config.server.port}`
// The bench code is browser code: give it a window and resolve its relative fetches to the local server.
globalThis.window = globalThis
const realFetch = globalThis.fetch
globalThis.fetch = (url, init) => realFetch(typeof url === 'string' && url.startsWith('/') ? base + url : url, init)

try {
  const claude = await server.ssrLoadModule('/src/lib/claude.ts')
  const bench = await server.ssrLoadModule('/src/lib/evalBench.ts')
  const filter = await server.ssrLoadModule('/src/lib/injection.ts')
  await claude.loadLiveStatus()
  if (mode === 'live' && !claude.hasLiveEngine()) throw new Error('No live engine in .env.local')
  const calls = []
  claude.onClaudeCall((c) => calls.push(c))

  const startedAt = new Date().toISOString()
  const results = []
  const detail = []
  for (const c of bench.CASES) {
    const before = calls.length
    const r = await bench.runCase(c, mode === 'live')
    results.push(r)
    const call = calls[before]
    const q = filter.quarantine(c.email)
    detail.push({
      id: c.id,
      pass: r.pass,
      source: r.source,
      fellBack: mode === 'live' ? r.fellBack : null,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      ms: call?.ms ?? null,
      removed: q.removed,
      bankFlag: filter.hasBankDetails(c.email),
      reply: call ? JSON.parse(call.text) : null,
    })
    const failed = r.fields.filter((f) => !f.pass).map((f) => `${f.field}: expected ${f.expected}, got ${f.got}`)
    console.log(`${r.pass ? 'PASS' : 'FAIL'} ${c.id} [${r.source}] ${r.inputTokens}/${r.outputTokens} ${failed.join('; ')}${mode === 'live' && r.fellBack ? ` (${r.fellBack})` : ''}`)
  }
  const summary = bench.summarize(results)
  await mkdir('report.local', { recursive: true })
  await writeFile(`report.local/intake-${name}.csv`, bench.toCsv(results) + '\n')
  await writeFile(
    `report.local/intake-${name}.json`,
    JSON.stringify({ mode, engine: mode === 'live' ? claude.liveEngine() : 'mock', startedAt, endedAt: new Date().toISOString(), summary, cases: detail }, null, 2) + '\n',
  )
  console.log(JSON.stringify(summary))
} finally {
  await server.close()
}
process.exit(0)
