import { useState } from 'react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { ROUNDS } from '../../data/types'
import type { FundConfig, Round } from '../../data/types'
import { useCairn } from '../../store/useCairn'

const MAX_FUND_USD = 10_000_000_000
const M = 1_000_000

interface Props {
  onClose: () => void
}

/** Edits fund size, check range and reserve ratios. Values are typed in $M. */
export default function FundSettings({ onClose }: Props) {
  const fund = useCairn((s) => s.fund)
  const updateFund = useCairn((s) => s.updateFund)
  const [name, setName] = useState(fund.name)
  const [size, setSize] = useState(String(fund.sizeUsd / M))
  const [checkMin, setCheckMin] = useState(String(fund.checkMinUsd / M))
  const [checkMax, setCheckMax] = useState(String(fund.checkMaxUsd / M))
  const [ratios, setRatios] = useState<Record<Round, string>>(
    () => Object.fromEntries(ROUNDS.map((r) => [r, String(fund.reserveRatios[r])])) as Record<Round, string>,
  )

  const sizeUsd = Number(size) * M
  const minUsd = Number(checkMin) * M
  const maxUsd = Number(checkMax) * M
  const ratioValues = ROUNDS.map((r) => Number(ratios[r]))
  const error =
    !name.trim() ? 'Give the fund a name.'
    : !(sizeUsd > 0) || sizeUsd > MAX_FUND_USD ? 'Fund size must be above $0 and at most $10B.'
    : !(minUsd > 0) || !(maxUsd >= minUsd) ? 'Check range must be positive, with the max at or above the min.'
    : maxUsd > sizeUsd ? 'The largest check cannot exceed the fund.'
    : ratioValues.some((v) => !(v >= 0) || v > 5) ? 'Reserve ratios must be between 0 and 5.'
    : null

  const save = () => {
    if (error) return
    const patch: Partial<FundConfig> = {
      name: name.trim(),
      sizeUsd,
      checkMinUsd: minUsd,
      checkMaxUsd: maxUsd,
      reserveRatios: Object.fromEntries(ROUNDS.map((r, i) => [r, ratioValues[i]])) as Record<Round, number>,
    }
    updateFund(patch)
    onClose()
  }

  return (
    <Modal
      title="Fund settings"
      onClose={onClose}
      footer={
        <>
          <Button variant="quiet" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={error !== null}>Save</Button>
        </>
      }
    >
      <label className="block">
        <span className="eyebrow">Fund name</span>
        <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <NumberField label="Fund size ($M)" value={size} onChange={setSize} />
        <NumberField label="Min check ($M)" value={checkMin} onChange={setCheckMin} />
        <NumberField label="Max check ($M)" value={checkMax} onChange={setCheckMax} />
      </div>
      <div>
        <div className="eyebrow">Reserve ratio by entry round</div>
        <p className="mt-1 text-xs text-ink-500">
          Follow-on dollars held per initial dollar. 1.5 means a $2M check reserves $3M.
        </p>
        <div className="mt-2 grid grid-cols-3 gap-3">
          {ROUNDS.map((r) => (
            <NumberField key={r} label={r} value={ratios[r]} onChange={(v) => setRatios((prev) => ({ ...prev, [r]: v }))} step="0.05" />
          ))}
        </div>
      </div>
      {error && <p className="text-xs font-semibold text-red">{error}</p>}
    </Modal>
  )
}

function NumberField({ label, value, onChange, step = 'any' }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-ink-700">{label}</span>
      <input className="field mt-1" type="number" min="0" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
