import type { AgentEnv, RegistryAgent, StageId } from './types'

export const REPO_URL = 'https://github.com/mark3rz/Cairn'

const STEPS = 'src/lib/agents/steps.ts'
const RUN = 'src/lib/agents/run.ts'

type Seed = Omit<RegistryAgent, 'version' | 'order' | 'origin' | 'env' | 'role' | 'sourcePath' | 'tokensIn' | 'tokensOut' | 'connectors'> &
  Partial<Pick<RegistryAgent, 'version' | 'origin' | 'env' | 'sourcePath' | 'connectors' | 'replaces'>>

/**
 * Planning estimate of tokens per run [in, out], sized for a real data room (the bundled examples are smaller).
 * Leads and plain-code steps make no model call, so they are zero. Live runs replace these with measured counts.
 */
const TOKENS: Record<string, [number, number]> = {
  intake: [0, 0], 'intake.classify': [3500, 200], 'intake.extract': [9000, 900], 'intake.route': [2500, 150],
  thesis: [0, 0], 'thesis.onepager': [14000, 1800], 'thesis.score': [8000, 900],
  call: [0, 0], 'call.bio': [6000, 900], 'call.transcript': [28000, 2500], 'call.questions': [12000, 1200],
  diligence: [0, 0], 'diligence.filer': [0, 0], 'diligence.claims': [42000, 2200], 'diligence.references': [16000, 1400],
  'diligence.market': [12000, 2600], 'diligence.request': [8000, 1500], 'diligence.captable': [11000, 1300], 'diligence.market_v2': [30000, 3800],
  memo: [0, 0], 'memo.write': [55000, 5000], 'memo.terms': [9000, 900], 'memo.reserves': [0, 0],
  terms: [0, 0], 'terms.draft': [12000, 3500], 'terms.diff': [15000, 800],
  closing: [0, 0], 'closing.checklist': [7000, 1500], 'closing.wire': [0, 0],
}

/** Connectors each agent needs once Cairn connects to real systems. Today all inputs are bundled files. */
const CONNECTORS: Record<string, string[]> = {
  'intake.classify': ['Email inbox'], 'intake.extract': ['Email inbox'],
  'call.transcript': ['Meeting recorder'], 'call.bio': ['LinkedIn'],
  'diligence.filer': ['Data room'], 'diligence.claims': ['Data room'], 'diligence.references': ['Data room'],
  'diligence.market': ['PitchBook'], 'diligence.market_v2': ['PitchBook', 'Crunchbase'], 'diligence.captable': ['Data room', 'Carta'],
  'terms.draft': ['Google Drive'], 'closing.checklist': ['DocuSign'], 'closing.wire': ['Bank portal'],
}

function pipeline(stage: StageId, lead: Seed, steps: Seed[]): RegistryAgent[] {
  const make = (a: Seed, role: RegistryAgent['role'], order: number): RegistryAgent => ({
    origin: 'cairn',
    env: 'prod',
    version: 1,
    sourcePath: role === 'lead' ? RUN : STEPS,
    tokensIn: TOKENS[a.id]?.[0] ?? 5000,
    tokensOut: TOKENS[a.id]?.[1] ?? 800,
    connectors: CONNECTORS[a.id] ?? [],
    ...a,
    stage,
    role,
    order,
  })
  return [make(lead, 'lead', 0), ...steps.map((s, i) => make(s, 'step', i + 1))]
}

