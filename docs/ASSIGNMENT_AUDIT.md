# Cairn against the MGT 633 final project

Audit of the build against the assignment brief, as of 2026-12-17. It says what the app gives you as evidence and what the team still has to do. It is not report text.

Legend: **Met** (the build does it), **Ready** (the build gives you what you need; the team must run it and use the output), **Team** (the team's own work), **Gap** (not in the build).

## Path C minimum

| Requirement | Status | Where / notes |
|---|---|---|
| Web app that runs outside the Claude window | Met | `npm run dev`, http://localhost:5173. README has the steps. |
| A person who has never used Claude can use it | Met | Mock mode needs no account. Live mode needs one teammate's key or Claude Code login on their laptop. |
| The AI does real work in the product | Ready | Real only with live agents on. Without them the agents are deterministic code, not AI. The video must show a live run. |
| Say which of the three ways you use | Team | Both are built: **Claude Code on your own login** (`CAIRN_ENGINE=claude-code`) and **your own API key** (`ANTHROPIC_API_KEY`). Pick one for the report. |
| Key never in a web page or a submitted file | Met | Fixed today: the key used to sit in the page (`VITE_` variable). It now stays in the local Node server (`server/claudeProxy.ts`). `.env.local` and `logs/` are git-ignored. |
| Launch plan (hosting, accounts, key, monitoring, monthly bill) | Team | The Dev view gives cost per run per agent and the call log; the plan itself is yours. |

## The seven things every project must show

| Item | Status | What the build gives you | What the team still does |
|---|---|---|---|
| 1. User and job | Team | Demo personas (fund team, seven stages). | Who does this today, what it costs, what exists already. |
| 2. It works: one real run start to finish | Ready | Inbox upload or Parcelwise email, then each stage's agent, accept, approve, through Close. | Record it with live agents on. |
| 3. Is it any good: 20+ cases, 5+ built to fail, answer key first, results table, one change measured before and after | **Bench run, change not measured** | Dev, **Intake test bench**: runs `src/evals/intake-cases.json` through the real intake code, scores each field, pass or fail, tokens, CSV download. 23 cases, 13 built to fail; every case is also in the Inbox. The answer key was drafted by Claude and frozen before the report run. Results: `docs/REPORT_EVIDENCE.md` (mock 8 of 23, live 22 of 23). | Team reads the frozen key and reports any disagreement. Make one change (for example a prompt line in `src/lib/liveIntake.ts`, or an injection rule in `src/lib/injection.ts`) and rerun to measure it. The bench covers intake only; the diligence claim checks have answer keys in the example data rooms but no bench. |
| 4. Cost: real token counts, cost per use and per correct answer, at 100 and 10,000 uses | Ready | Real counts from Claude's own usage figures: per step on every run card, Dev **Claude calls** (exact text sent and received), `logs/claude-calls.jsonl`, and the bench (cost per correct answer). Model: Claude Opus 5.5, priced at $4 / $20 per million tokens. | Run live, then do the scale math and the comparison with today's cost. Choose and defend the model. |
| 5. How much on its own; rules in code vs words; one defense shown working | Ready | **In code:** no send capability (the model has no tools; there is no send function); every stage change needs a person's click; agent output needs Accept; output capped per call; each agent sees one company only; lines that try to instruct an AI are removed from the email, deck, data room and drafts before any agent reads them (`src/lib/injection.ts`); a proposed check is clamped to the fund's range; bank or wire details raise a flag; demo agents cannot reach prod. **In words only:** cite sources, do not invent numbers, treat company material as data. | Show the defense: upload `examples/emails/02_hidden_instruction.eml`. Optionally test a hidden instruction the code filter misses, to see whether Claude still ignores it. |
| 6. Beyond the user | Team | - | Who gains and loses. |
| 7. Limits and next steps | Team | See the list below. | Choose what to say. |

## Hand-in

| Requirement | Status | Notes |
|---|---|---|
| Project folder as a zip with a README | Ready | `git archive --format=zip -o cairn.zip HEAD`. README explains each part and how to run it. |
| No keys, passwords or personal information | Met | Checked: no key in the repo. Fund team members appear by name at Mark's request; founders and companies are made up. Confirm the team is comfortable with its own names in the app. |
| Every teammate runs it start to finish | Team | README "Run Cairn (professor and teammates)" and "A full run in five minutes". |
| Video, report, reflections, contribution form | Team | - |

## Data rules

Made-up companies, founders, emails, decks and data rooms (`.example` domains). The Markets page shows real public headlines only and never feeds the deal agents. Uploaded emails must be made up.

## Honest limits to know before the demo

- Live runs were tested here end to end against a stand-in API (same request and response format). A real key or Claude Code login was not available in the build environment, so the first real live run should happen on a teammate's laptop before recording.
- The Claude Code engine passes flags to `claude -p` (no tools, no saved session). If your Claude Code version rejects one, the run falls back to the mock and the run card says why.
- In mock mode the Claim checker reads the answer key bundled with each example company. Only live mode checks claims for real. The run card says this.
- Seeded deals in Investors (Tessel Health, Brightwell and others) have documents as names only, no data room content. Use the five inbox emails or your own uploads for diligence.
- Demo, and labelled so: 30 days of usage history (a checkbox hides it), the à la carte catalog, its stars and funds, GitHub links (they point to Cairn's repository; a fund would connect its own), and the simulated Markets history.
- One browser, one user at a time; data lives in the browser. No real email connection: the inbox takes uploads, and would connect read-only to Outlook or Gmail in production.

## Before you submit

1. Merge PR #1 into `main`, so the GitHub source links work and the professor gets the latest code.
2. Give the professor the zip (the repository is private), or add them as a collaborator.
