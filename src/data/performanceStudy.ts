/*
 * An example of what an agent performance study could look like, shown on the Why Cairn? tab.
 * The design is real; the results are illustrative and were not measured. The reference estimates are
 * real published figures, kept as written by their publishers.
 */

export interface StudyArm {
  id: string
  name: string
  who: string
  how: string
}

export interface StudyMeasure {
  id: string
  label: string
  how: string
}

export interface StudyResult {
  armId: string
  /** Estimate for the market, in USD. */
  estimateUsd: number
  values: Record<string, string>
}

export const STUDY = {
  title: 'Market sizing: Cairn agent vs plain Claude vs an analyst',
  question: 'How large is the global market for route optimization software in 2025? This is the market behind the example deal Parcelwise.',
  why: 'Market sizing takes an associate hours per deal, and a wrong number carries straight into the IC memo. It is easy to score against published estimates.',
  references: [
    {
      source: 'Virtue Market Research',
      figure: 'USD 9.3 billion in 2024, projected USD 25.36 billion by 2030',
      url: 'https://virtuemarketresearch.com/report/route-optimization-software-market',
    },
    {
      source: 'Spherical Insights',
      figure: 'About USD 10.66 billion in 2025, 14.4% CAGR',
      url: 'https://www.sphericalinsights.com/blogs/top-20-companies-in-global-route-optimization-software-market-2026-2035-expert-view-by-spherical-insights',
    },
  ],
  referenceNote:
    'Published estimates differ, so the study scores against a reference range of USD 9 to 11 billion for 2025 and also scores the method, not only the number.',
}

export const ARMS: StudyArm[] = [
  {
    id: 'cairn',
    name: 'Cairn market agent',
    who: 'Market notes writer v2 (dev)',
    how: 'Bottom-up size from the data room and fund context. Every input is cited and every assumption is listed.',
  },
  {
    id: 'claude',
    name: 'Plain Claude',
    who: 'Same model, one prompt',
    how: 'The same question in a chat window, with no data room, no structure and no rules.',
  },
  {
    id: 'analyst',
    name: 'Analyst',
    who: "Today's process at the fund",
    how: 'An associate with the data room, PitchBook and the web, writing the market section of the memo by hand.',
  },
]

export const MEASURES: StudyMeasure[] = [
  { id: 'error', label: 'Error vs reference', how: 'Distance from the USD 9 to 11 billion range; 0% inside it.' },
  { id: 'cited', label: 'Inputs cited', how: 'Share of numbers in the answer that name a source a reviewer can open.' },
  { id: 'method', label: 'Method score', how: 'Two partners score each answer blind, 1 to 5, on whether the logic holds and the assumptions are stated.' },
  { id: 'spread', label: 'Repeatability', how: 'Spread of the estimate over 5 runs (3 analysts for the human arm).' },
  { id: 'time', label: 'Time to draft', how: 'Wall-clock time from question to first full draft.' },
  { id: 'cost', label: 'Cost per study', how: 'Tokens at list price, or analyst hours at a loaded rate of USD 75 an hour.' },
]

/** Illustrative only. Not measured. */
export const RESULTS: StudyResult[] = [
  {
    armId: 'cairn',
    estimateUsd: 10_100_000_000,
    values: { error: '0%', cited: '100%', method: '4.2 of 5', spread: '±8%', time: '6 min', cost: 'about $0.30' },
  },
  {
    armId: 'claude',
    estimateUsd: 14_000_000_000,
    values: { error: '+27%', cited: '20%', method: '2.9 of 5', spread: '±35%', time: '1 min', cost: 'about $0.05' },
  },
  {
    armId: 'analyst',
    estimateUsd: 9_600_000_000,
    values: { error: '0%', cited: '85%', method: '4.4 of 5', spread: '±15%', time: '6 hours', cost: 'about $450' },
  },
]

export const PROTOCOL: string[] = [
  'Run the same question on 10 example deals, so one lucky answer does not decide it.',
  'Write the reference range and the scoring rubric before any arm runs.',
  'Strip names and formatting so reviewers cannot tell which arm wrote which answer.',
  'Report every run, including the ones that fail, with tokens and time.',
  'An agent ships to prod only if it matches the analyst on method and error at a fraction of the time and cost.',
]
