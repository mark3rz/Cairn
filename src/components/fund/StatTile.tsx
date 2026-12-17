import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string
  detail: ReactNode
  children?: ReactNode
}

export default function StatTile({ label, value, detail, children }: Props) {
  return (
    <div className="card flex flex-col p-5">
      <div className="eyebrow">{label}</div>
      <div className="title mt-2 text-3xl">{value}</div>
      {children}
      <div className="mt-auto pt-2 text-xs text-ink-500">{detail}</div>
    </div>
  )
}
