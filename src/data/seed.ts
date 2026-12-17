import { STAGES } from './stages'
import { daysAgo } from '../lib/time'
import type {
  ActivityEntry,
  Company,
  CompanyStatus,
  DocumentItem,
  InboundEmail,
  MonogramTint,
  NextStep,
  PassReason,
  Person,
  StageId,
  StageRecord,
  Vertical,
} from './types'

/* All people, companies, and emails below are fictional. */

export const FUND = {
  name: 'Alder Peak Ventures',
  sizeUsd: 100_000_000,
  vintage: 2026,
  checkRange: '$1M to $3M',
}

export const PEOPLE: Person[] = [
  { id: 'priya', name: 'Priya Raman', role: 'Partner', email: 'priya@alderpeak.example' },
  { id: 'daniel', name: 'Daniel Okafor', role: 'Partner', email: 'daniel@alderpeak.example' },
  { id: 'mei', name: 'Mei Lin', role: 'Associate', email: 'mei@alderpeak.example' },
  { id: 'tom', name: 'Tom Becker', role: 'Analyst', email: 'tom@alderpeak.example' },
]

export const DEFAULT_USER_ID = 'mei'

/** Id used for entries made by the intake step itself. */
export const SYSTEM_ID = 'cairn'

export function personName(id: string): string {
  if (id === SYSTEM_ID) return 'Cairn intake'
  return PEOPLE.find((p) => p.id === id)?.name ?? 'Unknown'
}

/* ---------- Inbound email (unprocessed) ---------- */

export function makeInboundEmail(now: Date): InboundEmail {
  return {
    id: 'email_parcelwise',
    fromName: 'Aisha Karim',
    fromEmail: 'aisha@parcelwise.example',
    to: 'deals@alderpeak.example',
    subject: 'Parcelwise: AI routing for last-mile delivery fleets (Seed, raising $3M)',
    receivedAt: daysAgo(0.08, now),
    body: [
      'Hi Alder Peak team,',
      'Leo Marsh suggested I reach out. I am the founder of Parcelwise. We build AI routing for last-mile delivery fleets: our planner re-sequences stops through the day using live traffic, driver location, and each customer\'s delivery window.',
      [
        'Where we are today:',
        '- 9 fleet customers live, from 12 to 140 vans each',
        '- $410K ARR, growing about 15 percent month over month',
        '- 23 percent fewer failed first-attempt deliveries across our customers',
      ].join('\n'),
      'We are raising a $3M seed at a $14M post-money valuation to grow the sales team and expand into grocery delivery.',
      'The deck is attached. Happy to walk you through it whenever suits.',
      'Best,\nAisha Karim\nFounder and CEO, Parcelwise',
    ].join('\n\n'),
    attachment: { name: 'Parcelwise_Seed_Deck.pdf', pages: 14, sizeKb: 2150 },
  }
}

/* ---------- Seed builder ---------- */

interface DocPlan {
  slot: string | null
  name: string
  sizeKb?: number
  by?: string
  daysAgo?: number
}

interface StepPlan {
  text: string
  ownerId: string
  dueInDays?: number
  done?: boolean
}

interface StagePlan {
  enteredDaysAgo: number
  approvedBy?: string
  approvalNote?: string
  summary?: string
  nextSteps?: StepPlan[]
  /** Omit on a past stage to fill every required slot with a default file. */
  docs?: DocPlan[]
}

interface CompanyPlan {
  id: string
  name: string
  oneLiner: string
  vertical: Vertical
  ownerId: string
  founderName: string
  founderEmail: string
  monogramColor: MonogramTint
  receivedDaysAgo: number
  status: CompanyStatus
  passReason?: PassReason
  passNote?: string
  endedDaysAgo?: number
  endedBy?: string
  askUsd: number
  valuationUsd: number | null
  checkUsd: number | null
  deployedUsd: number
  /** One entry per stage reached, in order. The last one is the current stage. */
  stages: StagePlan[]
}

const DEFAULT_SUMMARY: Record<StageId, string> = {
  inbound: 'Real pitch, in thesis. Routed to the owner.',
  screen: 'Fits the thesis on market and stage. Worth a call.',
  first_call: 'Strong founder call. Clear on the problem and the buyer.',
  diligence: 'Numbers and references hold up. Ready for IC.',
  ic_review: 'IC approved. Proceed to terms.',
  term_sheet: 'Terms agreed and signed.',
  close: 'Docs signed, wire sent.',
}

