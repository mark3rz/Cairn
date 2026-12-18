import { useState } from 'react'
import type { ReactNode } from 'react'
import { PEOPLE } from '../../data/seed'
import { ROUNDS, VERTICALS } from '../../data/types'
import type { Round, Vertical } from '../../data/types'
import type { IntakeResult } from '../../lib/intake'
import { percent } from '../../lib/format'
import type { IntakeFields } from '../../store/useCairn'
import Button from '../ui/Button'

interface Props {
  result: IntakeResult
  onCreate: (fields: IntakeFields) => void
  onDiscard: () => void
  onArchive: () => void
}

function Field({ label, reason, children }: { label: string; reason?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <div className="mt-1">{children}</div>
      {reason && <span className="mt-1 block text-xs text-ink-500">{reason}</span>}
    </label>
  )
}

const toMillions = (usd: number | null) => (usd === null ? '' : String(usd / 1_000_000))
const fromMillions = (v: string) => (v.trim() === '' ? null : Math.round(Number(v) * 1_000_000))

export default function IntakeForm({ result, onCreate, onDiscard, onArchive }: Props) {
  const [forcePitch, setForcePitch] = useState(false)
  const [f, setF] = useState(result.fields)
  const [ask, setAsk] = useState(toMillions(result.fields.askUsd))
  const [valuation, setValuation] = useState(toMillions(result.fields.valuationUsd))
  const set = <K extends keyof IntakeFields>(key: K, value: IntakeFields[K]) => setF((prev) => ({ ...prev, [key]: value }))

  const askUsd = fromMillions(ask)
  const valuationUsd = fromMillions(valuation)
  const problems = [
    !f.name.trim() && 'Company name',
    !f.founderName.trim() && 'Founder name',
    !/^\S+@\S+\.\S+$/.test(f.founderEmail.trim()) && 'Founder email',
    (askUsd === null || !(askUsd > 0)) && 'Ask',
    valuation.trim() !== '' && !(valuationUsd !== null && valuationUsd > 0) && 'Post-money',
  ].filter((p): p is string => Boolean(p))

  if (!result.isPitch && !forcePitch) {
    return (
      <div className="space-y-4">
        <div className="rounded-card border border-line bg-subtle p-4">
          <div className="flex items-center justify-between">
            <span className="section-heading">Not a pitch</span>
            <span className="text-sm font-semibold text-ink-900">{percent(result.confidence)} confidence</span>
          </div>
          <p className="mt-1 text-sm text-ink-700">{result.classificationReason}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="pass" onClick={() => setForcePitch(true)}>
            It is a pitch, create a deal
          </Button>
          <Button variant="primary" onClick={onArchive}>
            Archive
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-card border border-line bg-subtle p-4">
        <div className="flex items-center justify-between">
          <span className="section-heading">{result.isPitch ? 'Pitch' : 'Not a pitch'}</span>
          <span className="text-sm font-semibold text-ink-900">{percent(result.confidence)} confidence</span>
        </div>
        <p className="mt-1 text-sm text-ink-700">{result.classificationReason}</p>
        {result.quarantined && result.quarantined.length > 0 && (
          <div className="mt-2 rounded-card border border-red/40 bg-white px-3 py-2 text-xs text-ink-700">
            <span className="font-semibold text-red">Hidden instruction removed.</span> These lines tried to instruct an AI, so Cairn
            removed them in code before any agent read the email. Read them yourself before you decide:
            <ul className="mt-1 list-disc pl-4">
              {result.quarantined.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        )}
        {result.bankDetails && (
          <div className="mt-2 rounded-card border border-red/40 bg-white px-3 py-2 text-xs text-ink-700">
            <span className="font-semibold text-red">Bank details in this email.</span> It mentions account or wire details, or says an
            account changed. Treat them as unverified and confirm by phone with a contact you already know.
          </div>
        )}
        <p className="mt-2 text-xs text-ink-500">
          {result.source === 'live' ? 'Read by Claude.' : 'Mocked intake.'} Review every field. Nothing is created until you
          approve.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" reason={result.reasons.name}>
          <input className="field" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="Vertical" reason={result.reasons.vertical}>
          <select className="field" value={f.vertical} onChange={(e) => set('vertical', e.target.value as Vertical)}>
            {VERTICALS.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="One-liner">
            <input className="field" value={f.oneLiner} onChange={(e) => set('oneLiner', e.target.value)} />
          </Field>
        </div>
        <Field label="Round">
          <select className="field" value={f.round} onChange={(e) => set('round', e.target.value as Round)}>
            {ROUNDS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Founder">
          <input className="field" value={f.founderName} onChange={(e) => set('founderName', e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Founder email">
            <input className="field" value={f.founderEmail} onChange={(e) => set('founderEmail', e.target.value)} />
          </Field>
        </div>
        <Field label="Ask ($M)" reason={result.reasons.askUsd}>
          <input className="field" inputMode="decimal" value={ask} onChange={(e) => setAsk(e.target.value)} />
        </Field>
        <Field label="Post-money ($M)" reason={result.reasons.valuationUsd}>
          <input className="field" inputMode="decimal" value={valuation} onChange={(e) => setValuation(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Owner" reason={result.reasons.ownerId}>
            <select className="field" value={f.ownerId} onChange={(e) => set('ownerId', e.target.value)}>
              {PEOPLE.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}, {p.role}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {(result.claims.length > 0 || result.introBy) && (
        <div>
          <span className="eyebrow">Claims to check in diligence</span>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-700">
            {result.claims.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {result.introBy && <p className="mt-2 text-sm text-ink-500">Intro via {result.introBy}.</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
        {problems.length > 0 && <span className="mr-auto text-xs text-red">Check: {problems.join(', ')}</span>}
        <Button variant="pass" onClick={onDiscard}>
          Start over
        </Button>
        <Button
          variant="primary"
          disabled={problems.length > 0}
          onClick={() => onCreate({ ...f, askUsd: askUsd ?? 0, valuationUsd })}
        >
          Approve and create deal
        </Button>
      </div>
    </div>
  )
}
