import { Flag, TrendingUp } from 'lucide-react'
import type { TopicSignal } from '../../lib/markets'

/** Spike or Rising, with its size. Amber marks a flag, as on agent findings. */
export default function SignalBadge({ signal }: { signal: TopicSignal }) {
  if (!signal.kind) return <span className="text-xs text-ink-500">Steady</span>
  const Icon = signal.kind === 'spike' ? Flag : TrendingUp
  const text =
    signal.kind === 'spike'
      ? `Spike, ${signal.ratio.toFixed(1)}x its baseline`
      : `Rising, up ${Math.round((signal.ratio - 1) * 100)}% in 4 weeks`
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber">
      <Icon size={12} aria-hidden="true" />
      {text}
    </span>
  )
}
