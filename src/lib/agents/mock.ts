import { STAGES } from '../../data/stages'
import { personName } from '../../data/seed'
import type { AgentRun, DraftDoc, Finding } from '../../data/types'
import { formatUsd, percent } from '../format'
import { acceptedEarlierRuns, roomFile, slide, suggestedCheck } from './context'
import type { AgentInput } from './context'

export type AgentOutput = Pick<AgentRun, 'summary' | 'findings' | 'drafts' | 'nextSteps'> & { proposedCheckUsd?: number }

/*
 * Deterministic mock agents. They build drafts from this company's own deck, data room, and records,
 * so the demo runs with no network. The live agent (live.ts) follows edited instructions and chat context;
 * the mock lists them in each draft so the user can see what a live run would use.
 */

function prefix(input: AgentInput): string {
  return input.company.name.replace(/[^A-Za-z0-9]/g, '') || 'Company'
}

function inputsFooter(input: AgentInput): string {
  const lines = ['', '---', `Instructions: ${input.instructionsEdited ? 'edited for this company' : 'default'}.`]
  if (input.chatNotes.length) lines.push('Team context considered:', ...input.chatNotes.map((n) => `- ${n}`))
  return lines.join('\n')
}

function bullets(lines: string[] | undefined): string {
  return lines && lines.length ? lines.map((l) => `- ${l}`).join('\n') : '- Not in the deck'
}

function parseUsd(text: string): number | null {
  const m = text.match(/\$([\d.]+)\s*([KM])/i)
  if (!m) return null
  return Number(m[1]) * (m[2].toUpperCase() === 'M' ? 1_000_000 : 1_000)
}

function deckArr(input: AgentInput): number | null {
  const line = slide(input.company, 'Traction')?.lines.find((l) => /ARR/i.test(l))
  return line ? parseUsd(line) : null
}

/* ---------- Inbound ---------- */

function intake(input: AgentInput): AgentOutput {
  const c = input.company
  const findings: Finding[] = []
  if (!c.deck) findings.push({ level: 'flag', text: 'No deck on file. Ask the founder for one before the screen.', sources: ['Pitch email'] })
  const traction = slide(c, 'Traction')?.lines ?? []
  if (traction.length) findings.push({ level: 'note', text: `Claims to verify in diligence: ${traction.join('; ')}.`, sources: ['Deck slide: Traction'] })
  if (!c.valuationUsd) findings.push({ level: 'flag', text: 'No valuation stated.', sources: ['Pitch email'] })
  return {
    summary: `${c.name} is a ${c.round} pitch from ${c.founderName}: ${c.oneLiner}. Raising ${formatUsd(c.askUsd)}${
      c.valuationUsd ? ` at ${formatUsd(c.valuationUsd)} post` : ''
    }. Routed to ${personName(c.ownerId)} (${c.vertical}).`,
    findings,
    drafts: [],
    nextSteps: ['Confirm the owner and move to Screen'],
  }
}

/* ---------- Screen ---------- */

