import { useState } from 'react'
import { FileText, Presentation } from 'lucide-react'
import type { Company, DataRoomFile } from '../../data/types'
import { formatSize } from '../../lib/format'
import DeckViewer from '../ui/DeckViewer'
import DocViewer from '../ui/DocViewer'

/** The founder's deck and data room. Fictional files bundled with the demo. */
export default function DataRoomPanel({ company }: { company: Company }) {
  const [deckOpen, setDeckOpen] = useState(false)
  const [file, setFile] = useState<DataRoomFile | null>(null)

  return (
    <section className="card p-5">
      <h2 className="section-heading">Deck and data room</h2>
      {!company.deck && company.dataRoom.length === 0 ? (
        <p className="mt-2 text-sm text-ink-500">No deck or data room on file.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-card border border-line">
          {company.deck && (
            <li>
              <button className="group flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-subtle" onClick={() => setDeckOpen(true)}>
                <Presentation size={15} className="mt-0.5 shrink-0 text-ink-500" />
                <span className="min-w-0">
                  <span className="group-hover-link block truncate text-sm font-medium text-ink-900">{company.deck.fileName}</span>
                  <span className="text-xs text-ink-500">
                    Pitch deck · {company.deck.slides.length} slides · {formatSize(company.deck.sizeKb)}
                  </span>
                </span>
              </button>
            </li>
          )}
          {company.dataRoom.map((f) => (
            <li key={f.id}>
              <button className="group flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-subtle" onClick={() => setFile(f)}>
                <FileText size={15} className="mt-0.5 shrink-0 text-ink-500" />
                <span className="min-w-0">
                  <span className="group-hover-link block truncate text-sm font-medium text-ink-900">{f.name}</span>
                  <span className="text-xs text-ink-500">Data room · {formatSize(f.sizeKb)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {company.dataRoom.length > 0 && (
        <p className="mt-2 text-xs text-ink-500">The diligence agent reads these and files them to the right slots when you accept its run.</p>
      )}
      {deckOpen && company.deck && <DeckViewer deck={company.deck} onClose={() => setDeckOpen(false)} />}
      {file && <DocViewer name={file.name} content={file.content} onClose={() => setFile(null)} />}
    </section>
  )
}
