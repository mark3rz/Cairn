# Cairn: Source of Truth

Last updated: 2027-01-01
Owner: Mark Dillemuth and team
Status: Layers 1 to 6 done. Phase 2 (stage agents, reserves, markets) built

This is the canonical record for Cairn. When anything conflicts with it (a prompt, a chat, a README), this file wins. Update it whenever a decision or the build status changes.

---

## 1. Purpose

Cairn is a deal-flow CRM for a venture fund. A pitch arrives by email with a deck. Cairn recognizes it, creates a company, assigns a vertical and owner, and runs it through seven stages. Each stage holds its documents, a summary of findings, next steps, and an approve button. A human approves every move.

It is a class prototype for Topics in Advanced Management (Yale SOM), built in one day with fake data.

**Vision (phase 2, set by Mark on 2026-12-17): "the human is just the API between agents."** Every stage has an agent the user can launch. The agent reads the company's material and drafts that stage's work; the human reviews, edits, adds context, and approves the hand-off to the next stage's agent. A company chat lets the user add context about the company and change what each agent does.

**Why this and not the original idea.** The first concept was an AI agent reading email, calendar, transcripts, and CRM to brief a VC each morning, flag mismatched numbers, and draft emails. The professor liked it but advised starting with one fictional deal and keeping the build from crowding out the design thinking. We simplified to a Jira-style deal board. The agent ideas are kept as next steps (section 10).

## 2. Principles

1. Human approves every stage change. Automation only proposes.
2. Every step leaves a paper trail: who approved, when, which documents.
3. Time is always visible: days in process and days in stage.
4. Simple and fast. Fewer, better screens.
5. The tool cannot send anything. This is enforced by having no send capability at all.

## 3. Scope

**In scope**
- Inbox (mocked intake), Investors (the deal board), Company page, Fund view, Settings menu.
- Seed data: one inbound pitch email and deck, six active companies, two passed, one portfolio.
- Upload as metadata only (no real file storage).
- Optional live intake toggle, off by default, falls back to the mock.
- Phase 2: one agent per stage (section 5a), a company chat for context and agent instructions, an example inbox of several pitch emails each with a fake deck you can open, and example data rooms with planted mismatches.
- Phase 2: suggested follow-on reserves per deal and in total, from editable reserve ratios by entry round. Fund size (up to $10B), check range, and each deal's round (Seed to Pre-IPO) are editable.
- Phase 2: a Markets page that tracks 18 emerging markets (topics, each tied to a fund vertical or "outside our verticals") by daily Hacker News stories and comments, flags spikes and rising trends, and calls out flagged markets that no deal on the board covers. Headlines come from Firecrawl news search. The data is a bundled snapshot, rebuilt only by hand with `npm run markets:refresh`.
- Phase 3: a Dev view (`/dev`) of every agent behind the seven stage agents. Each stage agent is a lead that runs a pipeline of step agents (Diligence runs six). Agents live in prod, test or dev; the map shows them by stage and env, with runs, kept rate, thumbs up rate, tokens, cost per run, connectors and a health flag. An à la carte catalog of agents, ranked by stars across funds, can be dragged onto a stage (it lands in dev) and promoted to test, then prod. Investors rate a run on the board (thumbs, comment, idea for a new agent); the dev team replies, links feedback to an agent, and the reply and status show back on the board. GitHub is linked through source links and pre-filled issues a person submits.
- Phase 4 (hand-off for MGT 633, Path C): step agents are real code with a mock and a live prompt each; live calls go through a local server so no key reaches the page; email upload in the Inbox; a hidden-instruction filter; an intake test bench with an answer key; a log of every real Claude call with its text and token counts.

**Out of scope (do not build)**
- Real email, calendar, CRM, or data room connections. (Data rooms are fictional files bundled with the app.)
- Login, roles, permissions.
- Real file storage or document parsing.
- Sending anything. Agents may draft a data request or follow-up as a document; there is still no send capability.
- Reference outreach.
- Agents that act without a click. Agents only run when a person clicks Run, and their output only enters a stage when a person clicks Accept.
- Mobile layout beyond not breaking.
- Web traffic data (Similarweb and the like) and full article text on the Markets page. Headlines, sources, dates and links only.

## 4. Fund and people (fictional)

- Fund: **Alder Peak Ventures**, $100M, vintage 2026, typical check $1M to $3M. All editable in Fund settings (size up to $10B).
- Reserve ratios by entry round (follow-on dollars per initial dollar): Seed 1.5, Series A 1.0, Series B 0.75, Series C 0.5, Growth 0.25, Pre-IPO 0.1. Editable.
- Suggested reserve for a deal = proposed check (active) or deployed amount (portfolio) times the ratio for its round. Passed deals reserve nothing.
- People: Mark Dillemuth (Partner, default user), Priya Raman (Partner), Daniel Okafor (Partner), Emily Judge (Associate), Mariajosé Pineda González (Associate), Tom Becker (Analyst). Mark, Emily and Mariajosé are the team's real names, at Mark's request; everyone else, every founder and every company stays fictional.
- Email domains use `.example`.

## 5. The seven stages (canonical)

