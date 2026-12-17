import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_USER_ID, SYSTEM_ID, makeSeed } from '../data/seed'
import { STAGES, stageDef, stageIndex } from '../data/stages'
import type {
  ActivityEntry,
  Company,
  InboundEmail,
  MonogramTint,
  PassReason,
  StageId,
  StageRecord,
  Vertical,
} from '../data/types'
import { formatUsd } from '../lib/format'
import { newId, slugify } from '../lib/id'
import { canApprove, isEditable } from '../lib/rules'

export interface IntakeFields {
  name: string
  oneLiner: string
  vertical: Vertical
  ownerId: string
  founderName: string
  founderEmail: string
  askUsd: number
  valuationUsd: number | null
}

export interface UploadInput {
  name: string
  sizeKb: number
}

interface CairnState {
  companies: Company[]
  inboundEmail: InboundEmail
  /** Id of the company created from the inbound email, once processed. */
  intakeCompanyId: string | null
  currentUserId: string
  liveIntake: boolean

  approveStage: (companyId: string, note?: string) => void
  passCompany: (companyId: string, reason: PassReason, note?: string) => void
  moveBack: (companyId: string, note: string) => void
  uploadDocument: (companyId: string, stage: StageId, slot: string | null, file: UploadInput) => void
  updateSummary: (companyId: string, stage: StageId, summary: string) => void
  addNextStep: (companyId: string, stage: StageId, text: string, ownerId: string, due: string | null) => void
  toggleNextStep: (companyId: string, stage: StageId, stepId: string) => void
  createFromIntake: (fields: IntakeFields) => string
  setCurrentUser: (userId: string) => void
  setLiveIntake: (on: boolean) => void
  resetDemo: () => void
}

const TINTS: MonogramTint[] = ['peach', 'sand', 'sage', 'sky', 'lilac', 'stone']

function emptyStage(): StageRecord {
  return { summary: '', nextSteps: [], documents: [], approval: null, enteredAt: null }
}

function activity(by: string, kind: ActivityEntry['kind'], stage: StageId, text: string): ActivityEntry {
  return { id: newId('act'), at: new Date().toISOString(), by, kind, stage, text }
}

function seedState() {
  const seed = makeSeed()
  return { companies: seed.companies, inboundEmail: seed.inboundEmail, intakeCompanyId: null }
}

