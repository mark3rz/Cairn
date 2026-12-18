import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

const STEPS = ['Reading the email and deck', 'Classifying the message', 'Extracting company fields', 'Suggesting vertical and owner']

/** Short progress animation while intake runs. */
export default function ProcessingSteps() {
  const [done, setDone] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setDone((d) => Math.min(d + 1, STEPS.length - 1)), 380)
    return () => window.clearInterval(t)
  }, [])

  return (
    <ul className="space-y-3" aria-live="polite">
      {STEPS.map((label, i) => (
        <li key={label} className={`flex items-center gap-3 text-sm ${i <= done ? 'text-ink-900' : 'text-ink-400'}`}>
          {i < done ? (
            <Check size={16} className="text-green" />
          ) : i === done ? (
            <Loader2 size={16} className="animate-spin text-ink-700" />
          ) : (
            <span className="block h-4 w-4 rounded-full border border-line-strong" />
          )}
          {label}
        </li>
      ))}
    </ul>
  )
}
