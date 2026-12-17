import { useState } from 'react'
import type { FormEvent } from 'react'
import { PEOPLE } from '../../data/seed'
import type { Company, StageId } from '../../data/types'
import { isEditable } from '../../lib/rules'
import { daysBetween, formatDate } from '../../lib/time'
import { useCairn } from '../../store/useCairn'
import Button from '../ui/Button'
import PersonChip from '../ui/PersonChip'

interface Props {
  company: Company
  stage: StageId
  now: Date
}

export default function NextStepsSection({ company, stage, now }: Props) {
  const addNextStep = useCairn((s) => s.addNextStep)
  const toggleNextStep = useCairn((s) => s.toggleNextStep)
  const currentUserId = useCairn((s) => s.currentUserId)
  const [text, setText] = useState('')
  const [ownerId, setOwnerId] = useState(currentUserId)
  const [due, setDue] = useState('')
  const editable = isEditable(company, stage)
  const steps = company.stages[stage].nextSteps

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    addNextStep(company.id, stage, text, ownerId, due ? new Date(`${due}T12:00:00`).toISOString() : null)
    setText('')
    setDue('')
  }

  return (
    <section>
      <h3 className="section-heading">Next steps</h3>
      {steps.length === 0 && <p className="mt-2 text-sm text-ink-400">No next steps yet.</p>}
      <ul className="mt-2 space-y-1">
        {steps.map((step) => {
          const overdue = !step.done && step.due !== null && new Date(step.due) < now && daysBetween(step.due, now) >= 1
          return (
            <li key={step.id} className="flex items-start gap-3 rounded-card px-1 py-1.5">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-ink-900"
                checked={step.done}
                disabled={!editable}
                aria-label={step.text}
                onChange={() => toggleNextStep(company.id, stage, step.id)}
              />
              <div className="min-w-0 flex-1">
                <div className={`text-sm ${step.done ? 'text-ink-400 line-through' : 'text-ink-900'}`}>{step.text}</div>
                {step.due && (
                  <div className={`text-xs ${overdue ? 'font-semibold text-red' : 'text-ink-500'}`}>
                    {overdue ? 'Overdue, was due ' : 'Due '}
                    {formatDate(step.due)}
                  </div>
                )}
              </div>
              <PersonChip personId={step.ownerId} showName={false} />
            </li>
          )
        })}
      </ul>

      {editable && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
          <input
            className="field min-w-40 flex-1"
            placeholder="Add a next step"
            aria-label="New next step"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <select className="field w-auto" aria-label="Step owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
            {PEOPLE.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name.split(' ')[0]}
              </option>
            ))}
          </select>
          <input
            type="date"
            className="field w-auto"
            aria-label="Due date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <Button type="submit" size="md" disabled={!text.trim()}>
            Add
          </Button>
        </form>
      )}
    </section>
  )
}
