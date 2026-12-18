import { Search } from 'lucide-react'
import { PEOPLE } from '../../data/seed'
import { VERTICALS } from '../../data/types'
import type { BoardFilterState, SortKey } from '../../lib/board'

interface Props {
  value: BoardFilterState
  onChange: (next: BoardFilterState) => void
}

export default function BoardFilters({ value, onChange }: Props) {
  const set = <K extends keyof BoardFilterState>(key: K, v: BoardFilterState[K]) => onChange({ ...value, [key]: v })

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-56 flex-1">
        <span className="sr-only">Search</span>
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <input
          className="field pl-9"
          placeholder="Search company or founder"
          value={value.query}
          onChange={(e) => set('query', e.target.value)}
        />
      </label>
      <select
        aria-label="Vertical"
        className="field w-auto"
        value={value.vertical}
        onChange={(e) => set('vertical', e.target.value as BoardFilterState['vertical'])}
      >
        <option value="all">All verticals</option>
        {VERTICALS.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <select
        aria-label="Owner"
        className="field w-auto"
        value={value.ownerId}
        onChange={(e) => set('ownerId', e.target.value)}
      >
        <option value="all">All owners</option>
        {PEOPLE.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Status"
        className="field w-auto"
        value={value.status}
        onChange={(e) => set('status', e.target.value as BoardFilterState['status'])}
      >
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="passed">Passed</option>
        <option value="portfolio">Portfolio</option>
      </select>
      <select
        aria-label="Sort"
        className="field w-auto"
        value={value.sort}
        onChange={(e) => set('sort', e.target.value as SortKey)}
      >
        <option value="newest">Newest first</option>
        <option value="process">Longest in process</option>
        <option value="stage">Longest in stage</option>
      </select>
    </div>
  )
}