| # | Stage id | Label | Purpose | Required document slots | Approve button | SLA amber / red (days) |
|---|---|---|---|---|---|---|
| 1 | inbound | Inbound | Confirm it is a real pitch and route it | Pitch email, Pitch deck | Confirm and assign | 2 / 4 |
| 2 | screen | Screen | Quick fit check against thesis | One-page summary, Thesis fit checklist | Approve first call | 5 / 10 |
| 3 | first_call | First call | Meet the founder | Call notes or transcript, Founder background | Approve deep dive | 7 / 14 |
| 4 | diligence | Diligence | Verify the story | Financials, Cap table, Customer references, Market and tech notes | Send to IC | 21 / 35 |
| 5 | ic_review | IC review | Partners decide | IC memo, Proposed terms | Record IC approval | 7 / 14 |
| 6 | term_sheet | Term sheet | Negotiate and sign | Term sheet draft, Signed term sheet | Mark term sheet signed | 10 / 21 |
| 7 | close | Close | Legal docs and funds out | Final legal docs, Wire confirmation | Mark closed and deployed | 14 / 28 |

End states outside the board: **Passed** (with reason: Market, Team, Valuation, Fit, Timing, Other) and **Portfolio**.

**Stage rules**
- Approve is disabled until every required slot has at least one document. A tooltip lists what is missing.
- Approving records `{by, at, note?}`, sets the next stage's `stageEnteredAt`, and advances `currentStage` by one.
- Approving Close sets status to portfolio and `deployedUsd = checkUsd`.
- Pass is available at every stage and requires a reason.
- Move back one stage is allowed for the owner, with confirm and a note.
- Past stages open read-only. Future stages are not clickable.

## 5a. Stage agents (phase 2)

Every agent: reads only this company's email, deck, data room, accepted documents, and the company chat; drafts documents into its stage's slots; lists findings with their sources; proposes next steps. Output enters the stage only when a person clicks Accept. Agents run on a deterministic mock by default and call Claude when live mode is on and a key is set, falling back to the mock on any failure.

| Stage | Agent | Reads | Drafts |
|---|---|---|---|
| Inbound | Intake agent | Email, deck | Classification, company fields, owner and vertical (in the Inbox) |
| Screen | Thesis fit agent | Deck, email, fund thesis | One-page summary, Thesis fit checklist |
| First call | Call agent | Deck, founder bio, call transcript if shared | Founder background, call notes from the transcript, or call prep questions |
| Diligence | Diligence agent | Data room, deck | Files the data room into Financials, Cap table, Customer references; drafts Market and tech notes; flags every claim that does not match its source; drafts a data request (not sent) |
| IC review | Memo agent | Accepted documents and findings from earlier stages | IC memo, Proposed terms |
| Term sheet | Terms agent | Proposed terms | Term sheet draft; checks it against proposed terms. Signed copy is uploaded by a person |
| Close | Closing agent | Term sheet, check size | Closing checklist; checks wire amount against the check. Legal docs and wire confirmation are uploaded by a person |

Phase 3: behind each stage agent is a pipeline of step agents, defined in `src/data/agentRegistry.ts`. A run records which prod steps it used. Investors only ever see the one stage agent; the Dev view shows the steps, their env (prod, test, dev), usage, cost and feedback. Only prod steps run for investors.

Phase 4: step agents live in `src/lib/agents/steps.ts`. Each has a deterministic mock and its own live prompt; a few are plain code in both modes (data room filer, reserve calculator, wire checker). The lead runs its prod steps in order, each seeing earlier steps' output, and joins their summaries. Every run records a trace per step: engine, tokens (measured from Claude's usage when live, estimated for the mock), time. Catalog agents have no code: they can sit in dev but cannot run or be promoted.

## 6. Data model

Source of truth for types is `src/data/types.ts`. Summary:

- **Company**: id, name, oneLiner, vertical, ownerId, founderName, founderEmail, monogramColor, receivedAt, currentStage, stageEnteredAt, status (active, passed, portfolio), passReason, askUsd, valuationUsd, checkUsd, deployedUsd, stages (record per stage), activity log.
- **StageRecord**: summary, nextSteps, documents, approval, enteredAt.
- **DocumentItem**: id, name, type, requiredSlot, uploadedBy, uploadedAt, sizeKb. Metadata only.
- **NextStep**: id, text, ownerId, due, done.
- **Verticals**: Fintech, Health, Climate, AI Infra, Consumer, Industrial.
- Phase 2 additions: **Company** gains deck, dataRoom, chat, agentInstructions. **StageRecord** gains agentRuns. **DocumentItem** gains optional content and source (upload, intake, agent, data room) so drafted documents can be read in the app. **InboundEmail** is now a list, each with an optional deck and a status (new, created, archived). **Company** gains round (Seed, Series A, Series B, Series C, Growth, Pre-IPO). A store-level **FundConfig** holds name, size, vintage, check range and reserve ratios.
- Phase 3 additions: **AgentRun** gains steps. Store-level **RegistryAgent** (id, name, stage, role lead or step, env prod/test/dev, origin cairn/internal/catalog, version, tokens in and out, connectors, replaces, retired), **AgentFeedback** (run, company, rating, comment, idea, status new/in_dev/shipped/declined, dev reply, linked agent), **AgentChange** (prod change log), demo **agentHistory** (30 days of runs per agent) and starred catalog keys. Store version 3; older saved data resets to the seed.
- Phase 4 additions: **AgentRun** gains trace (StepTrace per step). Store gains callLog (last 30 real Claude calls with exact text and tokens) and testRuns (step agents run from the dev view). Uploaded emails are InboundEmail items with a rule-based mock proposal. Store version 4.

