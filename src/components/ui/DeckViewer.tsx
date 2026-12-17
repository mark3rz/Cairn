import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Deck } from '../../data/types'
import { formatSize } from '../../lib/format'
import Button from './Button'
import Modal from './Modal'

/** Shows a fictional pitch deck one slide at a time. */
export default function DeckViewer({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const [i, setI] = useState(0)
  const slide = deck.slides[i]
  const last = deck.slides.length - 1
  return (
    <Modal
      title={deck.fileName}
      wide
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between">
          <span className="text-xs text-ink-500">
            Slide {i + 1} of {deck.slides.length} · {formatSize(deck.sizeKb)} · fictional example
          </span>
          <div className="flex gap-2">
            <Button size="sm" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous slide">
              <ChevronLeft size={14} /> Back
            </Button>
            <Button size="sm" disabled={i === last} onClick={() => setI(i + 1)} aria-label="Next slide">
              Next <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex aspect-video flex-col justify-center rounded-card border border-line bg-subtle px-12 py-10">
        <h3 className={`title ${i === 0 ? 'text-4xl' : 'text-2xl'}`}>{slide.title}</h3>
        <ul className={`mt-6 space-y-3 ${i === 0 ? 'text-lg text-ink-500' : 'text-base text-ink-700'}`}>
          {slide.lines.map((l) => (
            <li key={l} className={i === 0 ? '' : 'flex gap-3'}>
              {i !== 0 && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-900" />}
              {l}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {deck.slides.map((s, j) => (
          <button
            key={s.title}
            onClick={() => setI(j)}
            className={`shrink-0 rounded-card border px-2 py-1 text-xs ${j === i ? 'border-ink-900 font-semibold text-ink-900' : 'border-line text-ink-500 hover:text-ink-900'}`}
          >
            {j + 1}. {s.title}
          </button>
        ))}
      </div>
    </Modal>
  )
}
