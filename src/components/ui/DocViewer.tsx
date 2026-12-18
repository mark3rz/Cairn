import Markdown from './Markdown'
import Modal from './Modal'

export default function DocViewer({ name, content, note, onClose }: { name: string; content: string; note?: string; onClose: () => void }) {
  return (
    <Modal title={name} wide onClose={onClose}>
      {note && <p className="text-xs text-ink-500">{note}</p>}
      <Markdown text={content} />
    </Modal>
  )
}