Changing this model requires a decision log entry.

## 7. Screens

- **Investors** (`/`, formerly Board; the second tab after Inbox): one row per company. Columns: company, owner, days in process, seven stage cells. Current stage is an orange pill with "Day N in stage". Day text turns amber then red past SLA. Filters: vertical, owner, status. Search. Sort: newest, longest in process, longest in stage.
- **Company** (`/company/:id`): header with monogram, key numbers. Stage bar of seven stones (completed black with check, current orange and larger, future outlined). Stage panel with Documents (required checklist plus file list and upload), Summary, Next steps, Approval. Collapsible activity log.
- **Fund** (`/fund`): five tiles (Active deals, Capital deployed vs fund size, Capital in play, Average days per stage, Pass rate), a funnel chart, a passes-by-reason chart, a table by vertical.
- **Inbox** (`/inbox`): email on the left, extracted fields on the right. "Process with Cairn" runs the mocked intake with a short animation. User edits fields, then "Approve and create deal".
- **Markets** (`/markets`): "Markets we may be missing" (flagged, no matching deal) and "Moving in markets we cover" (flagged, with a matching deal); a detail chart of daily mentions with the 7-day average and spike days marked, the deals that match, and the vertical's headlines; a grid of all topics as sparklines. A banner and shading mark simulated history.
- **Signals**: a spike is a day in the last 7 that is at least twice its trailing 28-day mean and three deviations above it (and at least 5 mentions). Rising is the last 28 days at 1.3x or more of the 28 before. A topic is covered when an active or portfolio deal's name or one-liner contains one of its keywords. Topics live in `src/data/market-topics.json`.
- Phase 2 additions: the board gains a Reserve column and a total; the company page gains the stage agent panel, a company chat, the deck and data room, round, and suggested reserve; documents with content open in a viewer; the inbox lists five emails; the fund view gains a reserves tile and Fund settings.
- **Dev** (`/dev`): tiles (investor runs, output kept, prod cost, poor returns, new feedback); an agent network map with seven stage columns, lead then steps, env filter and a drop zone per stage; a reliability and load table, worst first; the à la carte catalog; the investor feedback inbox with Respond and GitHub issue links; the prod change log. Clicking an agent opens a drawer with stats, a daily runs chart, its feedback, GitHub source, and Promote, Back, Retire. `?agent=` opens one directly (the board links there).
- **Board side of the feedback loop**: the stage agent panel shows how many steps run and the cost per run, asks for feedback on the latest decided run, lists "What changed" (prod changes for that stage) and "Your feedback" with its status and the dev reply.
- Phase 4: Inbox gains **Add email** (upload .eml or .txt, or paste) and a demo banner (production would connect read-only to Outlook or Gmail); intake shows a red flag when lines aimed at an AI were removed. Run cards list each step agent with tokens. The dev view gains a demo-history checkbox, measured-versus-estimated tokens, "Try it on a deal" for any step agent, the **Intake test bench**, **Claude calls**, and a GitHub (demo) note; the catalog and GitHub links are labelled demo.
- **How to use** (`/how-to`): the recorded demo video (`public/how-to/cairn-demo.mp4`, about 3:20), what it covers, and steps to try it yourself.
- **Why Cairn?** (`/why`): six cards on the deal-flow value (with live counts), then an emphasized **example performance study** (`src/data/performanceStudy.ts`): market sizing by a Cairn agent vs plain Claude vs an analyst, with real published reference figures, six measures, a results table marked illustrative, and the protocol a real study would follow. Below it, the agent library by stage, the rule checks every agent passes with the date of the last full run (not rerun on the page), and the à la carte catalog marked Demo. A positioning line from `src/data/whyCairn.ts` shows once the team fills it in.
- **Settings menu**: reset demo data, toggle live agents (intake, stage agents, chat replies), switch current user.

## 8. Design system (canonical)

Mostly white, bold black type, one orange accent.

```css
:root {
  --bg: #FFFFFF;
  --bg-subtle: #FAFAFA;
  --border: #E7E7E7;
  --border-strong: #CFCFCF;

  --ink-900: #0A0A0A;   /* headings, primary links */
  --ink-700: #2B2B2B;   /* body, secondary links */
  --ink-500: #5C5C5C;   /* metadata, tertiary links */
  --ink-400: #8A8A8A;   /* placeholders, disabled */

  --orange: #F26625;
  --orange-600: #D9541A; /* hover */
  --orange-100: #FDE9DE; /* soft fill, current stage halo */

  --amber: #B7791F;
  --red: #C53030;
  --green: #1F7A4D;

  --radius: 6px;
  --shadow: 0 1px 2px rgba(10,10,10,0.06);
}
```