function thesis(input: AgentInput): AgentOutput {
  const c = input.company
  const fund = input.fund
  const p = prefix(input)
  const check = suggestedCheck(c, fund)
  const ownership = c.valuationUsd ? check / c.valuationUsd : null
  const arr = deckArr(input)
  const multiple = arr && c.valuationUsd ? c.valuationUsd / arr : null
  const intro = input.email?.mock.introBy ?? null

  const onePager = [
    `# ${c.name}: one-page summary`,
    `${c.oneLiner}. ${c.round} round. Founder: ${c.founderName}.`,
    '## Problem',
    bullets(slide(c, 'The problem')?.lines),
    '## Product',
    bullets(slide(c, 'What we do')?.lines),
    '## Traction',
    bullets(slide(c, 'Traction')?.lines),
    '## Market',
    bullets(slide(c, 'Market')?.lines),
    '## Team',
    bullets(slide(c, 'Team')?.lines),
    '## Ask',
    `Raising ${formatUsd(c.askUsd)}${c.valuationUsd ? ` at ${formatUsd(c.valuationUsd)} post-money` : ''}.`,
    inputsFooter(input),
  ].join('\n\n')

  const rows: [string, boolean, string][] = [
    ['Vertical in focus', true, `${c.vertical} is one of the fund's verticals.`],
    ['Round', true, `${c.round}. The fund can invest from Seed to Pre-IPO.`],
    [
      'Check size fits',
      check >= fund.checkMinUsd && check <= fund.checkMaxUsd,
      `Suggested check ${formatUsd(check)}, inside ${formatUsd(fund.checkMinUsd)} to ${formatUsd(fund.checkMaxUsd)}.`,
    ],
    ['Ownership', ownership !== null && ownership >= 0.05, ownership !== null ? `${percent(ownership)} at the stated post-money.` : 'No valuation stated.'],
    [
      'Valuation versus traction',
      multiple !== null && multiple <= 40,
      multiple !== null ? `${multiple.toFixed(0)}x the ARR claimed in the deck.` : 'No ARR in the deck to compare.',
    ],
    ['Warm introduction', Boolean(intro), intro ? `Introduced by ${intro}.` : 'Cold inbound.'],
  ]
  const checklist = [
    `# ${c.name}: thesis fit checklist`,
    rows.map(([label, ok, why]) => `- [${ok ? 'x' : ' '}] **${label}.** ${why}`).join('\n'),
    inputsFooter(input),
  ].join('\n\n')

  const findings: Finding[] = rows
    .filter(([, ok]) => !ok)
    .map(([label, , why]) => ({ level: 'flag' as const, text: `${label}: ${why}`, sources: ['Pitch deck', 'Fund settings'] }))
  if (!c.deck) findings.push({ level: 'flag', text: 'No deck on file, so the summary uses deal fields only.', sources: ['Company record'] })

  const passed = rows.filter(([, ok]) => ok).length
  return {
    summary: `Fits ${passed} of ${rows.length} thesis checks. Suggested check ${formatUsd(check)}${
      ownership !== null ? ` for about ${percent(ownership)}` : ''
    }.`,
    findings,
    drafts: [
      { slot: 'one_pager', name: `${p}_one_page_summary.md`, content: onePager },
      { slot: 'thesis_fit', name: `${p}_thesis_fit_checklist.md`, content: checklist },
    ],
    nextSteps: ['Book a first call with the founder'],
  }
}

/* ---------- First call ---------- */

function call(input: AgentInput): AgentOutput {
  const c = input.company
  const p = prefix(input)
  const bio = roomFile(c, (f) => /bio/i.test(f.name))
  const transcript = roomFile(c, (f) => /transcript/i.test(f.name))
  const team = slide(c, 'Team')?.lines

  const background = [
    `# ${c.founderName}: founder background`,
    bio ? bio.content : team ? `From the deck's team slide:\n\n${bullets(team)}` : 'No bio or team slide on file. Ask the founder for one.',
    inputsFooter(input),
  ].join('\n\n')

  const drafts: DraftDoc[] = [{ slot: 'founder_background', name: `${p}_founder_background.md`, content: background }]
  const findings: Finding[] = []
  const nextSteps: string[] = []

  if (transcript) {
    const pairs = transcript.content
      .split('\n')
      .filter((l) => /^\w[\w ]*: /.test(l))
      .map((l) => `- ${l}`)
    drafts.push({
      slot: 'call_notes',
      name: `${p}_call_notes.md`,
      content: [`# ${c.name}: first call notes`, `Summarized from ${transcript.name}.`, pairs.join('\n'), inputsFooter(input)].join('\n\n'),
    })
    for (const check of c.claimChecks.filter((k) => !k.matches && /transcript/i.test(k.foundIn))) {
      findings.push({
        level: 'flag',
        text: `On the call the founder qualified a deck claim. ${check.claim}: deck says "${check.claimed}"; call and references say "${check.found}".`,
        sources: [check.claimedIn, transcript.name],
      })
    }
    nextSteps.push('Decide whether the call clears the bar for diligence')
  } else {
    const claims = slide(c, 'Traction')?.lines ?? []
    drafts.push({
      slot: null,
      name: `${p}_call_prep_questions.md`,
      content: [
        `# ${c.name}: questions for the first call`,
        [
          ...claims.map((cl) => `How exactly is "${cl}" measured, and over what period?`),
          'Who is the buyer, and who signs the contract?',
          'What does a customer pay in year one, and what drives expansion?',
          'Who are the closest competitors, and why do customers pick you?',
          'What would you do with the round, month by month?',
          'Who else is in the round, and who leads?',
        ]
          .slice(0, 10)
          .map((q, i) => `${i + 1}. ${q}`)
          .join('\n'),
        inputsFooter(input),
      ].join('\n\n'),
    })
    findings.push({ level: 'note', text: 'No call transcript in the data room yet. Upload your own notes after the call.', sources: ['Data room'] })
    nextSteps.push('Hold the call and upload notes or a transcript')
  }

  return {
    summary: transcript
      ? `Call notes drafted from the transcript. ${findings.length} deck claim${findings.length === 1 ? '' : 's'} qualified by the founder.`
      : 'Founder background and call questions drafted. Call notes still needed.',
    findings,
    drafts,
    nextSteps,
  }
}

