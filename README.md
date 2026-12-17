# Cairn

Deal-flow CRM prototype for a venture fund. Class project, fake data, no backend. The canonical spec is [docs/SOURCE_OF_TRUTH.md](docs/SOURCE_OF_TRUTH.md).

```
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Data lives in your browser (`localStorage`). Use Settings (top right) to reset the demo data, switch the current user, or turn on live agents.

Every stage has an agent. It runs a deterministic mock by default; live agents (intake, stage agents and chat replies) are optional and off by default. To try it, copy `.env.example` to `.env.local` and set `VITE_ANTHROPIC_API_KEY`. The key is read in the browser, so use it only on your own machine and never commit `.env.local`. Without a key, or if the call fails, the mocked intake runs instead.

## Dev view

`/dev` shows every agent behind the seven stage agents: the step pipeline for each stage, which agents are in prod, test or dev, how often they run, how often investors keep their output, tokens, cost per run and the connectors they need. Drag an agent from the à la carte catalog onto a stage to add it in dev, then promote it. Investor feedback from the company page lands in the feedback inbox, and replies show back on the company page. Usage before today and catalog stars are demo numbers. GitHub links open the agent's source or a pre-filled issue for a person to submit.

## Markets

The Markets page reads `src/data/markets.json`. It tracks 18 emerging markets (listed in `src/data/market-topics.json`) by daily Hacker News stories and comments, flags spikes and rising trends, and calls out the flagged ones no deal on the board covers.

The snapshot in the repo has simulated history, marked on the page. A GitHub Action (`.github/workflows/markets-daily.yml`) refreshes it every day at 11:00 UTC once this branch is on `main`; its first run backfills real counts. Add a `FIRECRAWL_API_KEY` repository secret for headlines. To refresh by hand, put the key in `.env.local` and run:

```
npm run markets:refresh
```

The script runs in Node, so the Firecrawl key never reaches the browser.