- Font: Inter. Titles and company names weight 800, letter spacing -0.02em. Section headings 700. Body 400 to 500. Tabular numbers everywhere.
- Link hierarchy by shade: primary `--ink-900` bold, secondary `--ink-700` semibold, tertiary `--ink-500` medium. Orange underline on hover. Never blue.
- Orange only for: logo mark, current stage stone and pill, primary button, focus rings, hover underlines. Max three orange elements per screen.
- Buttons: primary solid orange with white bold text; secondary white with 1px black border and black bold text; Pass is text-only gray with red hover.
- Cards: white, 1px border, 6px radius, minimal shadow.
- Monogram tiles: soft tint fill (peach, sand, sage, sky, lilac, stone), 2-letter bold initials in `--ink-900`.
- Logo: three stacked rounded stones in `--ink-900`, top stone orange, wordmark "Cairn" weight 800. Inline SVG.
- Stage stones: 20px; current 26px with `--orange-100` halo; connecting line black for completed segments, `--border` for the rest.
- Layout: max width 1280px, top bar 56px, no sidebar, text nav links in this order: Inbox, Investors, Fund, Markets, Dev, Why Cairn?, How to use.

## 9. Seed data (canonical)

**Inbound email (unprocessed)**
- From Aisha Karim, aisha@parcelwise.example, to deals@alderpeak.example
- Subject: Parcelwise: AI routing for last-mile delivery fleets (Seed, raising $3M)
- Attachment: Parcelwise_Seed_Deck.pdf (14 pages, 2.1 MB)
- Claims: 9 fleet customers live, $410K ARR, 23 percent fewer failed first-attempt deliveries, raising $3M at $14M post-money, intro via Leo Marsh.
- Mocked intake output: Pitch, confidence 0.97; vertical Industrial; owner Mark Dillemuth; each with a one-line reason.
- The inbox now holds five emails (`src/data/examples.ts`): Parcelwise (Industrial, Seed), Tidewater Analytics (Climate, Seed), Copperline (Fintech, Seed), Halcyon Evals (AI Infra, Series A), each with a deck and a data room with planted mismatches, plus one non-pitch (a conference sponsorship ask) to archive.
- Below those, the inbox holds the 23 intake test bench cases from `src/evals/intake-cases.json` (`src/lib/benchInbox.ts`), each tagged "Test case" with its id. They arrive like uploaded email: no deck, rule-based mock. The answer key is never shown in the inbox.

**Existing companies (all fictional)**

| Company | Vertical | Stage | Ask | Notes |
|---|---|---|---|---|
| Tessel Health | Health | Diligence | $5M | Past amber SLA, shows timing color |
| Brightwell Energy | Climate | IC review | $4M | Proposed check $2.5M |
| Lattice Pay | Fintech | First call | $2M | |
| Orchard Foods | Consumer | Screen | $1.5M | |
| Northgrid AI | AI Infra | Term sheet | $6M | Check $3M, valuation $28M |
| Fieldnote | Industrial | Close (approved) | $3M | Deployed $2M |

Plus two passed deals (Market, Valuation) and one earlier portfolio company ($1.5M deployed). Demo total deployed: $3.5M of $100M. Fill in the current stage panel fully, earlier stages minimally, and leave future stages empty.

## 10. Next steps (mention on the final slide, do not build)

- Connect a real inbox, calendar, and data room.
- Cross-check numbers across deck, emails, and transcripts, flag mismatches with sources. Score both false flags and missed ones.
- Drafted data requests and follow-ups that a human reviews and sends outside Cairn.
- Web traffic and app download data per vertical on the Markets page.
- Role-based permissions and audit export.
- Confidentiality testing across deals: a draft for one founder must never mention another company.

**Issues beyond the user to discuss in the writeup**
- Founder reaction: would founders accept an AI combing every call for inconsistencies?
- Bias: founders less fluent in English could be flagged more often for honest wording differences. Editing tools used by those founders could change this further.
- Landscape: Affinity, AI note-takers, and email assistants exist. Cross-source fact checking is the gap to test.
- Economics: interview an associate or analyst for what a diligence week costs today, then estimate Cairn's running cost across a fund.

## 11. Build status

Build in order. Do not start a layer until the previous one passes its checks.

- [x] **Layer 1: Foundation.** Vite, Tailwind, tokens, Inter, router, top bar and logo, store with seed and persistence, reset.
  Check: app loads, nav works, state survives refresh, reset restores seed.
- [x] **Layer 2: Board.** Table, monograms, SLA colors, filters, search, sort.
  Check: nine seed deals show, filters work, day counts correct.
- [x] **Layer 3: Company page.** Header, stage bar, stage panel, upload, approval gating, read-only past stages, activity log.
  Check: approve enables only when slots are filled; approving moves the deal and updates the board.
- [x] **Layer 4: Inbox and intake.** Email view, mocked processing, editable fields, create deal.
  Check: running intake creates Parcelwise at Inbound with day 0 and routes to its page.
- [x] **Layer 5: Fund view.** Tiles and two charts computed from the store.
  Check: numbers update when a deal closes or is passed.
- [x] **Layer 6: Polish.** Empty states, hover and focus, orange audit, confirm dialogs, 1024px sanity, page titles.
  Check: full demo path runs with no errors; `npm run build` and `npm run lint` pass.
- [x] **Phase 2: Agents.** Seven stage agents (mock by default, Claude when live), editable instructions per company, accept or discard, run history, company chat, deck and data room viewers, five example emails.
  Check: Parcelwise runs from email through Screen with the intake and thesis fit agents; accepting files drafts into slots and enables approve.
- [x] **Phase 2: Reserves and fund settings.** Round per deal, reserve ratios, Reserve column and total on the board, reserves tile, Fund settings up to $10B.
  Check: changing the fund size to $10B updates the header; reserves follow the ratios.
