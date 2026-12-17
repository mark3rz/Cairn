# Cairn

Deal-flow CRM prototype for a venture fund. Class project, fake data, no backend. The canonical spec is [docs/SOURCE_OF_TRUTH.md](docs/SOURCE_OF_TRUTH.md).

```
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Data lives in your browser (`localStorage`). Use Settings (top right) to reset the demo data, switch the current user, or turn on live intake.

Live intake is optional and off by default. To try it, copy `.env.example` to `.env.local` and set `VITE_ANTHROPIC_API_KEY`. The key is read in the browser, so use it only on your own machine and never commit `.env.local`. Without a key, or if the call fails, the mocked intake runs instead.
