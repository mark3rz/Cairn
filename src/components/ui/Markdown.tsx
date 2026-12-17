import type { ReactNode } from 'react'

/** Renders the small Markdown subset agents write: headings, bullets, checkboxes, numbered lists, bold, rules. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-ink-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  )
}

export default function Markdown({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-ink-700">
      {lines.map((raw, i) => {
        const line = raw.trimEnd()
        if (!line.trim()) return <div key={i} className="h-1" />
        if (line.startsWith('# ')) return <h3 key={i} className="title pt-1 text-lg">{inline(line.slice(2))}</h3>
        if (line.startsWith('## ')) return <h4 key={i} className="section-heading pt-2">{inline(line.slice(3))}</h4>
        if (line === '---') return <hr key={i} className="border-line" />
        const box = line.match(/^- \[( |x)\] (.*)$/)
        if (box)
          return (
            <div key={i} className="flex gap-2">
              <span className={box[1] === 'x' ? 'text-green' : 'text-ink-400'}>{box[1] === 'x' ? '✓' : '○'}</span>
              <span>{inline(box[2])}</span>
            </div>
          )
        if (line.startsWith('- '))
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-ink-400">•</span>
              <span>{inline(line.slice(2))}</span>
            </div>
          )
        if (line.includes(',') && /^[\w ./$%-]+(,[^,]*)+$/.test(line) && lines.filter((l) => l.includes(',')).length > 2)
          return (
            <div key={i} className="font-mono text-xs text-ink-700">
              {line}
            </div>
          )
        return <p key={i}>{inline(line)}</p>
      })}
    </div>
  )
}