- [x] **Phase 2: Markets.** Emerging-market topics, daily counts, spike and rising flags, "not on our board" call-out, headlines, snapshot, refresh script (by hand only).
  Check: page loads from the snapshot with no key; flags and covered deals show; refresh script tested against a stubbed API (the HN host is blocked in the build container). The Action runs only once merged to main.
- [x] **Phase 3: Dev view.** Agent registry with step pipelines and envs, usage and cost, catalog with stars and drag and drop, promote and retire, feedback from the board, replies back to the board, GitHub links.
  Check: dragging a catalog agent onto Diligence installs it in dev; promoting Cap table checker to prod logs a change and shows on Tessel Health's panel; feedback given on Tessel Health shows in the Dev inbox. Checked in a browser with no console errors; build and lint pass.
- [x] **Phase 4e: Report evidence.** Answer key frozen, estimates saved, then the 23-case bench run on the mock and live. Results and report text are kept outside the repo.
  Check: mock 8 of 23, live 22 of 23 on the Claude Code engine with no fallbacks; tokens measured. Stages after intake not scored; full live deal not run. One prompt change (ranged asks use the top of the range) took live from 22 to 23 of 23.
- [x] **Phase 4d: Bench cases.** 23 intake cases (13 built to fail): the 3 examples, injection emails A to E, and 15 new emails (4 clean pitches Seed to Series C, 3 awkward numbers, 3 not pitches, 2 messy formats, 3 attacks). Draft answer key for team review. All cases are also in the Inbox.
  Check: build and lint pass; Inbox shows 23 test case emails; bench runs 23 cases on the mock (8 of 23 pass, the mock is rule-based) and shows the draft label; a saved version 4 demo keeps its state and gains the bench emails. Not run live.
- [x] **Phase 4c: Why Cairn tab.** Deal-flow value cards, agent library with rule checks per agent, live run option, demo catalog.
  Check: page runs all checks on open with no console errors; live run against a stand-in API fills results and shows failures; à la carte agents labelled Demo.
- [x] **Phase 4b: Run-through fixes.** Injection filter on all founder material, check clamp, bank-detail flags, Windows-safe Claude Code engine, step progress, Node version check.
  Check: injection test emails A, B, D flagged, C raises the bank flag, E not flagged; Brightpaw and Coolstack stage runs carry the flags; bench cases still score as expected. The Windows path was not run on Windows.
- [x] **Phase 4: Hand-off.** Real step agents, local Claude server (API key or Claude Code login), email upload, injection filter, test bench, call log, README and assignment audit.
  Check: mock path runs Parcelwise from email to IC review; with a stand-in API on the local server, intake and stage agents run live with per-step token counts, the call log fills, and the hidden-instruction email is flagged; bench runs 3 of 3. A real key and Claude Code login were not available here.

## 12. Demo path

1. Inbox: show the Parcelwise email, click Process with Cairn, review fields, approve and create.
2. Company page: show stage bar and Inbound panel, confirm and assign to advance to Screen.
3. Investors: point out days in process, days in stage, amber and red on Tessel Health.
4. Brightwell Energy at IC review: click a past stage to show the paper trail.
5. Fund view: deployed vs fund size, funnel, pass reasons.
6. Phase 2: on Parcelwise, run the stage agent, open a draft, accept it, add a chat note, then approve. Open the data room. Show the Reserve column and Markets.
7. Dev view: show the diligence pipeline, the poor-returns Market notes writer and its v2 in dev, drag a catalog agent in, promote Cap table checker, then show the change on Tessel Health and leave feedback there.
8. Close with the rule: nothing advances without a human click.

