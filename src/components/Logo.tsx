export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="5" y="21" width="22" height="8" rx="4" fill="var(--ink-900)" />
        <rect x="8" y="12.5" width="16" height="7" rx="3.5" fill="var(--ink-900)" />
        <rect x="11" y="4.5" width="10" height="6.5" rx="3.25" fill="var(--orange)" />
      </svg>
      <span className="title text-xl">Cairn</span>
    </span>
  )
}
