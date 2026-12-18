import { useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, MessageSquarePlus } from 'lucide-react'
import { agentFor } from '../../data/agents'
import { STAGES } from '../../data/stages'
import type { Company, StageId } from '../../data/types'
import { buildInput } from '../../lib/agents/context'
import { hasLiveKey } from '../../lib/intake'
import { formatDateTime } from '../../lib/time'
import { personName } from '../../data/seed'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import PersonChip from '../ui/PersonChip'

/**
 * Company chat. Notes here are context for this company's agents only.
 * Replies come from Cairn, never from or to anyone outside the deal team.
 */
export default function ChatPanel({ company }: { company: Company }) {
  const fund = useCairn((s) => s.fund)
  const inbox = useCairn((s) => s.inbox)
  const live = useCairn((s) => s.liveAgents)
  const currentUserId = useCairn((s) => s.currentUserId)
  const addChatMessage = useCairn((s) => s.addChatMessage)
  const [text, setText] = useState('')
  const [scope, setScope] = useState<StageId | ''>('')
  const [thinking, setThinking] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const message = text.trim()
    if (!message || thinking) return
    const stage = scope || null
    addChatMessage(company.id, { by: currentUserId, text: message, scope: stage })
    setText('')
    setThinking(true)
    let reply = stage
      ? `Noted. The ${agentFor(stage).name.toLowerCase()} will read this on its next run.`
      : `Noted for every agent on ${company.name}. They will read it on their next run.`
    if (live && hasLiveKey()) {
      try {
        const { liveChatReply } = await import('../../lib/agents/live')
        const input = buildInput(company, stage ?? company.currentStage, fund, inbox)
        reply = await liveChatReply(input, message)
      } catch (err) {
        console.warn('Live chat reply failed, using the plain acknowledgement', err)
      }
    }
    addChatMessage(company.id, { by: 'assistant', text: reply, scope: stage })
    setThinking(false)
  }

  return (
    <section className="card flex flex-col p-5">
      <h2 className="section-heading">Company chat</h2>
      <p className="mt-1 text-xs text-ink-500">
        Add context or steer the agents. Notes stay with {company.name} and are read on the next run.
      </p>

      <ul className="mt-4 max-h-80 space-y-3 overflow-y-auto">
        {company.chat.length === 0 && <li className="text-sm text-ink-500">No notes yet.</li>}
        {company.chat.map((m) => (
          <li key={m.id} className="flex gap-2.5">
            {m.by === 'assistant' ? (
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong bg-subtle text-ink-700">
                <Bot size={13} />
              </span>
            ) : (
              <PersonChip personId={m.by} showName={false} />
            )}
            <div className="min-w-0 text-sm">
              <div className="text-xs text-ink-500">
                <span className="font-semibold text-ink-700">{m.by === 'assistant' ? 'Cairn' : personName(m.by)}</span>
                {m.scope ? ` · for the ${agentFor(m.scope).name.toLowerCase()}` : ''} · {formatDateTime(m.at)}
              </div>
              <p className="whitespace-pre-wrap text-ink-900">{m.text}</p>
            </div>
          </li>
        ))}
        {thinking && <li className="text-xs text-ink-500">Cairn is reading the note...</li>}
      </ul>

      <form className="mt-4 space-y-2" onSubmit={submit}>
        <label className="sr-only" htmlFor="chat-text">Note</label>
        <textarea
          id="chat-text"
          className="field min-h-20"
          placeholder="For example: the founder said the pilot converts to paid in March."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(e)
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-ink-700">
            For
            <select className="field h-8 w-auto py-0 text-xs" value={scope} onChange={(e) => setScope(e.target.value as StageId | '')}>
              <option value="">All agents</option>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>{agentFor(s.id).name}</option>
              ))}
            </select>
          </label>
          <Button size="sm" type="submit" disabled={!text.trim() || thinking}>
            <MessageSquarePlus size={13} /> Add note
          </Button>
        </div>
      </form>
    </section>
  )
}
