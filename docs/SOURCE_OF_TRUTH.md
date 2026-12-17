# Cairn: Source of Truth

Last updated: 2026-12-17
Owner: Mark Dillemuth and team
Status: Prototype complete (Layers 1 to 6 done)

This is the canonical record for Cairn. When anything conflicts with it (a prompt, a chat, a README), this file wins. Update it whenever a decision or the build status changes.

---

## 1. Purpose

Cairn is a deal-flow CRM for a venture fund. A pitch arrives by email with a deck. Cairn recognizes it, creates a company, assigns a vertical and owner, and runs it through seven stages. Each stage holds its documents, a summary of findings, next steps, and an approve button. A human approves every move.

It is a class prototype for Topics in Advanced Management (Yale SOM), built in one day with fake data.

**Why this and not the original idea.** The first concept was an AI agent reading email, calendar, transcripts, and CRM to brief a VC each morning, flag mismatched numbers, and draft emails. The professor liked it but advised starting with one fictional deal and keeping the build from crowding out the design thinking. We simplified to a Jira-style deal board. The agent ideas are kept as next steps (section 10).

## 2. Principles

1. Human approves every stage change. Automation only proposes.
2. Every step leaves a paper trail: who approved, when, which documents.
3. Time is always visible: days in process and days in stage.
4. Simple and fast. Fewer, better screens.
5. The tool cannot send anything. This is enforced by having no send capability at all.

## 3. Scope

**In scope**
- Board, Company page, Fund view, Inbox (mocked intake), Settings menu.
- Seed data: one inbound pitch email and deck, six active companies, two passed, one portfolio.
- Upload as metadata only (no real file storage).
- Optional live intake toggle, off by default, falls back to the mock.

**Out of scope (do not build)**
- Real email, calendar, CRM, or data room connections.
- Login, roles, permissions.
- Real file storage or document parsing.
- Cross-checking numbers across sources, drafted outbound emails, reference outreach. These are next steps.
- Mobile layout beyond not breaking.

## 4. Fund and people (fictional)

- Fund: **Alder Peak Ventures**, $100M, vintage 2026, typical check $1M to $3M.
- People: Priya Raman (Partner), Daniel Okafor (Partner), Mei Lin (Associate, default user), Tom Becker (Analyst).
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

## 6. Data model

Source of truth for types is `src/data/types.ts`. Summary:

- **Company**: id, name, oneLiner, vertical, ownerId, founderName, founderEmail, monogramColor, receivedAt, currentStage, stageEnteredAt, status (active, passed, portfolio), passReason, askUsd, valuationUsd, checkUsd, deployedUsd, stages (record per stage), activity log.
- **StageRecord**: summary, nextSteps, documents, approval, enteredAt.
- **DocumentItem**: id, name, type, requiredSlot, uploadedBy, uploadedAt, sizeKb. Metadata only.
- **NextStep**: id, text, ownerId, due, done.
- **Verticals**: Fintech, Health, Climate, AI Infra, Consumer, Industrial.

Changing this model requires a decision log entry.

## 7. Screens

- **Board** (`/`): one row per company. Columns: company, owner, days in process, seven stage cells. Current stage is an orange pill with "Day N in stage". Day text turns amber then red past SLA. Filters: vertical, owner, status. Search. Sort: newest, longest in process, longest in stage.
- **Company** (`/company/:id`): header with monogram, key numbers. Stage bar of seven stones (completed black with check, current orange and larger, future outlined). Stage panel with Documents (required checklist plus file list and upload), Summary, Next steps, Approval. Collapsible activity log.
- **Fund** (`/fund`): five tiles (Active deals, Capital deployed vs fund size, Capital in play, Average days per stage, Pass rate), a funnel chart, a passes-by-reason chart, a table by vertical.
- **Inbox** (`/inbox`): email on the left, extracted fields on the right. "Process with Cairn" runs the mocked intake with a short animation. User edits fields, then "Approve and create deal".
- **Settings menu**: reset demo data, toggle live intake, switch current user.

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
- Layout: max width 1280px, top bar 56px, no sidebar, three text nav links (Board, Fund, Inbox).

