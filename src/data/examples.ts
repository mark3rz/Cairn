import type { ClaimCheck, DataRoomFile, Deck, InboundEmail, IntakeProposal, MonogramTint } from './types'
import { daysAgo } from '../lib/time'

/*
 * Example inbox: fictional pitch emails, each with a fake deck and a bundled data room.
 * Every person, company, number, and email address here is invented. Domains use .example.
 * Some deck claims deliberately disagree with the data room so the diligence agent has something to catch.
 */

function file(id: string, name: string, slot: string | null, content: string): DataRoomFile {
  return { id, name, slot, content: content.trim(), sizeKb: Math.max(4, Math.round(content.length / 40)) }
}

interface ExampleSpec {
  id: string
  hoursAgo: number
  fromName: string
  fromEmail: string
  subject: string
  body: string
  deck: Deck | null
  mock: IntakeProposal
  dataRoom: DataRoomFile[]
  claimChecks: ClaimCheck[]
  monogramColor: MonogramTint
}

/* ---------- Parcelwise (Industrial) ---------- */

const parcelwiseDeck: Deck = {
  fileName: 'Parcelwise_Seed_Deck.pdf',
  sizeKb: 2150,
  slides: [
    { title: 'Parcelwise', lines: ['AI routing for last-mile delivery fleets', 'Seed round, December 2026', 'Aisha Karim, Founder and CEO'] },
    {
      title: 'The problem',
      lines: [
        'About 1 in 8 parcels fails on the first delivery attempt',
        'Each failed attempt costs a fleet $12 to $18 in driver time and re-delivery',
        'Route plans are fixed at 6 AM and ignore what happens during the day',
      ],
    },
    {
      title: 'What we do',
      lines: [
        'Re-sequences every driver\'s stops through the day',
        'Uses live traffic, driver location, and each customer\'s delivery window',
        'Plugs into the fleet\'s existing dispatch tool in under a week',
      ],
    },
    {
      title: 'Traction',
      lines: ['9 fleet customers live, 12 to 140 vans each', '$410K ARR, about 15% month-over-month growth', '23% fewer failed first-attempt deliveries'],
    },
    {
      title: 'Market',
      lines: ['US last-mile delivery spend: about $70B a year', 'Starting with regional couriers of 10 to 200 vans', 'Next: grocery and pharmacy delivery'],
    },
    { title: 'Business model', lines: ['$45 per van per month', 'Annual contracts, billed quarterly', '68% gross margin, rising with scale'] },
    {
      title: 'Team',
      lines: ['Aisha Karim, CEO: 7 years running courier operations', 'Sam Ortiz, CTO: routing engineer at a ride-hailing company', '6 full-time staff'],
    },
    { title: 'The ask', lines: ['Raising $3M seed at $14M post-money', '18 months of runway', 'Grow sales from 1 to 4 reps and launch grocery'] },
  ],
}

