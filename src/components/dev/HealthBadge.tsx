import { AlertTriangle, CircleCheck, CircleDashed, XCircle } from 'lucide-react'
import type { Health } from '../../lib/agentOps'
import { HEALTH_TEXT } from '../../lib/agentOps'

const STYLE: Record<Health, { icon: typeof CircleCheck; tone: string }> = {
  reliable: { icon: CircleCheck, tone: 'text-green' },
  watch: { icon: AlertTriangle, tone: 'text-amber' },
  poor: { icon: XCircle, tone: 'text-red' },
  new: { icon: CircleDashed, tone: 'text-ink-500' },
}

/** Status color always comes with an icon and a word. */
export default function HealthBadge({ health }: { health: Health }) {
  const { icon: Icon, tone } = STYLE[health]
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${tone}`}>
      <Icon size={12} aria-hidden="true" />
      {HEALTH_TEXT[health]}
    </span>
  )
}