/* ---------- Diligence ---------- */

function diligence(input: AgentInput): AgentOutput {
  const c = input.company
  const p = prefix(input)
  if (!c.dataRoom.length) {
    return {
      summary: 'No data room shared yet, so nothing could be checked.',
      findings: [{ level: 'flag', text: 'No data room on file. Request financials, cap table, and references.', sources: ['Data room'] }],
      drafts: [
        {
          slot: null,
          name: `${p}_data_request_DRAFT.md`,
          content: `# Data request (draft, not sent)\n\nPlease share: monthly financials, cap table, and two customer references.\n\nCairn cannot send email. Copy this into your own mail if you want to use it.${inputsFooter(input)}`,
        },
      ],
      nextSteps: ['Ask the founder for a data room'],
    }
  }

  const filed: DraftDoc[] = c.dataRoom
    .filter((f) => f.slot)
    .map((f) => ({ slot: f.slot, name: f.name, content: f.content, fromDataRoom: true }))
  const mismatches = c.claimChecks.filter((k) => !k.matches)
  const confirmed = c.claimChecks.filter((k) => k.matches)

  const findings: Finding[] = [
    ...mismatches.map((k) => ({
      level: 'flag' as const,
      text: `${k.claim}: claimed "${k.claimed}", but the data room shows "${k.found}".`,
      sources: [k.claimedIn, k.foundIn],
    })),
    ...confirmed.map((k) => ({ level: 'note' as const, text: `${k.claim} checks out: ${k.found}.`, sources: [k.claimedIn, k.foundIn] })),
  ]

  const productDoc = roomFile(c, (f) => !f.slot && /product|model|tech/i.test(f.name))
  const notes = [
    `# ${c.name}: market and tech notes`,
    '## Market (from the deck)',
    bullets(slide(c, 'Market')?.lines),
    '## Product and technology',
    productDoc ? productDoc.content : bullets(slide(c, 'What we do')?.lines),
    '## Claims checked',
    c.claimChecks.map((k) => `- ${k.matches ? 'Confirmed' : 'Mismatch'}: ${k.claim}. Claimed ${k.claimed}; found ${k.found} (${k.foundIn}).`).join('\n'),
    inputsFooter(input),
  ].join('\n\n')

  const request = [
    `# Data request to ${c.founderName} (draft, not sent)`,
    'Cairn cannot send email. Copy this into your own mail if you want to use it.',
    `Hi ${c.founderName.split(' ')[0]},`,
    'Thanks for sharing the data room. A few things we would like to reconcile:',
    mismatches.length
      ? mismatches.map((k, i) => `${i + 1}. ${k.claim}: the deck says ${k.claimed}, and the data room shows ${k.found}. Could you walk us through the difference?`).join('\n')
      : '1. Everything we checked lines up. Could you share the latest monthly numbers?',
    inputsFooter(input),
  ].join('\n\n')

  return {
    summary: `Filed ${filed.length} data room files. Checked ${c.claimChecks.length} claims: ${mismatches.length} mismatch${
      mismatches.length === 1 ? '' : 'es'
    }, ${confirmed.length} confirmed.`,
    findings,
    drafts: [...filed, { slot: 'market_tech', name: `${p}_market_and_tech_notes.md`, content: notes }, { slot: null, name: `${p}_data_request_DRAFT.md`, content: request }],
    nextSteps: mismatches.length ? ['Resolve each flagged mismatch with the founder before IC'] : ['Send to IC'],
  }
}