export const useCairn = create<CairnState>()(
  persist(
    (set, get) => {
      /** Applies `fn` to a copy of one company and stores the result. */
      const update = (companyId: string, fn: (c: Company) => void) => {
        set((state) => ({
          companies: state.companies.map((c) => {
            if (c.id !== companyId) return c
            const copy = structuredClone(c)
            fn(copy)
            return copy
          }),
        }))
      }

      return {
        ...seedState(),
        currentUserId: DEFAULT_USER_ID,
        liveIntake: false,

        approveStage: (companyId, note) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            if (!canApprove(c)) return
            const now = new Date().toISOString()
            const idx = stageIndex(c.currentStage)
            const def = stageDef(c.currentStage)
            const trimmed = note?.trim()
            c.stages[c.currentStage].approval = { by, at: now, ...(trimmed ? { note: trimmed } : {}) }
            const next = STAGES[idx + 1]
            if (!next) {
              c.status = 'portfolio'
              c.deployedUsd = c.checkUsd ?? 0
              c.activity.unshift(activity(by, 'approved', c.currentStage, def.approveLabel))
              c.activity.unshift(activity(by, 'closed', c.currentStage, `Closed. Deployed ${formatUsd(c.deployedUsd)}`))
              return
            }
            c.activity.unshift(activity(by, 'approved', c.currentStage, `${def.approveLabel}: moved to ${next.label}`))
            c.currentStage = next.id
            c.stageEnteredAt = now
            c.stages[next.id] = { ...c.stages[next.id], enteredAt: now, approval: null }
          })
        },

        passCompany: (companyId, reason, note) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            if (c.status !== 'active') return
            const trimmed = note?.trim()
            c.status = 'passed'
            c.passReason = reason
            c.activity.unshift(
              activity(
                by,
                'passed',
                c.currentStage,
                `Passed at ${stageDef(c.currentStage).label}: ${reason}${trimmed ? `. ${trimmed}` : ''}`,
              ),
            )
          })
        },

        moveBack: (companyId, note) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            const idx = stageIndex(c.currentStage)
            if (c.status !== 'active' || idx === 0 || c.ownerId !== by) return
            const prev = STAGES[idx - 1]
            const now = new Date().toISOString()
            c.activity.unshift(
              activity(by, 'moved_back', c.currentStage, `Moved back to ${prev.label}: ${note.trim()}`),
            )
            c.stages[c.currentStage].enteredAt = null
            c.stages[prev.id].approval = null
            c.stages[prev.id].enteredAt = now
            c.currentStage = prev.id
            c.stageEnteredAt = now
          })
        },

        uploadDocument: (companyId, stage, slot, file) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            if (!isEditable(c, stage)) return
            c.stages[stage].documents.push({
              id: newId('doc'),
              name: file.name,
              type: file.name.includes('.') ? (file.name.split('.').pop() ?? 'FILE').toUpperCase() : 'FILE',
              requiredSlot: slot,
              uploadedBy: by,
              uploadedAt: new Date().toISOString(),
              sizeKb: Math.max(1, Math.round(file.sizeKb)),
            })
            c.activity.unshift(activity(by, 'upload', stage, `Uploaded ${file.name}`))
          })
        },

        updateSummary: (companyId, stage, summary) => {
          update(companyId, (c) => {
            if (!isEditable(c, stage)) return
            c.stages[stage].summary = summary
          })
        },

        addNextStep: (companyId, stage, text, ownerId, due) => {
          update(companyId, (c) => {
            if (!isEditable(c, stage) || !text.trim()) return
            c.stages[stage].nextSteps.push({ id: newId('step'), text: text.trim(), ownerId, due, done: false })
          })
        },

        toggleNextStep: (companyId, stage, stepId) => {
          update(companyId, (c) => {
            if (!isEditable(c, stage)) return
            const step = c.stages[stage].nextSteps.find((s) => s.id === stepId)
            if (step) step.done = !step.done
          })
        },

        createFromIntake: (fields) => {
          const state = get()
          if (state.intakeCompanyId) return state.intakeCompanyId
          const now = new Date().toISOString()
          const email = state.inboundEmail
          const base = slugify(fields.name) || 'company'
          const id = state.companies.some((c) => c.id === base) ? `${base}-${Date.now().toString(36)}` : base
          const stages = Object.fromEntries(STAGES.map((s) => [s.id, emptyStage()])) as Record<StageId, StageRecord>
          stages.inbound = {
            summary: `${fields.oneLiner}. Raising ${formatUsd(fields.askUsd)}${
              fields.valuationUsd ? ` at ${formatUsd(fields.valuationUsd)} post` : ''
            }. Classified as a pitch by intake.`,
            nextSteps: [],
            documents: [
              {
                id: newId('doc'),
                name: `${fields.name.replace(/[^A-Za-z0-9]/g, '') || 'Company'}_pitch_email.eml`,
                type: 'EML',
                requiredSlot: 'pitch_email',
                uploadedBy: SYSTEM_ID,
                uploadedAt: now,
                sizeKb: 8,
              },
              {
                id: newId('doc'),
                name: email.attachment.name,
                type: 'PDF',
                requiredSlot: 'pitch_deck',
                uploadedBy: SYSTEM_ID,
                uploadedAt: now,
                sizeKb: email.attachment.sizeKb,
              },
            ],
            approval: null,
            enteredAt: now,
          }
          const company: Company = {
            id,
            name: fields.name.trim(),
            oneLiner: fields.oneLiner.trim(),
            vertical: fields.vertical,
            ownerId: fields.ownerId,
            founderName: fields.founderName.trim(),
            founderEmail: fields.founderEmail.trim(),
            monogramColor: TINTS[state.companies.length % TINTS.length],
            receivedAt: now,
            currentStage: 'inbound',
            stageEnteredAt: now,
            status: 'active',
            passReason: null,
            askUsd: fields.askUsd,
            valuationUsd: fields.valuationUsd,
            checkUsd: null,
            deployedUsd: 0,
            stages,
            activity: [
              activity(SYSTEM_ID, 'upload', 'inbound', `Attached ${email.attachment.name} from the pitch email`),
              activity(
                state.currentUserId,
                'created',
                'inbound',
                'Deal created from the inbound email after review of intake fields',
              ),
            ],
          }
          set({ companies: [company, ...state.companies], intakeCompanyId: id })
          return id
        },

        setCurrentUser: (userId) => set({ currentUserId: userId }),
        setLiveIntake: (on) => set({ liveIntake: on }),
        resetDemo: () => set({ ...seedState(), currentUserId: DEFAULT_USER_ID, liveIntake: false }),
      }
    },
    {
      name: 'cairn-demo-v1',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
)