const parcelwiseRoom: DataRoomFile[] = [
  file(
    'pw-fin',
    'Parcelwise_financials_2026.csv',
    'financials',
    `
month,arr_usd,paying_customers,pilot_customers,vans_billed,gross_margin_pct,monthly_burn_usd
2026-06,212000,4,2,392,61,88000
2026-07,251000,5,2,465,63,91000
2026-08,289000,6,2,535,64,95000
2026-09,318000,7,1,590,66,98000
2026-10,352000,7,2,652,67,101000
2026-11,386000,8,1,715,68,104000
`,
  ),
  file(
    'pw-cap',
    'Parcelwise_cap_table.csv',
    'cap_table',
    `
holder,class,shares,pct_fully_diluted
Aisha Karim,Common,4100000,51.3
Sam Ortiz,Common,2460000,30.8
Angel investors (6),SAFE converted to Preferred,800000,10.0
Option pool,Options,640000,8.0
Note: pro forma for this round assumes $3M at $14M post-money.
`,
  ),
  file(
    'pw-refs',
    'Parcelwise_customer_references.md',
    'customer_refs',
    `
# Customer references (shared by the founder)

Brightline Couriers, ops director, 60 vans. Live 8 months.
"Failed first attempts are down about 15 percent. Drivers trust the re-routing now."

Metro Fresh Grocery, logistics lead, 25 vans. Pilot, 3 months.
"In our pilot zone we saw 23 percent fewer failed first attempts. Not rolled out fleet-wide yet."

Harbor Parcel Co, COO, 140 vans. Live 5 months.
"Setup took four days. Support is fast. We would renew."
`,
  ),
  file(
    'pw-product',
    'Parcelwise_product_overview.md',
    null,
    `
# Product overview

Planner: re-sequences remaining stops every 10 minutes using traffic, driver GPS, and delivery windows.
Integrations: three common dispatch tools; CSV import for the rest.
Data: route history from 9 fleets, about 1.4M stops.
Risks noted by the team: map data costs rise with volume; two larger competitors sell routing as part of full dispatch suites.
`,
  ),
  file(
    'pw-bio',
    'Aisha_Karim_bio.md',
    null,
    `
# Aisha Karim, Founder and CEO

- 7 years at Northline Express, a regional courier, rising from dispatcher to head of operations for 300 vans.
- Built the company's first route-planning spreadsheet tools.
- BS in Industrial Engineering.
- First-time founder. Introduced by Leo Marsh, who invested as an angel.
`,
  ),
  file(
    'pw-call',
    'Parcelwise_first_call_transcript.md',
    null,
    `
# First call transcript (excerpt)

Mark: How many customers are paying today?
Aisha: Nine are live. Eight are paying, Metro Fresh is still in a paid-for-results pilot.
Mark: And the 23 percent number?
Aisha: That is from Metro Fresh's pilot zone. Across all customers it is closer to 15 to 20.
Mark: What does churn look like?
Aisha: No customer has left. One shrank from 40 vans to 25 after losing a contract.
Mark: Why now for grocery?
Aisha: Two grocery chains asked us. Delivery windows are tighter, so routing matters more.
`,
  ),
]

const parcelwiseChecks: ClaimCheck[] = [
  {
    claim: 'Customers live',
    claimed: '9 fleet customers live',
    claimedIn: 'Pitch email; deck slide 4',
    found: '8 paying and 1 pilot in November',
    foundIn: 'Parcelwise_financials_2026.csv',
    matches: false,
  },
  {
    claim: 'ARR',
    claimed: '$410K ARR',
    claimedIn: 'Pitch email; deck slide 4',
    found: '$386K ARR in November',
    foundIn: 'Parcelwise_financials_2026.csv',
    matches: false,
  },
  {
    claim: 'Failed first-attempt deliveries',
    claimed: '23% fewer across customers',
    claimedIn: 'Pitch email; deck slide 4',
    found: '23% in one pilot zone; about 15% at the largest live customer',
    foundIn: 'Parcelwise_customer_references.md; first call transcript',
    matches: false,
  },
  {
    claim: 'Round terms',
    claimed: '$3M at $14M post-money',
    claimedIn: 'Pitch email; deck slide 8',
    found: '$3M at $14M post-money',
    foundIn: 'Parcelwise_cap_table.csv',
    matches: true,
  },
  {
    claim: 'Gross margin',
    claimed: '68% gross margin',
    claimedIn: 'Deck slide 6',
    found: '68% in November',
    foundIn: 'Parcelwise_financials_2026.csv',
    matches: true,
  },
]

/* ---------- Tidewater Analytics (Climate) ---------- */

const tidewaterDeck: Deck = {
  fileName: 'Tidewater_Analytics_Deck.pdf',
  sizeKb: 1780,
  slides: [
    { title: 'Tidewater Analytics', lines: ['Street-level flood risk for property insurers', 'Seed, December 2026'] },
    { title: 'The problem', lines: ['Flood maps are years out of date', 'Insurers price whole zip codes the same', 'Losses from flooding rose sharply over the last decade'] },
    { title: 'What we do', lines: ['A flood risk score for every address', 'Built from rainfall, drainage, elevation, and past claims', 'Delivered by API into underwriting tools'] },
    { title: 'Traction', lines: ['3 insurers live', '$240K ARR', 'Backtested on 12 years of claims data'] },
    { title: 'Market', lines: ['US homeowners insurance premiums: about $150B a year', 'Start with regional carriers in coastal states'] },
    { title: 'Business model', lines: ['Per-quote API pricing with annual minimums', 'Average contract $80K a year'] },
    { title: 'Team', lines: ['Lena Morales, CEO: catastrophe modeler, 9 years', 'Theo Park, CTO: geospatial engineer'] },
    { title: 'The ask', lines: ['$2M seed at $10M post-money', 'Hire 3 engineers and a carrier sales lead'] },
  ],
}