/* ---------- IC review ---------- */

function memo(input: AgentInput): AgentOutput {
  const c = input.company
  const p = prefix(input)
  const check = c.checkUsd ?? suggestedCheck(c, input.fund)
  const ownership = c.valuationUsd ? check / c.valuationUsd : null
  const earlier = acceptedEarlierRuns(c, 'ic_review')
  const flags = earlier.flatMap(({ run }) => run.findings.filter((f) => f.level === 'flag'))
  const summaries = STAGES.filter((s) => s.id !== 'ic_review' && s.id !== 'term_sheet' && s.id !== 'close')
    .map((s) => (c.stages[s.id].summary ? `- ${s.label}: ${c.stages[s.id].summary.replace(/\n+/g, ' ')}` : ''))
    .filter(Boolean)

  const memoDoc = [
    `# IC memo: ${c.name}`,
    `**Recommendation:** invest ${formatUsd(check)} in the ${formatUsd(c.askUsd)} ${c.round} round${
      c.valuationUsd ? ` at ${formatUsd(c.valuationUsd)} post-money (${ownership !== null ? percent(ownership) : '-'} ownership)` : ''
    }${flags.length ? `, subject to resolving ${flags.length} open diligence flag${flags.length === 1 ? '' : 's'}` : ''}.`,
    `## Company\n${c.oneLiner}. Founder ${c.founderName}. Owner ${personName(c.ownerId)}.`,
    `## Traction\n${bullets(slide(c, 'Traction')?.lines)}`,
    `## What each stage found\n${summaries.join('\n') || '- No stage summaries yet.'}`,
    `## Open flags\n${flags.length ? flags.map((f) => `- ${f.text} (${f.sources.join('; ')})`).join('\n') : '- None recorded.'}`,
    `## Reserves\nAt a ${c.round} entry the fund reserves ${input.fund.reserveRatios[c.round]}x the initial check: ${formatUsd(
      check * input.fund.reserveRatios[c.round],
    )} for follow-ons.`,
    inputsFooter(input),
  ].join('\n\n')

  const terms = [
    `# Proposed terms: ${c.name}`,
    `- Investment: ${formatUsd(check)}`,
    `- Round size: ${formatUsd(c.askUsd)}`,
    `- Post-money valuation: ${formatUsd(c.valuationUsd)}`,
    `- Security: ${c.round === 'Seed' ? 'Seed Preferred' : `${c.round} Preferred`}, 1x non-participating liquidation preference`,
    '- Board: one observer seat',
    '- Pro rata rights in the next round',
    '- Quarterly financial reporting',
    inputsFooter(input),
  ].join('\n')

  return {
    summary: `Memo recommends ${formatUsd(check)}${ownership !== null ? ` for ${percent(ownership)}` : ''}. ${flags.length} open flag${
      flags.length === 1 ? '' : 's'
    } carried from earlier stages.`,
    findings: flags.length
      ? [{ level: 'flag', text: `${flags.length} diligence flag${flags.length === 1 ? ' is' : 's are'} still open and listed in the memo.`, sources: ['Accepted agent findings'] }]
      : [{ level: 'note', text: 'No open flags were accepted from earlier stages.', sources: ['Accepted agent findings'] }],
    drafts: [
      { slot: 'ic_memo', name: `${p}_IC_memo.md`, content: memoDoc },
      { slot: 'proposed_terms', name: `${p}_proposed_terms.md`, content: terms },
    ],
    nextSteps: ['Put the memo on the next partner meeting agenda'],
    proposedCheckUsd: check,
  }
}

