import type { TopicSignal } from '../../lib/markets'
import SignalBadge from './SignalBadge'

interface Props {
  title: string
  note: string
  signals: TopicSignal[]
  selectedId: string
  onSelect: (id: string) => void
  empty: string
}

export default function SignalList({ title, note, signals, selectedId, onSelect, empty }: Props) {
  return (
    <section className="card p-5">
      <h2 className="section-heading">{title}</h2>
      <p className="text-xs text-ink-500">{note}</p>
      {signals.length === 0 ? (
        <p className="mt-3 text-sm text-ink-500">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {signals.map((s) => (
            <li key={s.topic.id}>
              <button
                onClick={() => onSelect(s.topic.id)}
                aria-pressed={s.topic.id === selectedId}
                className={`group flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left hover:bg-subtle ${s.topic.id === selectedId ? 'bg-subtle' : ''}`}
              >
                <span className="min-w-0">
                  <span className="group-hover-link block truncate text-sm font-bold text-ink-900">{s.topic.label}</span>
                  <span className="text-xs text-ink-500">{s.topic.vertical ?? 'Outside our verticals'}</span>
                </span>
                <SignalBadge signal={s} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