const EXT: Record<string, string> = {
  pitch_email: 'eml',
  pitch_deck: 'pdf',
  financials: 'xlsx',
  cap_table: 'xlsx',
}

function defaultDocName(prefix: string, slotId: string): string {
  const ext = EXT[slotId] ?? (slotId === 'call_notes' ? 'docx' : 'pdf')
  return `${prefix}_${slotId}.${ext}`
}

function buildCompany(plan: CompanyPlan, now: Date): Company {
  const prefix = plan.name.replace(/[^A-Za-z]/g, '')
  const activity: ActivityEntry[] = []
  let seq = 0
  const log = (entry: Omit<ActivityEntry, 'id'>) => {
    seq += 1
    activity.push({ id: `${plan.id}_a${seq}`, ...entry })
  }

  log({
    at: daysAgo(plan.receivedDaysAgo, now),
    by: SYSTEM_ID,
    kind: 'created',
    stage: 'inbound',
    text: 'Pitch received, classified, and deal created',
  })

  const currentIdx = plan.stages.length - 1
  const stages = {} as Record<StageId, StageRecord>

  STAGES.forEach((def, i) => {
    const sp = plan.stages[i]
    if (!sp) {
      stages[def.id] = { summary: '', nextSteps: [], documents: [], approval: null, enteredAt: null }
      return
    }
    const isPast = i < currentIdx || plan.status === 'portfolio'
    const approvedDaysAgo =
      i < currentIdx ? plan.stages[i + 1].enteredDaysAgo : plan.status === 'portfolio' ? plan.endedDaysAgo ?? 0 : null
    const span = approvedDaysAgo === null ? sp.enteredDaysAgo : sp.enteredDaysAgo - approvedDaysAgo

    const docPlans: DocPlan[] =
      sp.docs ??
      (isPast
        ? def.slots.map((slot) => ({ slot: slot.id, name: defaultDocName(prefix, slot.id) }))
        : [])

    const documents: DocumentItem[] = docPlans.map((d, j) => {
      const at = d.daysAgo ?? (def.id === 'inbound' ? sp.enteredDaysAgo - 0.01 : sp.enteredDaysAgo - span * (0.2 + 0.15 * j))
      const by = d.by ?? (d.slot === 'pitch_email' || d.slot === 'pitch_deck' ? SYSTEM_ID : plan.ownerId)
      log({ at: daysAgo(at, now), by, kind: 'upload', stage: def.id, text: `Uploaded ${d.name}` })
      return {
        id: `${plan.id}_${def.id}_d${j}`,
        name: d.name,
        type: d.name.split('.').pop()?.toUpperCase() ?? 'FILE',
        requiredSlot: d.slot,
        uploadedBy: by,
        uploadedAt: daysAgo(at, now),
        sizeKb: d.sizeKb ?? 180 + ((j * 137 + plan.name.length * 31) % 900),
      }
    })

    const nextSteps: NextStep[] = (sp.nextSteps ?? []).map((s, j) => ({
      id: `${plan.id}_${def.id}_n${j}`,
      text: s.text,
      ownerId: s.ownerId,
      due: s.dueInDays === undefined ? null : daysAgo(-s.dueInDays, now),
      done: s.done ?? isPast,
    }))

    let approval: StageRecord['approval'] = null
    if (approvedDaysAgo !== null) {
      const by = sp.approvedBy ?? plan.ownerId
      approval = { by, at: daysAgo(approvedDaysAgo, now), note: sp.approvalNote }
      const next = STAGES[i + 1]
      log({
        at: daysAgo(approvedDaysAgo, now),
        by,
        kind: 'approved',
        stage: def.id,
        text: next ? `${def.approveLabel}: moved to ${next.label}` : def.approveLabel,
      })
    }

    stages[def.id] = {
      summary: sp.summary ?? (isPast ? DEFAULT_SUMMARY[def.id] : ''),
      nextSteps,
      documents,
      approval,
      enteredAt: daysAgo(sp.enteredDaysAgo, now),
    }
  })

  const currentStage = STAGES[currentIdx].id
  if (plan.status === 'passed' && plan.passReason) {
    log({
      at: daysAgo(plan.endedDaysAgo ?? 0, now),
      by: plan.endedBy ?? plan.ownerId,
      kind: 'passed',
      stage: currentStage,
      text: `Passed at ${STAGES[currentIdx].label}: ${plan.passReason}${plan.passNote ? `. ${plan.passNote}` : ''}`,
    })
  }
  if (plan.status === 'portfolio') {
    log({
      at: daysAgo(plan.endedDaysAgo ?? 0, now),
      by: plan.endedBy ?? plan.ownerId,
      kind: 'closed',
      stage: 'close',
      text: `Closed. Deployed $${(plan.deployedUsd / 1_000_000).toString()}M`,
    })
  }

  activity.sort((a, b) => b.at.localeCompare(a.at))

  return {
    id: plan.id,
    name: plan.name,
    oneLiner: plan.oneLiner,
    vertical: plan.vertical,
    ownerId: plan.ownerId,
    founderName: plan.founderName,
    founderEmail: plan.founderEmail,
    monogramColor: plan.monogramColor,
    receivedAt: daysAgo(plan.receivedDaysAgo, now),
    currentStage,
    stageEnteredAt: daysAgo(plan.stages[currentIdx].enteredDaysAgo, now),
    status: plan.status,
    passReason: plan.passReason ?? null,
    askUsd: plan.askUsd,
    valuationUsd: plan.valuationUsd,
    checkUsd: plan.checkUsd,
    deployedUsd: plan.deployedUsd,
    stages,
    activity,
  }
}