/* ---------- Term sheet ---------- */

function terms(input: AgentInput): AgentOutput {
  const c = input.company
  const p = prefix(input)
  const check = c.checkUsd ?? suggestedCheck(c, input.fund)
  const proposed = c.stages.ic_review.documents.find((d) => d.requiredSlot === 'proposed_terms')
  const findings: Finding[] = []
  if (!proposed) findings.push({ level: 'flag', text: 'No proposed terms on file from IC review.', sources: ['IC review documents'] })
  else if (proposed.content && !proposed.content.includes(formatUsd(check)))
    findings.push({ level: 'flag', text: `Check of ${formatUsd(check)} differs from the IC proposed terms.`, sources: [proposed.name] })
  else findings.push({ level: 'note', text: 'Draft matches the IC proposed terms.', sources: [proposed.name] })

  const sheet = [
    `# Term sheet (draft): ${c.name}`,
    'Non-binding except for confidentiality.',
    `- Investor: ${input.fund.name}`,
    `- Amount: ${formatUsd(check)} of a ${formatUsd(c.askUsd)} ${c.round} round`,
    `- Post-money valuation: ${formatUsd(c.valuationUsd)}`,
    '- Security: Preferred stock, 1x non-participating liquidation preference',
    '- Board: one observer seat for the investor',
    '- Pro rata: right to keep ownership in the next round',
    '- Information rights: quarterly financials, annual budget',
    '- Expiry: 14 days from issue',
    inputsFooter(input),
  ].join('\n')

  return {
    summary: `Term sheet drafted at ${formatUsd(check)}. The signed copy must come from the founder.`,
    findings,
    drafts: [{ slot: 'term_sheet_draft', name: `${p}_term_sheet_DRAFT.md`, content: sheet }],
    nextSteps: ['Share the draft with the founder from your own email', 'Upload the signed term sheet'],
  }
}

/* ---------- Close ---------- */

function closing(input: AgentInput): AgentOutput {
  const c = input.company
  const p = prefix(input)
  const findings: Finding[] = c.checkUsd
    ? [{ level: 'note', text: `The wire must be exactly ${formatUsd(c.checkUsd)}. Check it against the wire confirmation before approving.`, sources: ['Approved check'] }]
    : [{ level: 'flag', text: 'No approved check on file. Set it before funds go out.', sources: ['Company record'] }]
  const signed = c.stages.term_sheet.documents.some((d) => d.requiredSlot === 'term_sheet_signed')
  if (!signed) findings.push({ level: 'flag', text: 'No signed term sheet on file.', sources: ['Term sheet documents'] })

  const list = [
    `# Closing checklist: ${c.name}`,
    ['Stock purchase agreement signed by both sides', 'Investor rights agreement', 'Board consent and charter amendment filed', `Wire instructions verified by phone with ${c.founderName}`, `Wire of ${formatUsd(c.checkUsd)} sent`, 'Wire confirmation uploaded to Cairn', 'Portfolio onboarding: reporting calendar and board observer']
      .map((t) => `- [ ] ${t}`)
      .join('\n'),
    inputsFooter(input),
  ].join('\n\n')

  return {
    summary: 'Closing checklist drafted. Final legal docs and the wire confirmation must be uploaded by a person.',
    findings,
    drafts: [{ slot: null, name: `${p}_closing_checklist.md`, content: list }],
    nextSteps: ['Upload final legal docs', 'Upload the wire confirmation'],
  }
}

const BY_STAGE = {
  inbound: intake,
  screen: thesis,
  first_call: call,
  diligence,
  ic_review: memo,
  term_sheet: terms,
  close: closing,
} satisfies Record<(typeof STAGES)[number]['id'], (input: AgentInput) => AgentOutput>

export function mockAgent(input: AgentInput): AgentOutput {
  return BY_STAGE[input.stage](input)
}