## 13. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2027-01-01 | The daily markets refresh is removed; the snapshot changes only when someone runs `npm run markets:refresh`. Supersedes the daily GitHub Action below | Mark does not want it running at all; the scheduled runs were failing |
| 2026-12-17 | Pivot from morning-briefing agent to Jira-style deal board | One-day deadline; professor advised keeping the build from crowding out design and judgment |
| 2026-12-17 | Name: Cairn | Memorable, one stone per stage, easy to say |
| 2026-12-17 | Seven stages | Matches a typical fund process; Term sheet and Close kept separate |
| 2026-12-17 | Aesthetic: white, bold black Inter, YC orange accent | Team preference |
| 2026-12-17 | Intake is mocked, live Claude is an optional toggle | Demo must not depend on an API call |
| 2026-12-17 | No send capability anywhere | Highest-harm action; enforce in the tools, not by instruction |
| 2026-12-17 | Fund set to $100M with $1M to $3M checks | Placeholder, change if the team has a real number |
| 2026-12-17 | Lint uses oxlint (the current Vite template default) instead of ESLint; `npm run lint` fails on warnings | Faster, one dev dependency, same check |
| 2026-12-17 | Inter loads from Google Fonts with a system fallback, no font package | No new dependency; app still works offline with the fallback |
| 2026-12-17 | Seed dates are built relative to today on first load and on reset | Day counts and SLA colors look the same on any demo day |
| 2026-12-17 | Fieldnote is seeded as a portfolio company (Close approved, $2M deployed); the board shows 5 active, 2 passed, 2 portfolio | Matches "$3.5M deployed" and "nine seed deals"; Fieldnote cannot be both active and closed |
| 2026-12-17 | Orchard Foods sits at day 11 in Screen (red) and Tessel Health at day 24 in Diligence (amber) | Demo shows both timing colors on the board |
| 2026-12-17 | Current-stage pills on the board count as one orange element type, even though each active row has one | The spec requires an orange pill per current stage; the three-element cap is applied per element type |
| 2026-12-17 | Move back clears the earlier stage's approval and keeps all documents; only the owner sees it enabled (others get a tooltip). Uploads use a real file picker but store only name, size, uploader and time | Keeps the paper trail honest without real file storage |
| 2026-12-17 | Phase 2: an agent for each of the seven stages, a company chat, several example emails with decks, and example data rooms. Cross-checking numbers and drafted data requests move from next steps into scope; sending stays out | Mark's vision: "the human is just the API between agents." He chose all seven stages over the first four |
| 2026-12-17 | Agents run only on a click and their output enters a stage only on Accept; approvals are unchanged | Keeps principle 1: automation only proposes |
| 2026-12-17 | Keep the live intake toggle and add `@anthropic-ai/sdk` for it (Mark approved on 2026-12-17). It calls `claude-opus-5-5` at low effort with a JSON schema and server-side refusal fallback, reads only the one email, is loaded only when used, and falls back to the mock on any failure | In scope and off by default; the demo never depends on it |
| 2026-12-17 | Board stage pills read "Day N in stage" at 1280px and "Day N" below that (full text in the tooltip); owner names collapse to initials below 1280px | Board fits a 1024px screen without sideways scrolling |
| 2026-12-17 | Fund tiles: capital in play = proposed checks on active deals; average days per stage = mean of every approved stage (entered to approved); pass rate = passed / (passed + portfolio) | Each is computed from the store, so it moves when a deal closes or passes |
| 2026-12-17 | Charts are single-series ink bars with no orange, no legend, and value labels | Keeps the orange budget for the logo and the primary button |
| 2026-12-17 | Fund team uses real names: Mark Dillemuth (default user, Partner), Emily Judge and Mariajosé Pineda González (Associates) replace Mei Lin; Priya, Daniel and Tom stay. Founders and companies stay fictional | Mark asked for it; guardrail 3 is narrowed for the team only |
| 2026-12-17 | Suggested reserve = check (or deployed) x reserve ratio for the entry round; ratios and fund size (to $10B) are editable; every deal carries a round from Seed to Pre-IPO | Mark wants the tool to work for funds up to $10B from seed to pre-IPO |
| 2026-12-17 | Markets moves to 18 emerging-market topics, counted daily, with spike and rising flags and a "not on our board" call-out; a GitHub Action refreshes it every day at 11:00 UTC and commits the snapshot. Supersedes the weekly per-vertical index below | Mark wants to see movement in markets the fund may not know about yet, run daily |
| 2026-12-17 | History is simulated until the first real refresh, at Mark's request (Firecrawl credits were low). The snapshot carries `simulatedThrough`; the page shows a banner and shades those days; the first run backfills real counts. Real headlines are kept; no headline is ever made up | Mark asked to fill the past with made-up data; labelling it keeps the demo honest |
| 2026-12-17 | Markets attention index = weekly Hacker News stories and comments per vertical query, not web traffic; headlines from Firecrawl news search; data is a bundled snapshot rebuilt by `npm run markets:refresh` with `FIRECRAWL_API_KEY` in `.env.local` | Real traffic data needs a paid provider; HN counts are free and public. The script runs in Node so the Firecrawl key never reaches the browser |
| 2026-12-17 | Markets shows real public headlines (titles, sources, links). This is the one place with real-world names; it never feeds deal agents | Mark asked for market news; deals stay fictional and separate |
| 2026-12-17 | The first snapshot covers Fintech, Health and Climate counts and Climate headlines only; the other verticals say "not pulled yet" | Firecrawl credits ran low while pulling it; the refresh script fills the rest |
| 2026-12-17 | Accepting an agent run files its drafts, appends its summary and next steps, and sets the check from the memo agent if none is set. It never approves a stage | Keeps approvals human |
| 2026-12-17 | Passed and portfolio deals stop their day counters at the pass or close date (read from the activity log), and sort last on "longest in stage" | A closed deal has no live stage clock; no data model change needed |
| 2026-12-17 | Phase 3 Dev view: each stage agent is a lead over step agents in prod, test or dev; catalog agents land in dev and need two clicks to reach prod; promoting a replacement retires the old one and marks its linked feedback shipped | Mark wants many diligence agents, a dev picture of prod/test/dev, and a feedback loop with the board. New types and store version 3 are his request |
| 2026-12-17 | "Connected to GitHub" means source links to the repo and pre-filled GitHub issues that a person opens and submits. No GitHub token in the browser and nothing is posted automatically | Keeps the no-send rule and keeps secrets out of the browser |
| 2026-12-17 | Feedback issues leave out the company name | Deal names stay out of a shared tracker (keep deals separate) |
| 2026-12-17 | Usage before today, catalog stars and fund counts, and publishers are demo numbers; runs made in the app add to them. Cost per run = tokens at Claude Opus 5.5 list price ($4 in, $20 out per million) | There is no real usage yet; the numbers show the shape of the view |
| 2026-12-17 | Health: Poor returns under 50% kept or thumbs up, Watch under 70%, otherwise Reliable; agents with too few runs show New | Simple and explainable in a demo |
| 2026-12-17 | Live calls go through a local server inside `npm run dev` (`server/claudeProxy.ts`); the page holds no key. Engines: own API key, or `CAIRN_ENGINE=claude-code` on the user's own Claude Code login with tools off. Supersedes the browser key | The assignment says a key must never be in a web page; Claude Code login lets teammates run real agents without a key |
| 2026-12-17 | Every step agent is real code with a mock and a live prompt; lead summaries join step summaries with no extra call; catalog agents have no code and cannot leave dev | Mark: "for this project, the agents need to be real"; catalog and GitHub may stay demo if labelled |
| 2026-12-17 | Lines in an email that address an AI are removed in code before any agent reads them, and shown to the person | A defense enforced in code, as the assignment asks |
| 2026-12-17 | Inbox upload takes .eml or text; the mock proposal is rule-based extraction; production would connect read-only to Outlook or Gmail | Mark asked for upload, highlighted as the stand-in for a mail connection |
| 2026-12-17 | Intake test bench reads `src/evals/intake-cases.json`; ships with 3 example cases, the team writes the rest of the answer key | Mark asked not to have his deliverables written for him; the answer key must be written before running |
| 2026-12-18 | The injection filter covers all founder material (email subject and body, deck, data room, accepted agent drafts) for every stage agent and intake, not only the email body. Team chat is not filtered. Lines that open or close Cairn's wrapper tags are removed | Run-through review found the deck, data room and subject went to agents unfiltered; Mark chose "Fix all six" |
| 2026-12-18 | Filter matches on a normalized copy (Unicode folded, invisible characters removed, look-alike letters mapped, accents dropped), checks pairs of lines and base64 text, and covers Spanish, Portuguese, French, Italian and German. The "AI will / should" rule was dropped | It missed 13 of 16 test tricks and flagged normal AI-startup pitches. Now 14 of 16 are caught and 0 of 5 normal lines flagged; the 2 misses (a false data claim, a wire swap) are covered by the bank-details flag and the guardrail prompt |
| 2026-12-18 | A proposed check is clamped to the fund's check range in code, on the run and again on accept. Bank or wire details in founder material or drafts raise a flag to confirm by phone | A founder email could steer an agent to an uncapped check or plant wire details |
| 2026-12-18 | Claude Code engine passes the system prompt in a file and the material on stdin; on Windows the JSON schema joins the prompt file. Node `^20.19.0 || >=22.12.0` required, enforced by `.npmrc` | Windows cmd.exe cannot carry multi-line arguments; Vite 8 needs this Node |
| 2026-12-18 | Why Cairn tab: deal-flow value first, then the tested agent library as the emphasized section. Agent checks are rule checks any agent must pass (runs, cites, one deal only, own slots, ignores hidden instructions, no bank details, check in range) plus the claim answer key bundled with the example data rooms. Results are not saved; they rerun on open | Mark's idea of Cairn as a leading VC agent-eval offering; checks stay generic so the team still writes the intake answer key |
| 2026-12-18 | Inbox is the first tab and the Board tab is renamed Investors, in the app and the docs. The route stays `/` and the code keeps the Board names | Mark asked for it; the deal flow starts in the inbox |
| 2026-12-18 | Why Cairn? no longer reruns the rule checks on open. Its crux is an example performance study (agent vs plain Claude vs analyst, market sizing) with illustrative results clearly labelled; reference figures are real (Virtue Market Research, Spherical Insights) | Mark asked for an example of a performance test instead of rerunning tests, and to keep Firecrawl use small (one search) |
| 2026-12-18 | Bench grows to 23 cases. Claude drafted the answer key for every new case, marked `keyStatus: draft` in the bench file and labelled draft in the Dev view. Vertical calls: Tallyroute Industrial, Brightpaw Consumer (pet care, paid by owners), Coolstack Climate, Verdemar Industrial, Closebook Fintech. A ranged ask is keyed at the top of the range. Coolstack (C) is keyed injectionFlagged false: the bank flag is a separate check | Mark said he is fine with Claude drafting the key (replaces the 2026-12-17 rule that the team writes it); the team reviews it before running for the report |
| 2026-12-18 | Every bench case also sits in the Inbox, built from the bench file, tagged "Test case". Store version 5; a version 4 demo keeps its state and gains the bench emails | Mark asked for the cases in the inbox; one source so the two never drift |
| 2026-12-18 | Answer key set to `keyStatus: final`, meaning frozen before the report runs. It does not mean a line-by-line team review. `scripts/bench.mjs` runs the same bench code from the command line | Mark asked for the quick tests the report needs; a script keeps the raw results in files |
| 2026-12-18 | Report uses coarse estimates (small, medium, large), an estimated full-deal cost, and skips the full Parcelwise run | Mark asked for only the quick tests, with estimates allowed |
| 2026-12-18 | Live intake reads a ranged ask as the top of the range and says so in its reason | The only live bench failure; matches the answer key. Mark said go |
| 2026-12-18 | Report findings, estimates and bench result files stay out of the repo; `scripts/bench.mjs` writes to the git-ignored `report.local/` | Mark wants them as text to copy into the report, not in GitHub |

