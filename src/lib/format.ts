/** $3M, $2.5M, $410K. */
export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-'
  if (value >= 1_000_000) {
    const m = value / 1_000_000
    return `$${Number.isInteger(m) ? m : m.toFixed(1).replace(/\.0$/, '')}M`
  }
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`
  return `$${value}`
}

export function formatSize(kb: number): string {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase()
}

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`
}
