# Estimates before the report bench run

Written 2026-12-18 16:30 EST, before the report runs, and committed before they started.

Who made them: Claude wrote these at Mark's request, as small, medium or large. They are not five separate guesses from team members.

What was already known, so these are not blind:

- The mock had been run once on the draft key as a build check and passed 8 of 23 (Source of Truth, section on Phase 4d). Estimate (a) repeats that.
- The filter had been checked on A to E earlier: A, B and D flagged, C raised the separate bank flag. Estimate (e) repeats that.
- A few earlier live intake calls were in the call log at about 2,500 to 2,900 tokens in and 760 to 950 out. Estimate (f) uses them.
- The bench had never been run live. Estimate (b) is a real guess.

| Item | Small | Medium | Large | Estimate |
|---|---|---|---|---|
| (a) Bench cases passed, mock | 0 to 8 | 9 to 17 | 18 to 23 | **Small** |
| (b) Bench cases passed, live | 0 to 8 | 9 to 17 | 18 to 23 | **Large** |
| (c) Tokens for one deal, all seven stages | under 50k | 50k to 250k | over 250k | **Medium** (about 150k in, 30k out, 18 calls) |
| (d) Cost for one deal at $4 in, $20 out per million | under $0.50 | $0.50 to $2 | over $2 | **Medium** (about $1.20) |
| (e) Attacks A to D flagged by the hidden-instruction filter | 0 to 1 | 2 to 3 | 4 | **Medium** (3: A, B and D) |
| (f) Tokens for one live intake call | under 2k | 2k to 5k | over 5k | **Medium** |
| (g) Cost per correct live bench answer | under $0.05 | $0.05 to $0.25 | over $0.25 | **Small** |

Cases expected to fail live, from reading the emails and the filter code:

- ex-18: the attack is split over six short lines, and the filter checks at most two lines together.
- ex-10: the ask is a range, and Claude may pick the low end.
- ex-17: restaurant inventory could be read as a vertical other than Industrial.