## 9. Seed data (canonical)

**Inbound email (unprocessed)**
- From Aisha Karim, aisha@parcelwise.example, to deals@alderpeak.example
- Subject: Parcelwise: AI routing for last-mile delivery fleets (Seed, raising $3M)
- Attachment: Parcelwise_Seed_Deck.pdf (14 pages, 2.1 MB)
- Claims: 9 fleet customers live, $410K ARR, 23 percent fewer failed first-attempt deliveries, raising $3M at $14M post-money, intro via Leo Marsh.
- Mocked intake output: Pitch, confidence 0.97; vertical Industrial; owner Mei Lin; each with a one-line reason.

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
- Drafted data requests and follow-ups that a human reviews and sends.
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

## 12. Demo path

1. Inbox: show the Parcelwise email, click Process with Cairn, review fields, approve and create.
2. Company page: show stage bar and Inbound panel, confirm and assign to advance to Screen.
3. Board: point out days in process, days in stage, amber and red on Tessel Health.
4. Brightwell Energy at IC review: click a past stage to show the paper trail.
5. Fund view: deployed vs fund size, funnel, pass reasons.
6. Close with the rule: nothing advances without a human click.

## 13. Decision log

| Date | Decision | Reason |
|---|---|---|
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
| 2026-12-17 | Keep the live intake toggle and add `@anthropic-ai/sdk` for it (Mark approved on 2026-12-17). It calls `claude-opus-5-5` at low effort with a JSON schema and server-side refusal fallback, reads only the one email, is loaded only when used, and falls back to the mock on any failure | In scope and off by default; the demo never depends on it |
| 2026-12-17 | Board stage pills read "Day N in stage" at 1280px and "Day N" below that (full text in the tooltip); owner names collapse to initials below 1280px | Board fits a 1024px screen without sideways scrolling |
| 2026-12-17 | Fund tiles: capital in play = proposed checks on active deals; average days per stage = mean of every approved stage (entered to approved); pass rate = passed / (passed + portfolio) | Each is computed from the store, so it moves when a deal closes or passes |
| 2026-12-17 | Charts are single-series ink bars with no orange, no legend, and value labels | Keeps the orange budget for the logo and the primary button |
| 2026-12-17 | Passed and portfolio deals stop their day counters at the pass or close date (read from the activity log), and sort last on "longest in stage" | A closed deal has no live stage clock; no data model change needed |

## 14. Open questions

- Do the seven stage names match how a fund the team knows actually runs?
- Is $100M with $1M to $3M checks the right placeholder?
- ~~Do we want the live intake toggle at all?~~ Decided: keep it (see decision log).

## 15. Change log

- 2026-12-17: Created Source of Truth and CLAUDE.md. No code written yet.
- 2026-12-17: Live intake added behind the Settings toggle, with mock fallback (fallback path tested with a fake key; a real call is untested here because no key is available). Layer 6 polish: 404 page, page titles, scroll to top on navigation, 1024px board layout, orange and em dash audit, README and .env.example. Full demo path runs at 1024px and 1280px with no console errors; build and lint pass.
- 2026-12-17: Layer 5 fund view built: five tiles, funnel, passes by reason, table by vertical. Checked that closing Northgrid and passing Lattice Pay updates every number.
- 2026-12-17: Layer 4 inbox built: email view, mocked intake with a short animation, editable fields with reasons, claims to check, approve and create. Parcelwise lands at Inbound, day 0, with the pitch email and deck filled in its slots. Checked in a browser.
- 2026-12-17: Layer 3 company page built: header numbers, stage bar, stage panel (documents, summary, next steps, approval gated on required slots with a tooltip), read-only past stages, pass and move-back dialogs, activity log. Checked in a browser.
- 2026-12-17: Layer 1 (Vite, Tailwind v4 with tokens, router, top bar, settings menu, persisted store, seed, reset) and Layer 2 (board with SLA colors, filters, search, sort) built and checked in a browser.
