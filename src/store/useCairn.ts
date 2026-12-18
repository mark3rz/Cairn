import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { agentFor } from '../data/agents'
import { SEED_REGISTRY } from '../data/agentRegistry'
import type { AgentDay } from '../data/agentHistory'
import { makeAgentHistory, makeSeedChanges, makeSeedFeedback } from '../data/agentHistory'
import { DEFAULT_FUND, DEFAULT_USER_ID, SYSTEM_ID, makeSeed } from '../data/seed'
import { STAGES, stageDef, stageIndex } from '../data/stages'
import type {
  ActivityEntry,
  AgentChange,
  AgentEnv,
  AgentFeedback,
  FeedbackStatus,
  RegistryAgent,
  AgentRun,
  ChatMessage,
  Company,
  FundConfig,
  InboundEmail,
  PassReason,
  Round,
  StageId,
  StageRecord,
  StepTrace,
  Vertical,
} from '../data/types'
import { hasImpl } from '../lib/agents/steps'
import { clampCheck } from '../lib/check'
import type { CallRecord } from '../lib/claude'
import { formatUsd } from '../lib/format'
import { newId, slugify } from '../lib/id'
import { canApprove, isEditable } from '../lib/rules'

export interface IntakeFields {
  name: string
  oneLiner: string
  vertical: Vertical
  round: Round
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
  inbox: InboundEmail[]
  fund: FundConfig
  currentUserId: string
  /** Agents and intake call Claude when on and a key is set. */
  liveAgents: boolean
  /** Agent network, demo usage history, investor feedback, and the change log (dev view). */
  registry: RegistryAgent[]
  agentHistory: AgentDay[]
  feedback: AgentFeedback[]
  agentChanges: AgentChange[]
  /** Catalog items this fund starred. */
  starred: string[]
  /** Real Claude calls made from this browser, newest first: exact text sent and received, token counts. */
  callLog: CallRecord[]
  /** Step agents run by hand from the dev view (test and dev agents included). */
  testRuns: TestRun[]

  approveStage: (companyId: string, note?: string) => void
  passCompany: (companyId: string, reason: PassReason, note?: string) => void
  moveBack: (companyId: string, note: string) => void
  uploadDocument: (companyId: string, stage: StageId, slot: string | null, file: UploadInput) => void
  updateSummary: (companyId: string, stage: StageId, summary: string) => void
  addNextStep: (companyId: string, stage: StageId, text: string, ownerId: string, due: string | null) => void
  toggleNextStep: (companyId: string, stage: StageId, stepId: string) => void

  createFromEmail: (emailId: string, fields: IntakeFields) => string
  archiveEmail: (emailId: string) => void

  addAgentRun: (companyId: string, stage: StageId, run: AgentRun) => void
  acceptAgentRun: (companyId: string, stage: StageId, runId: string) => void
  discardAgentRun: (companyId: string, stage: StageId, runId: string) => void
  setAgentInstructions: (companyId: string, stage: StageId, text: string | null) => void
  addChatMessage: (companyId: string, message: Omit<ChatMessage, 'id' | 'at'>) => void

  addFeedback: (input: Pick<AgentFeedback, 'stage' | 'agentId' | 'runId' | 'companyId' | 'rating' | 'comment' | 'suggestion'>) => void
  respondToFeedback: (id: string, status: FeedbackStatus, response: string, linkedAgentId: string | null) => void
  installAgent: (input: NewAgentInput) => string
  moveAgent: (id: string, direction: 'promote' | 'demote') => void
  retireAgent: (id: string) => void
  toggleStar: (key: string) => void
  recordCall: (call: CallRecord) => void
  addTestRun: (run: TestRun) => void
  addInboundEmail: (email: InboundEmail) => void

  setCompanyRound: (companyId: string, round: Round) => void
  updateFund: (patch: Partial<FundConfig>) => void
  setCurrentUser: (userId: string) => void
  setLiveAgents: (on: boolean) => void
  resetDemo: () => void
}

/** One step agent run from the dev view against one company. Never touches the company's stages. */
export interface TestRun {
  id: string
  agentId: string
  companyId: string
  at: string
  by: string
  summary: string
  findings: AgentRun['findings']
  drafts: { name: string; slot: string | null; content: string }[]
  trace: StepTrace
}

