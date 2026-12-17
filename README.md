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

## Markets

The Markets page reads `src/data/markets.json`, a snapshot. To rebuild it, add `FIRECRAWL_API_KEY` to `.env.local` and run:

```
npm run markets:refresh
```

It counts weekly Hacker News stories and comments per vertical (HN Algolia API, no key) and pulls recent headlines from Firecrawl news search. It runs in Node, so the Firecrawl key never reaches the browser.