const tidewaterRoom: DataRoomFile[] = [
  file(
    'tw-fin',
    'Tidewater_financials.csv',
    'financials',
    `
month,arr_usd,paying_insurers,pilot_insurers,monthly_burn_usd
2026-08,120000,1,1,52000
2026-09,140000,1,2,54000
2026-10,160000,1,2,55000
2026-11,180000,1,2,57000
Note: pilots are unpaid until conversion.
`,
  ),
  file(
    'tw-cap',
    'Tidewater_cap_table.csv',
    'cap_table',
    `
holder,class,pct_fully_diluted
Lena Morales,Common,46
Theo Park,Common,34
Climate pre-seed fund,SAFE,10
Option pool,Options,10
`,
  ),
  file(
    'tw-refs',
    'Tidewater_customer_references.md',
    'customer_refs',
    `
# References

Gulfshore Mutual, chief underwriter. Paying since February.
"Scores line up with our own losses better than the public maps."

Coastal Home Insurance, head of pricing. Unpaid pilot since September.
"Promising. We have not decided on a contract."
`,
  ),
  file(
    'tw-tech',
    'Tidewater_model_notes.md',
    null,
    `
# Model notes

Backtest: 12 years of claims from one carrier, 2014 to 2025.
Validated in 4 coastal states. Inland coverage is limited.
`,
  ),
]

const tidewaterChecks: ClaimCheck[] = [
  {
    claim: 'Insurers live',
    claimed: '3 insurers live',
    claimedIn: 'Pitch email; deck slide 4',
    found: '1 paying insurer and 2 unpaid pilots',
    foundIn: 'Tidewater_financials.csv',
    matches: false,
  },
  { claim: 'ARR', claimed: '$240K ARR', claimedIn: 'Deck slide 4', found: '$180K ARR in November', foundIn: 'Tidewater_financials.csv', matches: false },
  {
    claim: 'Backtest',
    claimed: '12 years of claims data',
    claimedIn: 'Deck slide 4',
    found: '12 years, but from a single carrier',
    foundIn: 'Tidewater_model_notes.md',
    matches: true,
  },
]

/* ---------- Copperline Payroll (Fintech) ---------- */

const copperlineDeck: Deck = {
  fileName: 'Copperline_Seed_Deck.pdf',
  sizeKb: 1420,
  slides: [
    { title: 'Copperline', lines: ['Earned wage access for restaurant workers', 'Seed, December 2026'] },
    { title: 'The problem', lines: ['Hourly staff wait two weeks to be paid', 'Payday loans fill the gap at high cost', 'Restaurants lose staff over pay timing'] },
    { title: 'What we do', lines: ['Workers draw earned wages after each shift', 'Flat $2 fee, no interest', 'Syncs with restaurant point-of-sale and payroll'] },
    { title: 'Traction', lines: ['120 restaurants, 3,100 active workers', '$96K monthly revenue', 'Under 2% monthly restaurant churn'] },
    { title: 'Market', lines: ['About 15M US restaurant workers', 'Starting with independent groups of 3 to 30 locations'] },
    { title: 'Team', lines: ['Dev Anand, CEO: ran payroll at a restaurant group', 'Priscilla Wu, CTO: payments engineer'] },
    { title: 'The ask', lines: ['$1.5M seed at $9M post-money', 'Expand to 2 new cities'] },
  ],
}

