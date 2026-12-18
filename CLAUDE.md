# CLAUDE.md

Project: **Cairn**, a deal-flow CRM for a venture fund (class project, Yale SOM, Topics in Advanced Management). Front-end prototype, fake data, built in one day.

## First rule

Before doing any work, read `docs/SOURCE_OF_TRUTH.md`. It is the canonical record of what Cairn is, what is in scope, the design system, the stage definitions, the decisions made, and what is already built. If this file or any prompt conflicts with it, the Source of Truth wins. If you think it is wrong, say so and ask. Do not silently deviate.

After any meaningful change, update `docs/SOURCE_OF_TRUTH.md` in the same session: tick the build status, add to the decision log, and add a change log line.

## What Cairn is, in three lines

- A pitch email arrives, Cairn classifies it, creates a company, and starts a seven-stage process.
- Every stage has required documents, a summary, next steps, and an approve button. A human approves every move.
- Views, in tab order: Inbox (intake), Investors (one row per company, the old Board; route `/`, code still named Board), Company page (stage bar and panel), Fund view (deployed capital and funnel).

## Stack and commands

- Vite, React, TypeScript (strict), Tailwind, React Router, Zustand with `localStorage` persistence, Recharts, lucide-react.
- No hosted backend, no auth, no real email. A small local server inside `npm run dev` only relays live agent calls to Claude. All data is seeded in `src/data/seed.ts`.

```
npm install        # first time
npm run dev        # local dev server
npm run build      # must pass before you call a layer done
npm run lint       # must pass before you call a layer done
```

If a command above does not exist yet, add it to `package.json` as part of Layer 1.

## Hard guardrails

1. **No send capability.** Cairn never sends email or messages. There is no send button, no send function, no SMTP or mail API call anywhere. Drafts, if ever added, are written to a folder or view for a human to send. This rule is built into the tools, not just stated.
2. **Human approval on every stage change.** Nothing advances, passes, or closes on its own. Any automation only proposes; the user clicks approve.
3. **Fake data only.** Never use real people, real companies, real emails, or real deal documents. All names in seed data are fictional. Use `.example` email domains.
4. **Keep deals separate.** Any text generated or displayed for one company must never reference another company. If you add drafting or summarizing, scope inputs to a single company.
5. **No secrets in the repo.** Live agents read `ANTHROPIC_API_KEY` (or `CAIRN_ENGINE=claude-code`) from `.env.local`, in the local Node server only (`server/claudeProxy.ts`). Never expose a key to the web page, never commit it, never hardcode it. The app must work fully without it.
6. **Do not expand scope.** If it is listed under Out of Scope in the Source of Truth, do not build it. Suggest it as a next step instead.

## Design rules (short version, full tokens in the Source of Truth)

- Mostly white. Bold, heavy black Inter headings. One accent: YC orange `#F26625`.
- Orange only for: logo mark, current stage stone and pill, primary button, focus rings, hover underlines. Max three orange elements per screen.
- Link hierarchy is shown by ink shade (`--ink-900`, `--ink-700`, `--ink-500`), never by blue. No default blue links.
- Use the CSS variables in `src/styles/tokens.css`. Do not hardcode hex values in components.
- Logos are generated monogram tiles. No image assets.

## Code conventions

- **No em dashes anywhere**: code, comments, UI copy, docs. Use commas, colons, or hyphens.
- UI copy is short, plain, and human. No filler such as "Welcome to your dashboard".
- Small components. One responsibility each. No unused dependencies.
- All state changes go through the Zustand store. Components do not mutate data directly.
- Every stage change, upload, pass, and move-back writes an entry to the company `activity` log.
- Time is always visible: days in process (since `receivedAt`) and days in current stage (since `stageEnteredAt`). Use helpers in `src/lib/time.ts`, not inline date math.
- Keep stage definitions, required document slots, and SLA thresholds in `src/data/stages.ts` only. Never duplicate them.

## How to work

- Build in layers, in the order listed under Build Status in the Source of Truth. Finish and verify one layer before starting the next.
- Run the app and check the acceptance items for the layer before saying it is done. Be honest about anything unfinished or untested.
- Prefer fewer, better screens over many half-built ones. When in doubt, cut scope, not quality.
- Ask before adding a dependency, changing the data model, or changing the stage list. Record the answer in the decision log.
- Keep the demo path in the Source of Truth working at all times. It is what gets presented.

## Where things live

```
docs/SOURCE_OF_TRUTH.md   canonical spec, decisions, status
src/data/stages.ts        stage definitions, required docs, SLAs
src/data/seed.ts          fake companies, the inbound email, deck metadata
src/store/useCairn.ts     Zustand store
src/lib/time.ts           date helpers and SLA status
src/lib/intake.ts         mocked email classifier and extractor
src/styles/tokens.css     design tokens
src/pages/                Board (Investors tab), Company, Fund, Inbox
src/components/           shared UI
```
