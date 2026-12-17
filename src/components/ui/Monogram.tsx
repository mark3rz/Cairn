import type { MonogramTint } from '../../data/types'
import { initials } from '../../lib/format'

const TINT_BG: Record<MonogramTint, string> = {
  peach: 'var(--tint-peach)',
  sand: 'var(--tint-sand)',
  sage: 'var(--tint-sage)',
  sky: 'var(--tint-sky)',
  lilac: 'var(--tint-lilac)',
  stone: 'var(--tint-stone)',
}

interface Props {
  name: string
  tint: MonogramTint
  size?: number
}

export default function Monogram({ name, tint, size = 36 }: Props) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-card font-extrabold tracking-tight text-ink-900"
      style={{ width: size, height: size, background: TINT_BG[tint], fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  )
}