/** The agent network as shipped. Lead ids match src/data/agents.ts. */
export const SEED_REGISTRY: RegistryAgent[] = [
  ...pipeline('inbound', { id: 'intake', name: 'Intake agent', stage: 'inbound', does: 'Investor-facing intake.', version: 3 }, [
    { id: 'intake.classify', name: 'Pitch classifier', stage: 'inbound', does: 'Decides whether an email is a pitch.', version: 2 },
    { id: 'intake.extract', name: 'Field extractor', stage: 'inbound', does: 'Pulls company, round, ask and valuation.', version: 2 },
    { id: 'intake.route', name: 'Owner router', stage: 'inbound', does: 'Suggests a vertical and owner.' },
  ]),
  ...pipeline('screen', { id: 'thesis', name: 'Thesis fit agent', stage: 'screen', does: 'Investor-facing screen.', version: 2 }, [
    { id: 'thesis.onepager', name: 'One-pager writer', stage: 'screen', does: 'Writes the one-page summary.' },
    { id: 'thesis.score', name: 'Thesis scorer', stage: 'screen', does: 'Scores fit on vertical, round, check and valuation.', version: 2 },
  ]),
  ...pipeline('first_call', { id: 'call', name: 'Call agent', stage: 'first_call', does: 'Investor-facing first call.' }, [
    { id: 'call.bio', name: 'Founder bio builder', stage: 'first_call', does: 'Writes the founder background.' },
    { id: 'call.transcript', name: 'Transcript summarizer', stage: 'first_call', does: 'Turns a call transcript into notes.' },
    { id: 'call.questions', name: 'Question drafter', stage: 'first_call', does: 'Drafts first-call questions when no transcript exists.' },
  ]),
  ...pipeline('diligence', { id: 'diligence', name: 'Diligence agent', stage: 'diligence', does: 'Investor-facing diligence.', version: 4 }, [
    { id: 'diligence.filer', name: 'Data room filer', stage: 'diligence', does: 'Files data room documents into the required slots.', version: 2 },
    { id: 'diligence.claims', name: 'Claim checker', stage: 'diligence', does: 'Checks each number in the email and deck against the data room.', version: 3 },
    { id: 'diligence.references', name: 'Reference reader', stage: 'diligence', does: 'Pulls the numbers customers give in reference notes.' },
    { id: 'diligence.market', name: 'Market notes writer', stage: 'diligence', does: 'Drafts market and tech notes.' },
    { id: 'diligence.request', name: 'Data request drafter', stage: 'diligence', does: 'Drafts the founder data request. Never sends it.' },
    {
      id: 'diligence.captable',
      name: 'Cap table checker',
      stage: 'diligence',
      does: 'Recomputes ownership after the round and flags option pool math that does not add up.',
      origin: 'internal',
      env: 'test',
    },
    {
      id: 'diligence.market_v2',
      name: 'Market notes writer v2',
      stage: 'diligence',
      does: 'Market notes with named competitors and a bottom-up market size.',
      env: 'dev',
      version: 2,
      replaces: 'diligence.market',
    },
  ]),
  ...pipeline('ic_review', { id: 'memo', name: 'Memo agent', stage: 'ic_review', does: 'Investor-facing IC memo.', version: 2 }, [
    { id: 'memo.write', name: 'Memo writer', stage: 'ic_review', does: 'Drafts the IC memo with open flags.' },
    { id: 'memo.terms', name: 'Terms proposer', stage: 'ic_review', does: 'Proposes a check within the fund range.' },
    { id: 'memo.reserves', name: 'Reserve calculator', stage: 'ic_review', does: 'Adds the suggested follow-on reserve.', origin: 'internal' },
  ]),
  ...pipeline('term_sheet', { id: 'terms', name: 'Terms agent', stage: 'term_sheet', does: 'Investor-facing term sheet.' }, [
    { id: 'terms.draft', name: 'Term sheet drafter', stage: 'term_sheet', does: 'Drafts the term sheet from proposed terms.' },
    { id: 'terms.diff', name: 'Terms checker', stage: 'term_sheet', does: 'Lists every term that differs from what IC approved.' },
  ]),
  ...pipeline('close', { id: 'closing', name: 'Closing agent', stage: 'close', does: 'Investor-facing closing.' }, [
    { id: 'closing.checklist', name: 'Checklist builder', stage: 'close', does: 'Builds the closing checklist.' },
    { id: 'closing.wire', name: 'Wire checker', stage: 'close', does: 'Confirms the wire amount equals the check.' },
  ]),
]

