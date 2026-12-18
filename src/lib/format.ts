/** $1.25B, $3M, $2.5M, $410K. */
export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-'
  if (value >= 1_000_000_000) {
    const b = value / 1_000_000_000
    return `$${Number.isInteger(b) ? b : b.toFixed(2).replace(/\.?0+$/, '')}B`
  }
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

/** 50%, and one decimal under 10% so 3.5% does not read as 4%. */
export function percent(value: number): string {
  const pct = value * 100
  return pct > 0 && pct < 10 ? `${pct.toFixed(1).replace(/\.0$/, '')}%` : `${Math.round(pct)}%`
}