/* ---------- Companies ---------- */

const PLANS: CompanyPlan[] = [
  {
    id: 'tessel-health',
    name: 'Tessel Health',
    oneLiner: 'Remote monitoring for patients recovering from surgery at home',
    vertical: 'Health',
    ownerId: 'priya',
    founderName: 'Nora Vance',
    founderEmail: 'nora@tesselhealth.example',
    monogramColor: 'sage',
    receivedDaysAgo: 49,
    status: 'active',
    askUsd: 5_000_000,
    valuationUsd: 24_000_000,
    checkUsd: null,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 49 },
      { enteredDaysAgo: 47, approvedBy: 'priya' },
      { enteredDaysAgo: 41, approvedBy: 'priya', approvalNote: 'Founder knows the hospital buyer cold.' },
      {
        enteredDaysAgo: 24,
        summary:
          'Revenue matches the deck: $1.1M ARR across 4 hospital systems. Cap table is clean. Two of three references were strong; the third was slow to reply. Still waiting on the clinical and market notes before IC.',
        docs: [
          { slot: 'financials', name: 'TesselHealth_financials_FY26.xlsx', sizeKb: 412, by: 'tom', daysAgo: 21 },
          { slot: 'cap_table', name: 'TesselHealth_cap_table.xlsx', sizeKb: 96, by: 'tom', daysAgo: 20 },
          { slot: 'customer_refs', name: 'Reference_calls_summary.docx', sizeKb: 148, by: 'priya', daysAgo: 9 },
          { slot: null, name: 'Data_room_index.pdf', sizeKb: 64, by: 'tom', daysAgo: 22 },
        ],
        nextSteps: [
          { text: 'Write market and clinical notes', ownerId: 'tom', dueInDays: -2 },
          { text: 'Chase third reference (St. Brigid Health)', ownerId: 'priya', dueInDays: 1 },
          { text: 'Confirm reimbursement codes with founder', ownerId: 'priya', dueInDays: 3 },
          { text: 'Review FY26 financials', ownerId: 'tom', done: true },
        ],
      },
    ],
  },
  {
    id: 'brightwell-energy',
    name: 'Brightwell Energy',
    oneLiner: 'Shared battery storage for apartment buildings',
    vertical: 'Climate',
    ownerId: 'daniel',
    founderName: 'Marcus Hale',
    founderEmail: 'marcus@brightwell.example',
    monogramColor: 'sky',
    receivedDaysAgo: 68,
    status: 'active',
    askUsd: 4_000_000,
    valuationUsd: 18_000_000,
    checkUsd: 2_500_000,
    deployedUsd: 0,
    stages: [
      {
        enteredDaysAgo: 68,
        approvedBy: 'mei',
        summary: 'Warm intro from a portfolio founder. Clear climate fit.',
        approvalNote: 'Routed to Daniel, he covers storage.',
      },
      {
        enteredDaysAgo: 66,
        approvedBy: 'daniel',
        summary: 'In thesis: behind-the-meter storage, landlord pays, tenants save. Seed stage, $4M ask.',
      },
      {
        enteredDaysAgo: 61,
        approvedBy: 'daniel',
        summary: 'Marcus ran grid ops at a utility for 8 years. Knows interconnection better than anyone we have met.',
        approvalNote: 'Go deep on unit economics per building.',
      },
      {
        enteredDaysAgo: 52,
        approvedBy: 'daniel',
        summary:
          '14 buildings live, payback under 4 years on each. Cap table clean. Three landlord references, all positive. Hardware supply is the main risk.',
        approvalNote: 'Recommend $2.5M of the $4M round.',
      },
      {
        enteredDaysAgo: 5,
        summary:
          'Memo recommends $2.5M at $18M post. Priya wants a view on battery supply before voting. Vote set for Friday partner meeting.',
        docs: [
          { slot: 'ic_memo', name: 'Brightwell_IC_memo.pdf', sizeKb: 860, by: 'daniel', daysAgo: 4 },
          { slot: 'proposed_terms', name: 'Brightwell_proposed_terms.pdf', sizeKb: 120, by: 'daniel', daysAgo: 4 },
          { slot: null, name: 'Battery_supplier_notes.docx', sizeKb: 74, by: 'mei', daysAgo: 2 },
        ],
        nextSteps: [
          { text: 'Circulate supplier notes to partners', ownerId: 'mei', dueInDays: 0 },
          { text: 'IC vote at Friday partner meeting', ownerId: 'daniel', dueInDays: 2 },
          { text: 'Share memo with Priya', ownerId: 'daniel', done: true },
        ],
      },
    ],
  },
  {
    id: 'lattice-pay',
    name: 'Lattice Pay',
    oneLiner: 'Embedded payments and payouts for B2B marketplaces',
    vertical: 'Fintech',
    ownerId: 'mei',
    founderName: 'Sofia Brandt',
    founderEmail: 'sofia@latticepay.example',
    monogramColor: 'lilac',
    receivedDaysAgo: 12,
    status: 'active',
    askUsd: 2_000_000,
    valuationUsd: 10_000_000,
    checkUsd: null,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 12 },
      { enteredDaysAgo: 10 },
      {
        enteredDaysAgo: 3,
        summary: 'Call went well. 6 marketplaces signed, $2.4M monthly volume. Need to check the founder\'s last company exit.',
        docs: [{ slot: 'call_notes', name: 'LatticePay_call_notes.docx', sizeKb: 52, by: 'mei', daysAgo: 2 }],
        nextSteps: [
          { text: 'Write founder background', ownerId: 'tom', dueInDays: 2 },
          { text: 'Ask for monthly volume by customer', ownerId: 'mei', dueInDays: 4 },
        ],
      },
    ],
  },
  {
    id: 'orchard-foods',
    name: 'Orchard Foods',
    oneLiner: 'Shelf-stable baby food made from surplus produce',
    vertical: 'Consumer',
    ownerId: 'tom',
    founderName: 'Ben Osei',
    founderEmail: 'ben@orchardfoods.example',
    monogramColor: 'peach',
    receivedDaysAgo: 13,
    status: 'active',
    askUsd: 1_500_000,
    valuationUsd: 7_000_000,
    checkUsd: null,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 13 },
      {
        enteredDaysAgo: 11,
        summary: 'Retail traction in 40 stores. Consumer is off-thesis for most partners, so the fit check needs a clear case.',
        docs: [{ slot: 'one_pager', name: 'OrchardFoods_one_pager.pdf', sizeKb: 210, by: 'tom', daysAgo: 9 }],
        nextSteps: [{ text: 'Fill thesis fit checklist', ownerId: 'tom', dueInDays: -3 }],
      },
    ],
  },
  {
    id: 'northgrid-ai',
    name: 'Northgrid AI',
    oneLiner: 'GPU scheduling for regional data centers',
    vertical: 'AI Infra',
    ownerId: 'priya',
    founderName: 'Iris Tanaka',
    founderEmail: 'iris@northgrid.example',
    monogramColor: 'stone',
    receivedDaysAgo: 92,
    status: 'active',
    askUsd: 6_000_000,
    valuationUsd: 28_000_000,
    checkUsd: 3_000_000,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 92 },
      { enteredDaysAgo: 90 },
      { enteredDaysAgo: 84 },
      { enteredDaysAgo: 74 },
      { enteredDaysAgo: 30, approvedBy: 'daniel', approvalNote: 'Approved 2 to 0. Lead with $3M.' },
      {
        enteredDaysAgo: 8,
        summary: 'Draft sent to Iris. Open points: pro-rata rights and board observer seat. Their counsel is reviewing.',
        docs: [{ slot: 'term_sheet_draft', name: 'Northgrid_term_sheet_v2.pdf', sizeKb: 188, by: 'priya', daysAgo: 6 }],
        nextSteps: [
          { text: 'Agree board observer language', ownerId: 'priya', dueInDays: 3 },
          { text: 'Collect signed term sheet', ownerId: 'priya', dueInDays: 6 },
        ],
      },
    ],
  },
  {
    id: 'fieldnote',
    name: 'Fieldnote',
    oneLiner: 'Voice notes that become work orders for field technicians',
    vertical: 'Industrial',
    ownerId: 'daniel',
    founderName: 'Caleb Ruiz',
    founderEmail: 'caleb@fieldnote.example',
    monogramColor: 'sand',
    receivedDaysAgo: 118,
    status: 'portfolio',
    endedDaysAgo: 6,
    askUsd: 3_000_000,
    valuationUsd: 15_000_000,
    checkUsd: 2_000_000,
    deployedUsd: 2_000_000,
    stages: [
      { enteredDaysAgo: 118 },
      { enteredDaysAgo: 116 },
      { enteredDaysAgo: 110 },
      { enteredDaysAgo: 101 },
      { enteredDaysAgo: 70 },
      { enteredDaysAgo: 62 },
      { enteredDaysAgo: 41, summary: 'Docs signed, $2M wired. Welcome to the portfolio.' },
    ],
  },
  {
    id: 'quillstack',
    name: 'Quillstack',
    oneLiner: 'Social reading app for book clubs',
    vertical: 'Consumer',
    ownerId: 'tom',
    founderName: 'Hana Ellery',
    founderEmail: 'hana@quillstack.example',
    monogramColor: 'lilac',
    receivedDaysAgo: 38,
    status: 'passed',
    passReason: 'Market',
    passNote: 'Too small a paying market.',
    endedDaysAgo: 33,
    askUsd: 1_000_000,
    valuationUsd: 6_000_000,
    checkUsd: null,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 38 },
      {
        enteredDaysAgo: 36,
        summary: 'Engaged users, but few will pay. Market is too small for a fund-size outcome.',
        docs: [{ slot: 'one_pager', name: 'Quillstack_one_pager.pdf', sizeKb: 160, by: 'tom', daysAgo: 35 }],
      },
    ],
  },
  {
    id: 'ledgerline',
    name: 'Ledgerline',
    oneLiner: 'Automated revenue recognition for SaaS finance teams',
    vertical: 'Fintech',
    ownerId: 'daniel',
    founderName: 'Owen Prask',
    founderEmail: 'owen@ledgerline.example',
    monogramColor: 'sky',
    receivedDaysAgo: 64,
    status: 'passed',
    passReason: 'Valuation',
    passNote: 'Asking $40M post on $600K ARR.',
    endedDaysAgo: 22,
    askUsd: 5_000_000,
    valuationUsd: 40_000_000,
    checkUsd: null,
    deployedUsd: 0,
    stages: [
      { enteredDaysAgo: 64 },
      { enteredDaysAgo: 62 },
      { enteredDaysAgo: 55 },
      {
        enteredDaysAgo: 40,
        summary: 'Good product, real customers. Price is far above what the numbers support and the founder will not move.',
        docs: [
          { slot: 'financials', name: 'Ledgerline_financials.xlsx', sizeKb: 300, by: 'daniel', daysAgo: 36 },
          { slot: 'cap_table', name: 'Ledgerline_cap_table.xlsx', sizeKb: 88, by: 'daniel', daysAgo: 35 },
        ],
      },
    ],
  },
  {
    id: 'mossbank-materials',
    name: 'Mossbank Materials',
    oneLiner: 'Low-carbon additive that cuts cement emissions',
    vertical: 'Climate',
    ownerId: 'priya',
    founderName: 'Ada Lindqvist',
    founderEmail: 'ada@mossbank.example',
    monogramColor: 'sage',
    receivedDaysAgo: 300,
    status: 'portfolio',
    endedDaysAgo: 180,
    askUsd: 2_500_000,
    valuationUsd: 12_000_000,
    checkUsd: 1_500_000,
    deployedUsd: 1_500_000,
    stages: [
      { enteredDaysAgo: 300 },
      { enteredDaysAgo: 298 },
      { enteredDaysAgo: 290 },
      { enteredDaysAgo: 279 },
      { enteredDaysAgo: 240 },
      { enteredDaysAgo: 228 },
      { enteredDaysAgo: 205 },
    ],
  },
]

export interface SeedData {
  companies: Company[]
  inboundEmail: InboundEmail
}

/** Builds the demo data with dates relative to `now`, so day counts look the same on any demo day. */
export function makeSeed(now: Date = new Date()): SeedData {
  return {
    companies: PLANS.map((plan) => buildCompany(plan, now)),
    inboundEmail: makeInboundEmail(now),
  }
}