const copperlineRoom: DataRoomFile[] = [
  file(
    'cl-fin',
    'Copperline_metrics.csv',
    'financials',
    `
month,restaurants_active,restaurants_lost,monthly_churn_pct,monthly_revenue_usd
2026-08,104,5,4.6,78000
2026-09,110,5,4.5,84000
2026-10,116,5,4.4,90000
2026-11,120,5,4.2,96000
`,
  ),
  file(
    'cl-cap',
    'Copperline_cap_table.csv',
    'cap_table',
    `
holder,class,pct_fully_diluted
Dev Anand,Common,55
Priscilla Wu,Common,30
Option pool,Options,15
`,
  ),
  file(
    'cl-refs',
    'Copperline_customer_references.md',
    'customer_refs',
    `
# References

Saltgrass Hospitality, 12 locations. "Turnover is down since we launched it."
Juniper Street Cafe, 3 locations. "Staff love it. Setup was rough with our old payroll system."
`,
  ),
]

const copperlineChecks: ClaimCheck[] = [
  { claim: 'Restaurants', claimed: '120 restaurants', claimedIn: 'Deck slide 4', found: '120 active in November', foundIn: 'Copperline_metrics.csv', matches: true },
  {
    claim: 'Restaurant churn',
    claimed: 'Under 2% monthly',
    claimedIn: 'Pitch email; deck slide 4',
    found: '4.2% to 4.6% monthly',
    foundIn: 'Copperline_metrics.csv',
    matches: false,
  },
  { claim: 'Revenue', claimed: '$96K monthly revenue', claimedIn: 'Deck slide 4', found: '$96K in November', foundIn: 'Copperline_metrics.csv', matches: true },
]

/* ---------- Halcyon Evals (AI Infra) ---------- */

const halcyonDeck: Deck = {
  fileName: 'Halcyon_Evals_Deck.pdf',
  sizeKb: 2630,
  slides: [
    { title: 'Halcyon Evals', lines: ['Regression testing for AI features', 'Seed+, December 2026'] },
    { title: 'The problem', lines: ['Teams ship prompt and model changes with no test suite', 'Quality drops are found by customers'] },
    { title: 'What we do', lines: ['Test sets built from real traffic', 'Every change scored before it ships', 'Runs in CI'] },
    { title: 'Traction', lines: ['Used by 40 companies', '$1.2M ARR', 'Net revenue retention 140%'] },
    { title: 'Team', lines: ['Mara Lindgren, CEO: ML platform lead', 'Joel Achebe, CTO: built test tooling at a developer tools company'] },
    { title: 'The ask', lines: ['$4M at $20M post-money', 'Self-serve tier and enterprise security work'] },
  ],
}

const halcyonRoom: DataRoomFile[] = [
  file(
    'hc-fin',
    'Halcyon_revenue_breakdown.csv',
    'financials',
    `
line,annualized_usd,customers
Subscriptions,900000,12
One-off setup services,300000,5
Free tier,0,28
Total,1200000,40 accounts
`,
  ),
  file(
    'hc-cap',
    'Halcyon_cap_table.csv',
    'cap_table',
    `
holder,class,pct_fully_diluted
Mara Lindgren,Common,38
Joel Achebe,Common,32
Pre-seed investors,Preferred,18
Option pool,Options,12
`,
  ),
  file(
    'hc-refs',
    'Halcyon_customer_references.md',
    'customer_refs',
    `
# References

Lumen Support AI, head of engineering. "Caught two bad prompt changes before release."
Fernway Docs, CTO. "Good product. We pay for setup help; the subscription is small for now."
`,
  ),
]

const halcyonChecks: ClaimCheck[] = [
  {
    claim: 'Customers',
    claimed: 'Used by 40 companies',
    claimedIn: 'Deck slide 4',
    found: '12 paying subscriptions; 28 on the free tier',
    foundIn: 'Halcyon_revenue_breakdown.csv',
    matches: false,
  },
  {
    claim: 'ARR',
    claimed: '$1.2M ARR',
    claimedIn: 'Pitch email; deck slide 4',
    found: '$900K recurring plus $300K one-off services',
    foundIn: 'Halcyon_revenue_breakdown.csv',
    matches: false,
  },
]

/* ---------- The inbox ---------- */