export interface NewAgentInput {
  stage: StageId
  name: string
  does: string
  origin: RegistryAgent['origin']
  tokensIn: number
  tokensOut: number
  connectors: string[]
  catalogKey?: string
}

const NEXT_ENV: Record<AgentEnv, AgentEnv | null> = { dev: 'test', test: 'prod', prod: null }
const PREV_ENV: Record<AgentEnv, AgentEnv | null> = { prod: 'test', test: 'dev', dev: null }

function emptyStage(): StageRecord {
  return { summary: '', nextSteps: [], documents: [], approval: null, enteredAt: null, agentRuns: [] }
}

function activity(by: string, kind: ActivityEntry['kind'], stage: StageId, text: string): ActivityEntry {
  return { id: newId('act'), at: new Date().toISOString(), by, kind, stage, text }
}

function docType(name: string): string {
  return name.includes('.') ? (name.split('.').pop() ?? 'FILE').toUpperCase() : 'FILE'
}

function seedState() {
  const seed = makeSeed()
  const now = new Date()
  return {
    companies: seed.companies,
    inbox: seed.inbox,
    fund: DEFAULT_FUND,
    registry: structuredClone(SEED_REGISTRY),
    agentHistory: makeAgentHistory(now),
    feedback: makeSeedFeedback(now),
    agentChanges: makeSeedChanges(now),
    starred: [] as string[],
    callLog: [] as CallRecord[],
    testRuns: [] as TestRun[],
  }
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
        liveAgents: false,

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
            c.activity.unshift(activity(by, 'moved_back', c.currentStage, `Moved back to ${prev.label}: ${note.trim()}`))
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
              type: docType(file.name),
              requiredSlot: slot,
              uploadedBy: by,
              uploadedAt: new Date().toISOString(),
              sizeKb: Math.max(1, Math.round(file.sizeKb)),
              source: 'upload',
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

        createFromEmail: (emailId, fields) => {
          const state = get()
          const email = state.inbox.find((e) => e.id === emailId)
          if (!email) throw new Error(`Unknown email ${emailId}`)
          if (email.companyId) return email.companyId
          const now = new Date().toISOString()
          const by = state.currentUserId
          const base = slugify(fields.name) || 'company'
          const id = state.companies.some((c) => c.id === base) ? `${base}-${Date.now().toString(36)}` : base
          const prefix = fields.name.replace(/[^A-Za-z0-9]/g, '') || 'Company'
          const stages = Object.fromEntries(STAGES.map((s) => [s.id, emptyStage()])) as Record<StageId, StageRecord>
          const emailText = `From: ${email.fromName} <${email.fromEmail}>\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.body}`
          stages.inbound = {
            ...emptyStage(),
            summary: `${fields.oneLiner}. ${fields.round} round, raising ${formatUsd(fields.askUsd)}${
              fields.valuationUsd ? ` at ${formatUsd(fields.valuationUsd)} post` : ''
            }.`,
            enteredAt: now,
            documents: [
              {
                id: newId('doc'),
                name: `${prefix}_pitch_email.eml`,
                type: 'EML',
                requiredSlot: 'pitch_email',
                uploadedBy: SYSTEM_ID,
                uploadedAt: now,
                sizeKb: Math.max(2, Math.round(emailText.length / 1024)),
                content: emailText,
                source: 'intake',
              },
              ...(email.deck
                ? [
                    {
                      id: newId('doc'),
                      name: email.deck.fileName,
                      type: 'PDF',
                      requiredSlot: 'pitch_deck',
                      uploadedBy: SYSTEM_ID,
                      uploadedAt: now,
                      sizeKb: email.deck.sizeKb,
                      source: 'intake' as const,
                    },
                  ]
                : []),
            ],
          }
          const company: Company = {
            id,
            name: fields.name.trim(),
            oneLiner: fields.oneLiner.trim(),
            vertical: fields.vertical,
            round: fields.round,
            ownerId: fields.ownerId,
            founderName: fields.founderName.trim(),
            founderEmail: fields.founderEmail.trim(),
            monogramColor: email.monogramColor,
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
              ...(email.deck
                ? [activity(SYSTEM_ID, 'upload', 'inbound', `Attached ${email.deck.fileName} from the pitch email`)]
                : []),
              activity(by, 'created', 'inbound', 'Deal created from the inbound email after review of intake fields'),
            ],
            deck: email.deck,
            dataRoom: email.dataRoom,
            claimChecks: email.claimChecks,
            chat: [],
            agentInstructions: {},
            sourceEmailId: email.id,
          }
          set({
            companies: [company, ...state.companies],
            inbox: state.inbox.map((e) => (e.id === emailId ? { ...e, status: 'created', companyId: id } : e)),
          })
          return id
        },

        archiveEmail: (emailId) =>
          set((state) => ({
            inbox: state.inbox.map((e) => (e.id === emailId && e.status === 'new' ? { ...e, status: 'archived' } : e)),
          })),

        addAgentRun: (companyId, stage, run) => {
          update(companyId, (c) => {
            if (!isEditable(c, stage)) return
            c.stages[stage].agentRuns.unshift(run)
            c.activity.unshift(
              activity(run.startedBy, 'agent_run', stage, `Ran ${agentFor(stage).name}${run.source === 'live' ? ' (Claude)' : ''}`),
            )
          })
        },

        acceptAgentRun: (companyId, stage, runId) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            if (!isEditable(c, stage)) return
            const record = c.stages[stage]
            const run = record.agentRuns.find((r) => r.id === runId)
            if (!run || run.status !== 'proposed') return
            const now = new Date().toISOString()
            run.status = 'accepted'
            run.decidedBy = by
            run.decidedAt = now
            for (const draft of run.drafts) {
              record.documents.push({
                id: newId('doc'),
                name: draft.name,
                type: docType(draft.name),
                requiredSlot: draft.slot,
                uploadedBy: by,
                uploadedAt: now,
                sizeKb: Math.max(1, Math.round(draft.content.length / 1024)),
                content: draft.content,
                source: draft.fromDataRoom ? 'data_room' : 'agent',
              })
            }
            record.summary = record.summary.trim() ? `${record.summary.trim()}\n\n${run.summary}` : run.summary
            for (const text of run.nextSteps) {
              record.nextSteps.push({ id: newId('step'), text, ownerId: c.ownerId, due: null, done: false })
            }
            // Clamped again here so a stored or edited run can never set a check outside the fund's range.
            const { check } = clampCheck(run.proposedCheckUsd, get().fund)
            if (check && c.checkUsd === null) c.checkUsd = check
            c.activity.unshift(
              activity(
                by,
                'agent_accepted',
                stage,
                `Accepted ${agentFor(stage).name} output: ${run.drafts.length} ${run.drafts.length === 1 ? 'document' : 'documents'}`,
              ),
            )
          })
        },

        discardAgentRun: (companyId, stage, runId) => {
          const by = get().currentUserId
          update(companyId, (c) => {
            const run = c.stages[stage].agentRuns.find((r) => r.id === runId)
            if (!run || run.status !== 'proposed') return
            run.status = 'discarded'
            run.decidedBy = by
            run.decidedAt = new Date().toISOString()
            c.activity.unshift(activity(by, 'agent_discarded', stage, `Discarded ${agentFor(stage).name} output`))
          })
        },

        setAgentInstructions: (companyId, stage, text) => {
          update(companyId, (c) => {
            if (text === null || !text.trim()) delete c.agentInstructions[stage]
            else c.agentInstructions[stage] = text
          })
        },

        addChatMessage: (companyId, message) => {
          update(companyId, (c) => {
            c.chat.push({ id: newId('chat'), at: new Date().toISOString(), ...message })
          })
        },

        addFeedback: (input) =>
          set((state) => ({
            feedback: [
              {
                id: newId('fb'),
                at: new Date().toISOString(),
                by: state.currentUserId,
                status: 'new',
                response: '',
                linkedAgentId: null,
                ...input,
                comment: input.comment.trim(),
                suggestion: input.suggestion.trim(),
              },
              ...state.feedback,
            ],
          })),

        respondToFeedback: (id, status, response, linkedAgentId) =>
          set((state) => ({
            feedback: state.feedback.map((f) => (f.id === id ? { ...f, status, response: response.trim(), linkedAgentId } : f)),
          })),

        installAgent: (input) => {
          const id = `${input.stage}.${slugify(input.name)}-${newId('a').slice(-4)}`
          const state = get()
          const order = Math.max(0, ...state.registry.filter((a) => a.stage === input.stage).map((a) => a.order)) + 1
          const agent: RegistryAgent = {
            id,
            name: input.name,
            stage: input.stage,
            role: 'step',
            env: 'dev',
            origin: input.origin,
            does: input.does,
            sourcePath: 'src/data/agentRegistry.ts',
            version: 1,
            order,
            tokensIn: input.tokensIn,
            tokensOut: input.tokensOut,
            connectors: input.connectors,
            ...(input.catalogKey ? { catalogKey: input.catalogKey } : {}),
          }
          set({
            registry: [...state.registry, agent],
            agentChanges: [
              { id: newId('chg'), at: new Date().toISOString(), by: state.currentUserId, stage: input.stage, agentId: id, text: `${input.name} added to ${stageDef(input.stage).label} in dev.`, feedbackIds: [] },
              ...state.agentChanges,
            ],
          })
          return id
        },

        moveAgent: (id, direction) => {
          const state = get()
          const agent = state.registry.find((a) => a.id === id)
          if (!agent || agent.role === 'lead') return
          const env = direction === 'promote' ? NEXT_ENV[agent.env] : PREV_ENV[agent.env]
          if (!env) return
          // Demo agents (no code behind them) can be tried in dev but never reach test or prod.
          if (direction === 'promote' && !hasImpl(id)) return
          const now = new Date().toISOString()
          const toProd = env === 'prod'
          const linked = toProd ? state.feedback.filter((f) => f.linkedAgentId === id && f.status !== 'shipped') : []
          const replaced = toProd && agent.replaces ? state.registry.find((a) => a.id === agent.replaces) : undefined
          const text = toProd
            ? `${agent.name} is live in ${stageDef(agent.stage).label}${replaced ? `, replacing ${replaced.name}` : ''}.`
            : `${agent.name} moved to ${env}.`
          set({
            registry: state.registry.map((a) =>
              a.id === id ? { ...a, env } : replaced && a.id === replaced.id ? { ...a, retired: true } : a,
            ),
            feedback: state.feedback.map((f) =>
              linked.includes(f) ? { ...f, status: 'shipped', response: f.response || `${agent.name} is now live.` } : f,
            ),
            agentChanges: [
              { id: newId('chg'), at: now, by: state.currentUserId, stage: agent.stage, agentId: id, text, feedbackIds: linked.map((f) => f.id) },
              ...state.agentChanges,
            ],
          })
        },

        retireAgent: (id) => {
          const state = get()
          const agent = state.registry.find((a) => a.id === id)
          if (!agent || agent.role === 'lead') return
          set({
            registry: state.registry.map((a) => (a.id === id ? { ...a, retired: true } : a)),
            agentChanges: [
              { id: newId('chg'), at: new Date().toISOString(), by: state.currentUserId, stage: agent.stage, agentId: id, text: `${agent.name} retired.`, feedbackIds: [] },
              ...state.agentChanges,
            ],
          })
        },

        toggleStar: (key) =>
          set((state) => ({ starred: state.starred.includes(key) ? state.starred.filter((k) => k !== key) : [...state.starred, key] })),

        recordCall: (call) => set((state) => ({ callLog: [call, ...state.callLog].slice(0, 30) })),
        addTestRun: (run) => set((state) => ({ testRuns: [run, ...state.testRuns].slice(0, 50) })),
        addInboundEmail: (email) => set((state) => ({ inbox: [email, ...state.inbox] })),

        setCompanyRound: (companyId, round) => update(companyId, (c) => void (c.round = round)),
        updateFund: (patch) => set((state) => ({ fund: { ...state.fund, ...patch } })),
        setCurrentUser: (userId) => set({ currentUserId: userId }),
        setLiveAgents: (on) => set({ liveAgents: on }),
        resetDemo: () => set({ ...seedState(), currentUserId: DEFAULT_USER_ID, liveAgents: false }),
      }
    },
    {
      name: 'cairn-demo',
      storage: createJSONStorage(() => localStorage),
      version: 4,
      // Older saved demos predate the agent network; start them fresh.
      migrate: () => ({ ...seedState(), currentUserId: DEFAULT_USER_ID, liveAgents: false }) as unknown as CairnState,
    },
  ),
)