/** An à la carte agent anyone can add to a stage. Stars and funds are counted across every fund on Cairn. */
export interface CatalogItem {
  key: string
  name: string
  does: string
  publisher: string
  /** Funds that starred it. */
  stars: number
  /** Funds running it in prod. */
  funds: number
  tokensIn: number
  tokensOut: number
  connectors: string[]
  suggested: StageId[]
}

/** Demo catalog. Publishers other than Cairn are fictional funds. Counts are demo numbers. */
export const CATALOG: CatalogItem[] = [
  { key: 'competitors', name: 'Competitor mapper', does: 'Lists named competitors and how they differ.', publisher: 'Cairn', stars: 412, funds: 188, tokensIn: 24000, tokensOut: 2600, connectors: ['Crunchbase'], suggested: ['screen', 'diligence'] },
  { key: 'market_size', name: 'Market sizer', does: 'Builds a bottom-up market size with its inputs.', publisher: 'Cairn', stars: 377, funds: 151, tokensIn: 30000, tokensOut: 3200, connectors: ['PitchBook'], suggested: ['diligence', 'ic_review'] },
  { key: 'churn', name: 'Cohort and churn analyst', does: 'Recomputes churn and retention from the financials.', publisher: 'Cairn', stars: 296, funds: 120, tokensIn: 38000, tokensOut: 1800, connectors: ['Data room'], suggested: ['diligence'] },
  { key: 'kyc', name: 'Sanctions and KYC screen', does: 'Screens founders and cap table investors against sanctions lists.', publisher: 'Larkspur Capital', stars: 241, funds: 97, tokensIn: 6000, tokensOut: 500, connectors: ['KYC provider'], suggested: ['diligence', 'close'] },
  { key: 'background', name: 'Founder background check', does: 'Verifies past roles and degrees from public sources.', publisher: 'Northfield Partners', stars: 188, funds: 64, tokensIn: 18000, tokensOut: 1200, connectors: ['LinkedIn'], suggested: ['first_call', 'diligence'] },
  { key: 'redline', name: 'Legal redline reviewer', does: 'Compares final legal docs to the signed term sheet.', publisher: 'Cairn', stars: 163, funds: 71, tokensIn: 70000, tokensOut: 3000, connectors: ['Google Drive', 'DocuSign'], suggested: ['close', 'term_sheet'] },
  { key: 'patents', name: 'Patent search', does: 'Checks the founders and company for patents and conflicts.', publisher: 'Quarry Bio Fund', stars: 92, funds: 23, tokensIn: 26000, tokensOut: 1500, connectors: ['Patent database'], suggested: ['diligence'] },
  { key: 'climate_lca', name: 'Emissions claim checker', does: 'Checks carbon and lifecycle claims against the method used.', publisher: 'Tidal Climate Ventures', stars: 71, funds: 18, tokensIn: 32000, tokensOut: 2000, connectors: ['Data room'], suggested: ['diligence'] },
  { key: 'gtm', name: 'Pipeline quality grader', does: 'Grades the sales pipeline export by stage age and conversion.', publisher: 'Larkspur Capital', stars: 58, funds: 15, tokensIn: 20000, tokensOut: 1400, connectors: ['CRM export'], suggested: ['diligence'] },
]

export const ENV_LABEL: Record<AgentEnv, string> = { prod: 'Prod', test: 'Test', dev: 'Dev' }

/** List price for claude-opus-5-5, USD per million tokens. */
export const PRICE_PER_MTOK = { in: 4, out: 20 }

export function costPerRun(tokensIn: number, tokensOut: number): number {
  return (tokensIn * PRICE_PER_MTOK.in + tokensOut * PRICE_PER_MTOK.out) / 1_000_000
}

export function sourceUrl(path: string): string {
  return `${REPO_URL}/blob/main/${path}`
}

/** A pre-filled GitHub issue. A person reviews and submits it on GitHub; Cairn never posts it. */
export function issueUrl(title: string, body: string, label: string): string {
  const q = new URLSearchParams({ title, body, labels: label })
  return `${REPO_URL}/issues/new?${q.toString()}`
}