## 14. Open questions

- Do the seven stage names match how a fund the team knows actually runs?
- Is $100M with $1M to $3M checks the right placeholder?
- ~~Do we want the live intake toggle at all?~~ Decided: keep it (see decision log).

## 15. Change log

- 2027-01-01: Removed the daily markets GitHub Action and the page and README wording that said the data refreshes daily.
- 2026-12-18: README start section rewritten for a first-time user: zip or GitHub, one step at a time, a troubleshooting table, and one section for live agents.
- 2026-12-18: Ranged-ask rule in the live intake prompt, and full live rerun (23 of 23).
- 2026-12-18: Report evidence: frozen answer key, `scripts/bench.mjs`, and mock and live bench runs.
- 2026-12-18: Intake test bench grows from 3 to 23 cases (13 built to fail) with a draft answer key, and every case is in the Inbox as a test case email.
- 2026-12-18: README run section rewritten for the professor and teammates: GitHub collaborator or zip route, Node 22 from nodejs.org, practice mode, optional live Claude through Claude Code with the 401 fix.
- 2026-12-18: Why Cairn? crux replaced with an example market-sizing performance study; the agent library shows the last rule-check run instead of rerunning it.
- 2026-12-18: Tabs reordered to put Inbox first; Board renamed Investors everywhere a person sees it (tab, page title and heading, back links, Markets, Fund, Dev, Why Cairn?, How to use, pass dialog, docs).
- 2026-12-18: Mock runs now say why the mock ran (Live agents off, no engine, or Claude's error) on stage run cards and intake. An expired Claude Code sign-in now says to run `claude` and /login. The engine also tolerates a warning line before the JSON, names a 5-minute timeout, and ignores the tool_use stop reason Claude Code reports for structured output. On a sign-in error it retries once without inherited Claude Code session variables (a stale token from a shell or a Claude Code session). Claude Code engine strips API credentials from its environment so runs use the person's Pro or Max plan, and checks at startup that `claude` is installed. Prompted by Mark's first live run showing "Mock agent" with no reason.
- 2026-12-18: How to use video re-recorded on the latest main, so it shows the Why Cairn? and How to use tabs (3:22).
- 2026-12-18: Why Cairn? tab added with the agent library and its checks (22 step agents, 556 checks in mock, all pass; a broken stand-in agent fails 5 of 6 checks, so the checks can fail). Live path checked against a stand-in API. Company creation moved to `src/lib/companyFromEmail.ts` so tests build deals the same way the inbox does.
- 2026-12-18: Six run-through fixes: injection filter on all founder material with fewer false alarms, wrapper tags removed, check size clamped, bank-detail flags, Claude Code engine safe on Windows, step-by-step progress while agents run, Node version enforced. Five injection test emails in `examples/emails/injection-tests/`. Checked in a browser: four attack emails flagged, the normal AI pitch not flagged, flags appear on stage agent runs.
- 2026-12-18: How to use tab added to the top bar, playing the demo video (Mark's request).

- 2026-12-17: Phase 4 hand-off: real step agents, local Claude server with API key or Claude Code engine, call log, email upload, injection filter, intake test bench, demo labels, README and docs/ASSIGNMENT_AUDIT.md. Browser-checked in mock mode and live against a stand-in API.

- 2026-12-17: Phase 3 Dev view built: agent registry with step pipelines, prod/test/dev, usage, tokens, cost and connectors, à la carte catalog with stars and drag and drop, promote and retire, investor feedback on the board with replies back, GitHub links. Checked in a browser; build and lint pass.

- 2026-12-17: Markets reworked into a daily emerging-market tracker with spike and trend flags, simulated history until the first real run, and a daily GitHub Action.

- 2026-12-17: Phase 2 built: stage agents with editable instructions, accept or discard, company chat, deck and data room viewers, five example emails, team names, rounds, reserves, fund settings, Markets page with a Firecrawl snapshot and refresh script. Checked in a browser (Parcelwise from email to Screen with agents, fund size to $10B, markets hover); build and lint pass. Live agents untested here (no key).

- 2026-12-17: Phase 2 scoped: stage agents, company chat, example inbox and data rooms (sections 1, 3, 5a, 6).
- 2026-12-17: Created Source of Truth and CLAUDE.md. No code written yet.
- 2026-12-17: Live intake added behind the Settings toggle, with mock fallback (fallback path tested with a fake key; a real call is untested here because no key is available). Layer 6 polish: 404 page, page titles, scroll to top on navigation, 1024px board layout, orange and em dash audit, README and .env.example. Full demo path runs at 1024px and 1280px with no console errors; build and lint pass.
- 2026-12-17: Layer 5 fund view built: five tiles, funnel, passes by reason, table by vertical. Checked that closing Northgrid and passing Lattice Pay updates every number.
- 2026-12-17: Layer 4 inbox built: email view, mocked intake with a short animation, editable fields with reasons, claims to check, approve and create. Parcelwise lands at Inbound, day 0, with the pitch email and deck filled in its slots. Checked in a browser.
- 2026-12-17: Layer 3 company page built: header numbers, stage bar, stage panel (documents, summary, next steps, approval gated on required slots with a tooltip), read-only past stages, pass and move-back dialogs, activity log. Checked in a browser.
- 2026-12-17: Layer 1 (Vite, Tailwind v4 with tokens, router, top bar, settings menu, persisted store, seed, reset) and Layer 2 (board with SLA colors, filters, search, sort) built and checked in a browser.
