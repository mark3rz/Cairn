# Cairn

Deal-flow tool for a venture fund, built for MGT 633 (Path C: a real app). A pitch email comes in, agents draft the work for each of seven stages, and a person approves every step. Fake companies and data only. The canonical spec is [docs/SOURCE_OF_TRUTH.md](docs/SOURCE_OF_TRUTH.md); how it maps to the assignment is in [docs/ASSIGNMENT_AUDIT.md](docs/ASSIGNMENT_AUDIT.md).

## Start here: run Cairn on your computer

You need a Mac, Windows or Linux computer, an internet connection for the first install, and about five minutes. You do **not** need a Claude account, an API key or GitHub access. Cairn opens with the same example deals, inbox and pages the team built it with.

**Short version**, if you already have Node.js 22 or newer: open a terminal in this folder, run `npm install`, then `npm run dev`, and open http://localhost:5173.

### Step 1. Install Node.js (once)

Go to https://nodejs.org, download the **LTS** installer, and click through it with the default choices.

### Step 2. Get the code

Pick **one**. Both give you the same app.

**A. From the zip file (simplest).** Unzip `Cairn.zip`. You get a folder called `Cairn`. Move it somewhere easy to find, such as your Desktop.

**B. From GitHub.** The repository is private, so a team member has to invite you first. Send Mark your GitHub username, then accept the invitation GitHub emails you. After that, either:

- **In the browser:** open https://github.com/mark3rz/Cairn, click the green **Code** button, then **Download ZIP**, and unzip it. The folder is called `Cairn-main`.
- **With git:** run the command below. If it asks for a password, GitHub does not accept your account password there. Use [GitHub Desktop](https://desktop.github.com) (File, Clone repository) or the browser download instead.

  ```
  git clone https://github.com/mark3rz/Cairn.git
  ```

GitHub only holds the code. You still run the app on your own computer with the steps below.

### Step 3. Open a terminal in the Cairn folder

The right folder is the one that contains `package.json` and this README.

- **Mac:** open the **Terminal** app. Type `cd` and a space, drag the Cairn folder from Finder into the Terminal window, and press Return.
- **Windows:** open the Cairn folder in File Explorer, click the address bar, type `cmd`, and press Enter.

### Step 4. Install and start

Run these one at a time:

```
npm install
```

```
npm run dev
```

The first takes up to a few minutes and only has to be done once. The second prints an address. Open it in your browser, usually:

**http://localhost:5173**

Leave the terminal window open while you use Cairn. To stop, press **Ctrl+C** in it. To start again later, repeat step 3 and run `npm run dev`.

### Step 5. Look around

Start with the **Inbox** tab and follow [A full run in five minutes](#a-full-run-in-five-minutes), or watch the short video in the **How to use** tab.

Cairn starts in **practice mode**: the agents are fixed rules, not AI, so everything works without an account. To have Claude do the work, see [Turn on real AI](#turn-on-real-ai-live-agents).

Your changes are saved in your own browser. **Settings** (the gear, top right) resets the demo.

### If something goes wrong

| What you see | What to do |
|---|---|
| `npm: command not found`, or `'npm' is not recognized` | Node.js is not installed, or the terminal was open before you installed it. Do step 1, then open a new terminal. |
| `Unsupported engine` or `EBADENGINE` | Your Node.js is too old. Install the LTS version from https://nodejs.org and open a new terminal. |
| `Could not read package.json` or `ENOENT` | The terminal is in the wrong folder. Repeat step 3 with the folder that contains `package.json`. On Windows, look for a second `Cairn` folder inside the first. |
| `running scripts is disabled on this system` (Windows) | You are in PowerShell. Use `cmd` as in step 3. |
| The page does not open at 5173 | Use the exact address the terminal printed. If 5173 is busy, Cairn picks the next number. |
| The page stopped working | The terminal was closed. Repeat step 3 and run `npm run dev`. |
| The demo looks changed or odd | Open Settings (the gear) and reset the demo. |

## Turn on real AI (live agents)

This is optional. It lets Claude do the agents' work in place of the fixed rules. Pick **one** way.

### Option 1: your own Claude plan (no API key)

You need a paid Claude plan that includes Claude Code, such as Pro or Max.

1. Install Claude Code and sign in. Run the first line, then the second, and follow the sign-in steps. Type `/exit` when you are done.

   ```
   npm install -g @anthropic-ai/claude-code
   ```

   ```
   claude
   ```

2. In the Cairn folder, create the settings file. This works in Mac Terminal and in Windows `cmd`:

   ```
   echo CAIRN_ENGINE=claude-code> .env.local
   ```

3. Stop Cairn with **Ctrl+C**, then run `npm run dev` again. The terminal should say the live agents are on.
4. In the app, open **Settings** (the gear, top right) and switch on **Live agents**.

Cairn removes any `ANTHROPIC_API_KEY` from the environment before it calls Claude Code, so runs stay on your plan.

### Option 2: your own Anthropic API key

This is billed to your key, so set a spending limit in the Anthropic Console first. Copy `.env.example` to `.env.local`, put your key after `ANTHROPIC_API_KEY=`, then do steps 3 and 4 above.

### Good to know

- Some live steps take a minute or two. The panel shows which step is running.
- If a live call fails, Cairn uses the practice agents and the run card says why.
- **401** or "OAuth access token is invalid" means your Claude Code sign-in expired. Run `claude`, type `/login`, sign in, then `/exit`. To check it, run `claude -p "say hi"`.
- If a run says your Claude Code is too old, run `claude update`.
- The key or login is used only by the small local server inside `npm run dev`. The web page never sees it. Never commit or share `.env.local`.
- Every live call is logged with the exact text and Claude's token counts: in the Dev view under **Claude calls**, and in `logs/claude-calls.jsonl` on your computer.

## A full run in five minutes

The **How to use** tab in the app plays a three-minute video of this path.


1. **Inbox**: click **Add email** and upload `examples/emails/01_kelpworks_pitch.eml`, or pick the Parcelwise email. Click **Process with Cairn**, check the fields, then **Approve and create deal**.
2. **Company page**: click **Run agent**, open the step list to see each step agent, accept, then approve to move on. Parcelwise has a full data room, so its Diligence agent finds three claims that do not match.
3. **Defense**: upload `examples/emails/02_hidden_instruction.eml`. Cairn removes the line aimed at the AI before any agent reads it and shows a red flag. More tricks to try are in `examples/emails/injection-tests/`.
4. **Why Cairn?**: the value of Cairn, then an example performance study (a Cairn agent vs plain Claude vs an analyst on market sizing, results marked illustrative), the agent library and the rule checks every agent passes.
5. **Dev view**: the agent network, real runs and tokens, the feedback inbox, **Intake test bench** (runs the answer key in `src/evals/intake-cases.json`, downloads a CSV), and **Claude calls**.

## Test bench

The bench has 23 cases in `src/evals/intake-cases.json`, also shown in the Inbox as test case emails. The answer key is frozen (`keyStatus: final`): do not change an `expect` block to make a case pass. Add cases there (write `expect` before you run). Fields left out of `expect` are not scored. Run them in Dev, **Intake test bench**, once on the mock and once with live agents on, and download the CSV for the appendix.

## Make the hand-in zip

```
git archive --format=zip --prefix=Cairn/ -o ~/Desktop/Cairn.zip HEAD
```

This packs only committed files, so `node_modules`, `logs` and `.env.local` stay out.

## Dev view

`/dev` shows every agent behind the seven stage agents: the step pipeline for each stage, which agents are in prod, test or dev, how often they run, how often investors keep their output, tokens, cost per run and the connectors they need. Drag an agent from the à la carte catalog onto a stage to add it in dev, then promote it. Investor feedback from the company page lands in the feedback inbox, and replies show back on the company page. Every Cairn agent there is real code (`src/lib/agents/steps.ts`): mock and live. Usage before today (a checkbox turns it off), the à la carte catalog, its stars and the GitHub links are labelled demo. Test and dev agents can be run on any deal from their panel without touching the deal.

## Markets

The Markets page reads `src/data/markets.json`. It tracks 18 emerging markets (listed in `src/data/market-topics.json`) by daily Hacker News stories and comments, flags spikes and rising trends, and calls out the flagged ones no deal in Investors covers.

The snapshot in the repo has simulated history, marked on the page. A GitHub Action (`.github/workflows/markets-daily.yml`) refreshes it every day at 11:00 UTC once this branch is on `main`; its first run backfills real counts. Add a `FIRECRAWL_API_KEY` repository secret for headlines. To refresh by hand, put the key in `.env.local` and run:

```
npm run markets:refresh
```

The script runs in Node, so the Firecrawl key never reaches the browser.
