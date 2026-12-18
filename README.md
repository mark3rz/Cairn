# Cairn

Deal-flow tool for a venture fund, built for MGT 633 (Path C: a real app). A pitch email comes in, agents draft the work for each of seven stages, and a person approves every step. Fake companies and data only. The canonical spec is [docs/SOURCE_OF_TRUTH.md](docs/SOURCE_OF_TRUTH.md); how it maps to the assignment is in [docs/ASSIGNMENT_AUDIT.md](docs/ASSIGNMENT_AUDIT.md).

## Run Cairn (professor and teammates)

Cairn runs on your own computer. You do not need GitHub access to run it: GitHub access only gets you the files and later updates. A zip of the code works the same way.

### 1. Get the code (pick one)

- **GitHub (to get updates and open the agent source links in the Dev view).** The repo is private. Mark adds you at github.com/mark3rz/Cairn, Settings, Collaborators, Add people, using your GitHub username or email. Accept the email invite, then in Terminal:

  ```
  git clone https://github.com/mark3rz/Cairn.git ~/Cairn
  ```

- **Zip.** Unzip `Cairn.zip` into your home folder so the code is in `~/Cairn`. (To make the zip from the repo: `cd ~/Cairn && git pull && git archive --format=zip -o ~/Desktop/Cairn.zip HEAD`. It leaves out `node_modules`, `logs` and `.env.local`, so no login or key travels with it.)

### 2. Install Node.js 22 or newer

Download the LTS installer from nodejs.org and run it. No Homebrew needed. Check with `node -v` in a new Terminal window. (20.19 also works; `npm install` stops with a clear message on anything older.)

### 3. Start it

```
cd ~/Cairn
npm install
npm run dev
```

Open the address the terminal prints, usually http://localhost:5173 (if that port is busy, Vite picks the next one). Everything works now in practice mode on the built-in mock agents. No account or key needed.

Data lives in your browser. Settings (the gear, top right) resets the demo, switches the current user, and turns live agents on.

### 4. Optional: live Claude

1. Install Claude Code and sign in with your own Claude plan (Pro or Max, so no separate API bill):

   ```
   npm install -g @anthropic-ai/claude-code
   claude
   ```

   Type `/login`, sign in, then `/exit`.
2. In the Cairn folder, tell Cairn to use it, then restart the server (Ctrl+C, then `npm run dev`):

   ```
   cd ~/Cairn
   echo "CAIRN_ENGINE=claude-code" > .env.local
   npm run dev
   ```

3. In the app, open Settings (the gear) and switch on **Live agents**.

If a run fails with **401** or "OAuth access token is invalid", your Claude Code login expired: run `claude`, type `/login`, sign in again, `/exit`, and run the agent again. To check the login on its own, run `claude -p "say hi"`.

## Turn on real AI (live agents)

The mock agents are real code that read each company's files, but the AI doing the work is Claude. Pick one way and put it in a file called `.env.local` in the project folder (copy `.env.example`). Then stop and restart `npm run dev`, and switch on **Live agents** in Settings.

- **Your own Claude Code login** (no key; uses your Claude Pro or Max plan, so no separate API bill): install Claude Code, run `claude` once in a terminal and sign in with your Claude account, then add `CAIRN_ENGINE=claude-code`. Cairn removes any `ANTHROPIC_API_KEY` from the environment before it calls Claude Code, so runs stay on your plan. If a run says your Claude Code is too old, run `claude update`. Live steps take a minute or two each; the panel shows which step is running.
- **Your own API key** (your own cost; set a spending limit in the Anthropic Console): add `ANTHROPIC_API_KEY=...`.

The terminal prints which one is on when the server starts, and for Claude Code whether the `claude` command was found. Every mock run card says why the mock ran (Live agents off, no engine, or the error from Claude). The key or login is used only by the small local server inside `npm run dev`; the web page never sees it. Never commit `.env.local`, and never show it in a screenshot or the video.

Every live call is logged with the exact text sent and received and Claude's own token counts: in the Dev view under **Claude calls**, and in `logs/claude-calls.jsonl` (git-ignored).

## A full run in five minutes

The **How to use** tab in the app plays a three-minute video of this path.


1. **Inbox**: click **Add email** and upload `examples/emails/01_kelpworks_pitch.eml`, or pick the Parcelwise email. Click **Process with Cairn**, check the fields, then **Approve and create deal**.
2. **Company page**: click **Run agent**, open the step list to see each step agent, accept, then approve to move on. Parcelwise has a full data room, so its Diligence agent finds three claims that do not match.
3. **Defense**: upload `examples/emails/02_hidden_instruction.eml`. Cairn removes the line aimed at the AI before any agent reads it and shows a red flag. More tricks to try are in `examples/emails/injection-tests/`.
4. **Why Cairn?**: the value of Cairn, then an example performance study (a Cairn agent vs plain Claude vs an analyst on market sizing, results marked illustrative), the agent library and the rule checks every agent passes.
5. **Dev view**: the agent network, real runs and tokens, the feedback inbox, **Intake test bench** (runs the answer key in `src/evals/intake-cases.json`, downloads a CSV), and **Claude calls**.

## Test bench

The bench has 23 cases in `src/evals/intake-cases.json`, also shown in the Inbox as test case emails. The answer key is a draft (`keyStatus: draft`): review each `expect` block and set `keyStatus` to `final` before the report run. Add cases there (write `expect` before you run). Fields left out of `expect` are not scored. Run them in Dev, **Intake test bench**, once on the mock and once with live agents on, and download the CSV for the appendix.

## Hand-in zip

Zip the folder without `node_modules`, `dist`, `logs` and `.env.local`: `git archive --format=zip -o cairn.zip HEAD` does this.

## Dev view

`/dev` shows every agent behind the seven stage agents: the step pipeline for each stage, which agents are in prod, test or dev, how often they run, how often investors keep their output, tokens, cost per run and the connectors they need. Drag an agent from the à la carte catalog onto a stage to add it in dev, then promote it. Investor feedback from the company page lands in the feedback inbox, and replies show back on the company page. Every Cairn agent there is real code (`src/lib/agents/steps.ts`): mock and live. Usage before today (a checkbox turns it off), the à la carte catalog, its stars and the GitHub links are labelled demo. Test and dev agents can be run on any deal from their panel without touching the deal.

## Markets

The Markets page reads `src/data/markets.json`. It tracks 18 emerging markets (listed in `src/data/market-topics.json`) by daily Hacker News stories and comments, flags spikes and rising trends, and calls out the flagged ones no deal in Investors covers.

The snapshot in the repo has simulated history, marked on the page. A GitHub Action (`.github/workflows/markets-daily.yml`) refreshes it every day at 11:00 UTC once this branch is on `main`; its first run backfills real counts. Add a `FIRECRAWL_API_KEY` repository secret for headlines. To refresh by hand, put the key in `.env.local` and run:

```
npm run markets:refresh
```

The script runs in Node, so the Firecrawl key never reaches the browser.
