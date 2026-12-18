import type { ReactNode } from 'react'

interface Props {
  content: ReactNode | null
  children: ReactNode
}

/** Hover and focus tooltip. Renders children alone when there is no content. */
export default function Tooltip({ content, children }: Props) {
  if (!content) return <>{children}</>
  return (
    <span className="group/tip relative inline-flex" tabIndex={0}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full right-0 z-40 mb-2 hidden w-64 rounded-card bg-ink-900 px-3 py-2 text-xs font-medium leading-relaxed text-white shadow-pop group-hover/tip:block group-focus/tip:block"
      >
        {content}
      </span>
    </span>
  )
}