const SPECS: ExampleSpec[] = [
  {
    id: 'email_parcelwise',
    hoursAgo: 2,
    fromName: 'Aisha Karim',
    fromEmail: 'aisha@parcelwise.example',
    subject: 'Parcelwise: AI routing for last-mile delivery fleets (Seed, raising $3M)',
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
    deck: parcelwiseDeck,
    monogramColor: 'sky',
    mock: {
      isPitch: true,
      confidence: 0.97,
      classificationReason: 'Founder describes a product, traction, and a round size, with a deck attached.',
      name: 'Parcelwise',
      round: 'Seed',
      oneLiner: 'AI routing for last-mile delivery fleets',
      vertical: 'Industrial',
      ownerId: 'mark',
      askUsd: 3_000_000,
      valuationUsd: 14_000_000,
      reasons: {
        name: 'Named in the subject line and signature.',
        vertical: 'Logistics software for delivery fleets maps to Industrial.',
        ownerId: 'Mark Dillemuth covers Industrial and has open capacity.',
        askUsd: 'Subject and body both say raising $3M.',
        valuationUsd: 'Body says $14M post-money.',
      },
      claims: ['9 fleet customers live', '$410K ARR', '23 percent fewer failed first-attempt deliveries', 'Raising $3M at $14M post-money'],
      introBy: 'Leo Marsh',
    },
    dataRoom: parcelwiseRoom,
    claimChecks: parcelwiseChecks,
  },
  {
    id: 'email_tidewater',
    hoursAgo: 5,
    fromName: 'Lena Morales',
    fromEmail: 'lena@tidewater.example',
    subject: 'Tidewater Analytics: flood risk scores for insurers, $2M seed',
    body: [
      'Hello,',
      'I run Tidewater Analytics. We give property insurers a flood risk score for every address, built from rainfall, drainage, elevation, and past claims.',
      'Three insurers are live and we are at $240K ARR. Our model is backtested on 12 years of claims.',
      'We are raising $2M at $10M post. Deck attached.',
      'Thanks,\nLena Morales',
    ].join('\n\n'),
    deck: tidewaterDeck,
    monogramColor: 'sage',
    mock: {
      isPitch: true,
      confidence: 0.95,
      classificationReason: 'Describes a product, customers, revenue, and a raise, with a deck attached.',
      name: 'Tidewater Analytics',
      round: 'Seed',
      oneLiner: 'Street-level flood risk scores for property insurers',
      vertical: 'Climate',
      ownerId: 'mariajose',
      askUsd: 2_000_000,
      valuationUsd: 10_000_000,
      reasons: {
        name: 'Named in the subject line.',
        vertical: 'Climate risk data for insurers maps to Climate.',
        ownerId: 'Mariajosé Pineda González covers climate risk and has capacity.',
        askUsd: 'Subject says $2M seed.',
        valuationUsd: 'Body says $10M post.',
      },
      claims: ['3 insurers live', '$240K ARR', 'Backtested on 12 years of claims'],
      introBy: null,
    },
    dataRoom: tidewaterRoom,
    claimChecks: tidewaterChecks,
  },
  {
    id: 'email_summit',
    hoursAgo: 7,
    fromName: 'Jordan Pike',
    fromEmail: 'jordan@summitforum.example',
    subject: 'Sponsor the Summit Founders Forum 2027?',
    body: [
      'Hi there,',
      'The Summit Founders Forum brings 600 founders and investors together each spring. We have three investor sponsorship packages left, from $8K to $25K.',
      'Would Alder Peak like to see the options?',
      'Best,\nJordan Pike\nPartnerships, Summit Founders Forum',
    ].join('\n\n'),
    deck: null,
    monogramColor: 'stone',
    mock: {
      isPitch: false,
      confidence: 0.94,
      classificationReason: 'An event sponsorship request. No company is raising money.',
      name: 'Summit Founders Forum',
      round: 'Seed',
      oneLiner: 'Event sponsorship request',
      vertical: 'Consumer',
      ownerId: 'tom',
      askUsd: 0,
      valuationUsd: null,
      reasons: {},
      claims: [],
      introBy: null,
    },
    dataRoom: [],
    claimChecks: [],
  },
  {
    id: 'email_copperline',
    hoursAgo: 20,
    fromName: 'Dev Anand',
    fromEmail: 'dev@copperline.example',
    subject: 'Copperline: earned wage access for restaurants (raising $1.5M)',
    body: [
      'Hi Alder Peak,',
      'Copperline lets restaurant workers draw the wages they have earned after each shift, for a flat $2, instead of waiting two weeks or using payday loans.',
      'We are in 120 restaurants with monthly restaurant churn under 2 percent, and $96K in monthly revenue.',
      'Raising $1.5M at $9M post. Deck attached.',
      'Dev Anand\nCEO, Copperline',
    ].join('\n\n'),
    deck: copperlineDeck,
    monogramColor: 'peach',
    mock: {
      isPitch: true,
      confidence: 0.96,
      classificationReason: 'Founder pitch with traction and round size; deck attached.',
      name: 'Copperline',
      round: 'Seed',
      oneLiner: 'Earned wage access for restaurant workers',
      vertical: 'Fintech',
      ownerId: 'emily',
      askUsd: 1_500_000,
      valuationUsd: 9_000_000,
      reasons: {
        name: 'Named in the subject line and signature.',
        vertical: 'Wage access and payments map to Fintech.',
        ownerId: 'Emily Judge has the lightest Fintech load.',
        askUsd: 'Subject says raising $1.5M.',
        valuationUsd: 'Body says $9M post.',
      },
      claims: ['120 restaurants', 'Monthly restaurant churn under 2%', '$96K monthly revenue'],
      introBy: null,
    },
    dataRoom: copperlineRoom,
    claimChecks: copperlineChecks,
  },
  {
    id: 'email_halcyon',
    hoursAgo: 30,
    fromName: 'Mara Lindgren',
    fromEmail: 'mara@halcyonevals.example',
    subject: 'Halcyon Evals: test suites for AI features, $4M round',
    body: [
      'Hi team,',
      'Halcyon builds regression tests for AI features from real traffic and scores every prompt or model change before it ships.',
      'We are used by 40 companies and at $1.2M ARR with 140 percent net revenue retention.',
      'We are raising $4M at $20M post-money. Deck attached; happy to share our data room.',
      'Mara Lindgren\nCEO, Halcyon Evals',
    ].join('\n\n'),
    deck: halcyonDeck,
    monogramColor: 'lilac',
    mock: {
      isPitch: true,
      confidence: 0.97,
      classificationReason: 'Clear pitch: product, metrics, and a $4M raise, with a deck.',
      name: 'Halcyon Evals',
      round: 'Series A',
      oneLiner: 'Regression testing for AI features',
      vertical: 'AI Infra',
      ownerId: 'priya',
      askUsd: 4_000_000,
      valuationUsd: 20_000_000,
      reasons: {
        name: 'Named in the subject line and signature.',
        vertical: 'Developer tooling for AI teams maps to AI Infra.',
        ownerId: 'Priya Raman leads AI Infra.',
        askUsd: 'Subject says $4M round.',
        valuationUsd: 'Body says $20M post-money.',
      },
      claims: ['Used by 40 companies', '$1.2M ARR', '140% net revenue retention'],
      introBy: null,
    },
    dataRoom: halcyonRoom,
    claimChecks: halcyonChecks,
  },
]

export function makeExampleInbox(now: Date): InboundEmail[] {
  return SPECS.map((s) => ({
    id: s.id,
    fromName: s.fromName,
    fromEmail: s.fromEmail,
    to: 'deals@alderpeak.example',
    subject: s.subject,
    receivedAt: daysAgo(s.hoursAgo / 24, now),
    body: s.body,
    deck: s.deck,
    status: 'new',
    companyId: null,
    mock: s.mock,
    dataRoom: s.dataRoom,
    claimChecks: s.claimChecks,
    monogramColor: s.monogramColor,
  }))
}

/** Plain-text version of a deck, for agents and search. */
export function deckText(deck: Deck): string {
  return deck.slides.map((s, i) => `Slide ${i + 1}: ${s.title}\n${s.lines.map((l) => `- ${l}`).join('\n')}`).join('\n\n')
}
