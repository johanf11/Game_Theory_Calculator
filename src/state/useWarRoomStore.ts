import { create } from 'zustand'
import type { WorkspaceSnapshot } from '../services/accountSync.ts'
import {
  DEFAULT_AI_CONFIG,
  generateGameModelFromIntake,
  generateIntakeQuestions,
  simulateRedTeamPushback,
} from '../services/aiStrategist.ts'
import {
  cloneGameModel,
  createDefaultGameModel,
  getScenarioById,
} from '../services/mockScenarios.ts'
import { applySliderOverrides, solveGame } from '../solver/index.ts'
import type { DrillAttempt } from '../types/learning.ts'
import {
  MAX_STRATEGIES,
  MIN_STRATEGIES,
  type AiConfig,
  type ConfidenceLevel,
  type GameModel,
  type InterviewQuestion,
  type PlayerId,
  type RedTeamMessage,
  type SavedScenarioRecord,
  type SolverResult,
} from '../types/strategy.ts'

export type ActiveView = 'intake' | 'war-room' | 'learning'
export type ThemeMode = 'dark' | 'light'

const LEARNING_STORAGE_KEY = 'gtc-learning-attempts-v1'
const SAVED_SCENARIOS_STORAGE_KEY = 'gtc-saved-scenarios-v1'
const WORKSPACE_STORAGE_KEY = 'gtc-workspace-v1'

function loadPersistedAttempts(): Record<string, DrillAttempt> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {}
    const raw = window.localStorage.getItem(LEARNING_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, DrillAttempt>
    }
    return {}
  } catch {
    return {}
  }
}

function savePersistedAttempts(attempts: Record<string, DrillAttempt>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(attempts))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadPersistedScenarios(): SavedScenarioRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return []
    const raw = window.localStorage.getItem(SAVED_SCENARIOS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedScenarioRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedScenarioRecord).id === 'string' &&
        typeof (item as SavedScenarioRecord).name === 'string' &&
        typeof (item as SavedScenarioRecord).model === 'object' &&
        (item as SavedScenarioRecord).model !== null,
    )
  } catch {
    return []
  }
}

function savePersistedScenarios(records: SavedScenarioRecord[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(SAVED_SCENARIOS_STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadPersistedWorkspace(): WorkspaceSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot> | null
    if (!parsed || typeof parsed !== 'object' || !parsed.currentModel) return null
    if (
      !Array.isArray(parsed.currentModel.rowStrategies) ||
      !Array.isArray(parsed.currentModel.colStrategies) ||
      !Array.isArray(parsed.currentModel.payoffs)
    ) {
      return null
    }
    return {
      activeView:
        parsed.activeView === 'war-room' || parsed.activeView === 'learning'
          ? parsed.activeView
          : 'intake',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      rawScenario: typeof parsed.rawScenario === 'string' ? parsed.rawScenario : '',
      currentModel: cloneGameModel(parsed.currentModel),
      sliderOverrides:
        parsed.sliderOverrides && typeof parsed.sliderOverrides === 'object'
          ? { ...parsed.sliderOverrides }
          : buildDefaultOverrides(parsed.currentModel),
      redTeamHistory: Array.isArray(parsed.redTeamHistory) ? parsed.redTeamHistory : [],
      activeSavedScenarioId:
        typeof parsed.activeSavedScenarioId === 'string' ? parsed.activeSavedScenarioId : null,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function savePersistedWorkspace(snapshot: WorkspaceSnapshot): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearPersistedWorkspace(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY)
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function buildDefaultOverrides(model: GameModel): Record<string, number> {
  const overrides: Record<string, number> = {}
  for (const slider of model.sliders) {
    overrides[slider.id] = slider.defaultValue
  }
  return overrides
}

function computeDerived(model: GameModel, sliderOverrides: Record<string, number>) {
  const effectiveModel = applySliderOverrides(model, sliderOverrides)
  const solverResult = solveGame(model, sliderOverrides)
  return { effectiveModel, solverResult }
}

function nextUniqueId(prefix: 'r' | 'c', existingIds: string[]): string {
  const used = new Set(existingIds)
  let counter = existingIds.length
  while (used.has(`${prefix}${counter}`)) {
    counter += 1
  }
  return `${prefix}${counter}`
}

export interface WarRoomState {
  activeView: ActiveView
  theme: ThemeMode

  // Stage 1: AI Guided Intake
  rawScenario: string
  interviewQuestions: InterviewQuestion[]
  interviewAnswers: Record<string, string>
  isAskingQuestions: boolean
  isGeneratingModel: boolean
  aiError: string | null

  // Stage 2 & 3: Strategic Model, Sliders, Solver & Red Team
  model: GameModel
  sliderOverrides: Record<string, number>
  effectiveModel: GameModel
  solverResult: SolverResult
  syncVersion: number
  redTeamHistory: RedTeamMessage[]
  isRedTeaming: boolean

  // Stage 5: Guided Learning Arena (Yale ECON 159)
  learningAttempts: Record<string, DrillAttempt>

  // Custom War-Room Persistence (Saved Scenarios)
  savedScenarios: SavedScenarioRecord[]
  activeSavedScenarioId: string | null

  // Drawers & AI settings
  isTemplateDrawerOpen: boolean
  isAiSettingsOpen: boolean
  aiConfig: AiConfig

  // Actions
  setActiveView: (view: ActiveView) => void
  toggleTheme: () => void
  setRawScenario: (text: string) => void
  startInterview: () => Promise<void>
  setInterviewAnswer: (questionId: string, answer: string) => void
  generateModelFromInterview: () => Promise<void>
  resetInterview: () => void

  loadScenario: (scenarioId: string) => void
  loadCustomModel: (model: GameModel, overrides?: Record<string, number>) => void
  resetCurrentScenario: () => void

  saveCurrentScenario: (name?: string, asNew?: boolean) => SavedScenarioRecord
  loadSavedScenario: (savedId: string) => void
  renameSavedScenario: (savedId: string, name: string) => void
  duplicateSavedScenario: (savedId: string) => SavedScenarioRecord | null
  deleteSavedScenario: (savedId: string) => void

  setPlayerName: (player: PlayerId, name: string) => void
  setStrategyLabel: (player: PlayerId, index: number, label: string) => void
  setPayoff: (row: number, col: number, player: PlayerId, value: number) => void
  setCellConfidence: (row: number, col: number, confidence: ConfidenceLevel) => void
  addRow: () => void
  removeRow: (index?: number) => void
  addCol: () => void
  removeCol: (index?: number) => void

  setSliderValue: (sliderId: string, value: number) => void
  resetSliders: () => void

  submitRedTeamProposal: (proposal: string) => Promise<void>
  clearRedTeamHistory: () => void

  recordDrillAttempt: (attempt: DrillAttempt) => void
  resetLearningProgress: () => void

  setTemplateDrawerOpen: (open: boolean) => void
  setAiSettingsOpen: (open: boolean) => void
  updateAiConfig: (partial: Partial<AiConfig>) => void
  clearAiError: () => void

  getWorkspaceSnapshot: () => WorkspaceSnapshot
  hydrateFromCloud: (payload: {
    workspace: WorkspaceSnapshot | null
    savedScenarios: SavedScenarioRecord[]
    learningAttempts: Record<string, DrillAttempt>
    preserveCurrentModel?: boolean
  }) => void
  resetUserSessionState: () => void
}

const persistedWorkspace = loadPersistedWorkspace()
const initialModel = persistedWorkspace ? persistedWorkspace.currentModel : createDefaultGameModel()
const initialOverrides = persistedWorkspace
  ? { ...buildDefaultOverrides(initialModel), ...persistedWorkspace.sliderOverrides }
  : buildDefaultOverrides(initialModel)
const initialDerived = computeDerived(initialModel, initialOverrides)

export const useWarRoomStore = create<WarRoomState>((set, get) => ({
  activeView: persistedWorkspace?.activeView ?? 'intake',
  theme: persistedWorkspace?.theme ?? 'dark',

  rawScenario: persistedWorkspace?.rawScenario ?? '',
  interviewQuestions: [],
  interviewAnswers: {},
  isAskingQuestions: false,
  isGeneratingModel: false,
  aiError: null,

  model: initialModel,
  sliderOverrides: initialOverrides,
  effectiveModel: initialDerived.effectiveModel,
  solverResult: initialDerived.solverResult,
  syncVersion: 0,
  redTeamHistory: persistedWorkspace?.redTeamHistory ?? [],
  isRedTeaming: false,

  learningAttempts: loadPersistedAttempts(),

  savedScenarios: loadPersistedScenarios(),
  activeSavedScenarioId: persistedWorkspace?.activeSavedScenarioId ?? null,

  isTemplateDrawerOpen: false,
  isAiSettingsOpen: false,
  aiConfig: { ...DEFAULT_AI_CONFIG },

  setActiveView: (view) => set({ activeView: view }),

  toggleTheme: () =>
    set((state) => ({
      theme: state.theme === 'dark' ? 'light' : 'dark',
    })),

  setRawScenario: (text) => set({ rawScenario: text, aiError: null }),

  startInterview: async () => {
    const { rawScenario, aiConfig } = get()
    const trimmed = rawScenario.trim()
    if (!trimmed) {
      set({ aiError: 'Describe your negotiation or strategic situation first.' })
      return
    }
    set({ isAskingQuestions: true, aiError: null })
    try {
      const questions = await generateIntakeQuestions(trimmed, aiConfig)
      set({
        interviewQuestions: questions,
        interviewAnswers: {},
        isAskingQuestions: false,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate intake questions.'
      set({ isAskingQuestions: false, aiError: message })
    }
  },

  setInterviewAnswer: (questionId, answer) =>
    set((state) => ({
      interviewAnswers: {
        ...state.interviewAnswers,
        [questionId]: answer,
      },
    })),

  generateModelFromInterview: async () => {
    const { rawScenario, interviewQuestions, interviewAnswers, aiConfig } = get()
    if (!rawScenario.trim()) {
      set({ aiError: 'Enter a scenario description before generating a strategic model.' })
      return
    }
    set({ isGeneratingModel: true, aiError: null })
    try {
      const generated = await generateGameModelFromIntake(
        rawScenario.trim(),
        interviewQuestions,
        interviewAnswers,
        aiConfig,
      )
      const cloned = cloneGameModel(generated)
      const sliderOverrides = buildDefaultOverrides(cloned)
      const derived = computeDerived(cloned, sliderOverrides)
      set((state) => ({
        model: cloned,
        sliderOverrides,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        redTeamHistory: [],
        activeSavedScenarioId: null,
        activeView: 'war-room',
        isGeneratingModel: false,
        syncVersion: state.syncVersion + 1,
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate strategic model.'
      set({ isGeneratingModel: false, aiError: message })
    }
  },

  resetInterview: () =>
    set({
      rawScenario: '',
      interviewQuestions: [],
      interviewAnswers: {},
      aiError: null,
    }),

  loadScenario: (scenarioId) => {
    const found = getScenarioById(scenarioId)
    if (!found) {
      return
    }
    const cloned = cloneGameModel(found)
    const sliderOverrides = buildDefaultOverrides(cloned)
    const derived = computeDerived(cloned, sliderOverrides)
    set((state) => ({
      model: cloned,
      sliderOverrides,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      redTeamHistory: [],
      activeSavedScenarioId: null,
      activeView: 'war-room',
      isTemplateDrawerOpen: false,
      aiError: null,
      syncVersion: state.syncVersion + 1,
    }))
  },

  loadCustomModel: (customModel, overrides) => {
    const cloned = cloneGameModel(customModel)
    const defaults = buildDefaultOverrides(cloned)
    const sliderOverrides = overrides ? { ...defaults, ...overrides } : defaults
    const derived = computeDerived(cloned, sliderOverrides)
    set((state) => ({
      model: cloned,
      sliderOverrides,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      redTeamHistory: [],
      activeSavedScenarioId: null,
      activeView: 'war-room',
      syncVersion: state.syncVersion + 1,
    }))
  },

  resetCurrentScenario: () => {
    const { model, activeSavedScenarioId, savedScenarios } = get()
    if (activeSavedScenarioId) {
      const saved = savedScenarios.find((s) => s.id === activeSavedScenarioId)
      if (saved) {
        const cloned = cloneGameModel(saved.model)
        const defaults = buildDefaultOverrides(cloned)
        const sliderOverrides = { ...defaults, ...saved.sliderOverrides }
        const derived = computeDerived(cloned, sliderOverrides)
        set((state) => ({
          model: cloned,
          sliderOverrides,
          effectiveModel: derived.effectiveModel,
          solverResult: derived.solverResult,
          redTeamHistory: saved.redTeamHistory.map((m) => ({ ...m })),
          syncVersion: state.syncVersion + 1,
        }))
        return
      }
    }
    const base = getScenarioById(model.id) ?? createDefaultGameModel()
    const cloned = cloneGameModel(base)
    const sliderOverrides = buildDefaultOverrides(cloned)
    const derived = computeDerived(cloned, sliderOverrides)
    set((state) => ({
      model: cloned,
      sliderOverrides,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      redTeamHistory: [],
      activeSavedScenarioId: null,
      syncVersion: state.syncVersion + 1,
    }))
  },

  saveCurrentScenario: (name, asNew = false) => {
    const { model, sliderOverrides, redTeamHistory, savedScenarios, activeSavedScenarioId } = get()
    const now = new Date().toISOString()
    const existing = !asNew && activeSavedScenarioId
      ? savedScenarios.find((s) => s.id === activeSavedScenarioId)
      : undefined
    const resolvedName = (name?.trim() || existing?.name || model.title || 'Untitled Negotiation').trim()

    const snapshotModel = cloneGameModel(model)
    snapshotModel.title = resolvedName
    const snapshotOverrides = { ...sliderOverrides }
    const snapshotHistory = redTeamHistory.map((m) => ({
      ...m,
      exposedWeaknesses: m.exposedWeaknesses ? [...m.exposedWeaknesses] : undefined,
    }))

    if (existing) {
      const updatedRecord: SavedScenarioRecord = {
        ...existing,
        name: resolvedName,
        updatedAt: now,
        model: snapshotModel,
        sliderOverrides: snapshotOverrides,
        redTeamHistory: snapshotHistory,
      }
      const nextSaved = [
        updatedRecord,
        ...savedScenarios.filter((s) => s.id !== existing.id),
      ]
      savePersistedScenarios(nextSaved)
      const derived = computeDerived(snapshotModel, snapshotOverrides)
      set({
        model: snapshotModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        savedScenarios: nextSaved,
        activeSavedScenarioId: existing.id,
      })
      return updatedRecord
    }

    const id = `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    snapshotModel.id = id
    const newRecord: SavedScenarioRecord = {
      id,
      name: resolvedName,
      savedAt: now,
      updatedAt: now,
      model: snapshotModel,
      sliderOverrides: snapshotOverrides,
      redTeamHistory: snapshotHistory,
    }
    const nextSaved = [newRecord, ...savedScenarios]
    savePersistedScenarios(nextSaved)
    const derived = computeDerived(snapshotModel, snapshotOverrides)
    set({
      model: snapshotModel,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      savedScenarios: nextSaved,
      activeSavedScenarioId: id,
    })
    return newRecord
  },

  loadSavedScenario: (savedId) => {
    const found = get().savedScenarios.find((s) => s.id === savedId)
    if (!found) return
    const cloned = cloneGameModel(found.model)
    const defaults = buildDefaultOverrides(cloned)
    const sliderOverrides = { ...defaults, ...found.sliderOverrides }
    const derived = computeDerived(cloned, sliderOverrides)
    set((state) => ({
      model: cloned,
      sliderOverrides,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      redTeamHistory: found.redTeamHistory.map((m) => ({
        ...m,
        exposedWeaknesses: m.exposedWeaknesses ? [...m.exposedWeaknesses] : undefined,
      })),
      activeSavedScenarioId: found.id,
      activeView: 'war-room',
      isTemplateDrawerOpen: false,
      aiError: null,
      syncVersion: state.syncVersion + 1,
    }))
  },

  renameSavedScenario: (savedId, name) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const now = new Date().toISOString()
    set((state) => {
      const nextSaved = state.savedScenarios.map((item) =>
        item.id !== savedId
          ? item
          : {
              ...item,
              name: trimmed,
              updatedAt: now,
              model: { ...item.model, title: trimmed },
            },
      )
      savePersistedScenarios(nextSaved)
      if (state.activeSavedScenarioId === savedId) {
        const nextModel = { ...state.model, title: trimmed }
        const derived = computeDerived(nextModel, state.sliderOverrides)
        return {
          savedScenarios: nextSaved,
          model: nextModel,
          effectiveModel: derived.effectiveModel,
          solverResult: derived.solverResult,
        }
      }
      return { savedScenarios: nextSaved }
    })
  },

  duplicateSavedScenario: (savedId) => {
    const { savedScenarios } = get()
    const source = savedScenarios.find((s) => s.id === savedId)
    if (!source) return null
    const now = new Date().toISOString()
    const newId = `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const copyName = `${source.name} (Copy)`
    const clonedModel = cloneGameModel(source.model)
    clonedModel.id = newId
    clonedModel.title = copyName
    const copyRecord: SavedScenarioRecord = {
      id: newId,
      name: copyName,
      savedAt: now,
      updatedAt: now,
      model: clonedModel,
      sliderOverrides: { ...source.sliderOverrides },
      redTeamHistory: source.redTeamHistory.map((m) => ({
        ...m,
        exposedWeaknesses: m.exposedWeaknesses ? [...m.exposedWeaknesses] : undefined,
      })),
    }
    const nextSaved = [copyRecord, ...savedScenarios]
    savePersistedScenarios(nextSaved)
    set({ savedScenarios: nextSaved })
    return copyRecord
  },

  deleteSavedScenario: (savedId) =>
    set((state) => {
      const nextSaved = state.savedScenarios.filter((s) => s.id !== savedId)
      savePersistedScenarios(nextSaved)
      return {
        savedScenarios: nextSaved,
        activeSavedScenarioId:
          state.activeSavedScenarioId === savedId ? null : state.activeSavedScenarioId,
      }
    }),

  setPlayerName: (player, name) =>
    set((state) => {
      const nextModel: GameModel =
        player === 'row'
          ? { ...state.model, rowPlayer: { ...state.model.rowPlayer, name } }
          : { ...state.model, colPlayer: { ...state.model.colPlayer, name } }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  setStrategyLabel: (player, index, label) =>
    set((state) => {
      if (player === 'row') {
        if (index < 0 || index >= state.model.rowStrategies.length) return state
        const rowStrategies = state.model.rowStrategies.map((s, idx) =>
          idx === index ? { ...s, label } : s,
        )
        const nextModel = { ...state.model, rowStrategies }
        const derived = computeDerived(nextModel, state.sliderOverrides)
        return {
          model: nextModel,
          effectiveModel: derived.effectiveModel,
          solverResult: derived.solverResult,
        }
      }
      if (index < 0 || index >= state.model.colStrategies.length) return state
      const colStrategies = state.model.colStrategies.map((s, idx) =>
        idx === index ? { ...s, label } : s,
      )
      const nextModel = { ...state.model, colStrategies }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  setPayoff: (row, col, player, value) =>
    set((state) => {
      if (!Number.isFinite(value)) return state
      if (
        row < 0 ||
        row >= state.model.rowStrategies.length ||
        col < 0 ||
        col >= state.model.colStrategies.length
      ) {
        return state
      }
      const normalized = Object.is(value, -0) ? 0 : value
      const payoffs = state.model.payoffs.map((payoffRow, r) =>
        r !== row
          ? payoffRow
          : payoffRow.map((cell, c) => {
              if (c !== col) return cell
              if (player === 'row') {
                const delta = normalized - cell.rowPayoff
                return {
                  ...cell,
                  rowPayoff: normalized,
                  rowRange: cell.rowRange
                    ? {
                        ...cell.rowRange,
                        min: Math.round((cell.rowRange.min + delta) * 100) / 100,
                        expected: normalized,
                        max: Math.round((cell.rowRange.max + delta) * 100) / 100,
                      }
                    : undefined,
                }
              }
              const delta = normalized - cell.colPayoff
              return {
                ...cell,
                colPayoff: normalized,
                colRange: cell.colRange
                  ? {
                      ...cell.colRange,
                      min: Math.round((cell.colRange.min + delta) * 100) / 100,
                      expected: normalized,
                      max: Math.round((cell.colRange.max + delta) * 100) / 100,
                    }
                  : undefined,
              }
            }),
      )
      const nextModel = { ...state.model, payoffs }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  setCellConfidence: (row, col, confidence) =>
    set((state) => {
      if (
        row < 0 ||
        row >= state.model.rowStrategies.length ||
        col < 0 ||
        col >= state.model.colStrategies.length
      ) {
        return state
      }
      const payoffs = state.model.payoffs.map((payoffRow, r) =>
        r !== row
          ? payoffRow
          : payoffRow.map((cell, c) =>
              c !== col
                ? cell
                : {
                    ...cell,
                    confidence,
                    rowRange: cell.rowRange ? { ...cell.rowRange, confidence } : undefined,
                    colRange: cell.colRange ? { ...cell.colRange, confidence } : undefined,
                  },
            ),
      )
      const nextModel = { ...state.model, payoffs }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  addRow: () =>
    set((state) => {
      if (state.model.rowStrategies.length >= MAX_STRATEGIES) return state
      const newId = nextUniqueId(
        'r',
        state.model.rowStrategies.map((s) => s.id),
      )
      const rowStrategies = [
        ...state.model.rowStrategies,
        { id: newId, label: `Option ${state.model.rowStrategies.length + 1}` },
      ]
      const newRow = state.model.colStrategies.map(() => ({
        rowPayoff: 0,
        colPayoff: 0,
        confidence: 'medium' as const,
      }))
      const nextModel = {
        ...state.model,
        rowStrategies,
        payoffs: [...state.model.payoffs, newRow],
      }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        syncVersion: state.syncVersion + 1,
      }
    }),

  removeRow: (index) =>
    set((state) => {
      if (state.model.rowStrategies.length <= MIN_STRATEGIES) return state
      const removeIdx =
        index !== undefined && index >= 0 && index < state.model.rowStrategies.length
          ? index
          : state.model.rowStrategies.length - 1
      const rowStrategies = state.model.rowStrategies.filter((_, idx) => idx !== removeIdx)
      const payoffs = state.model.payoffs.filter((_, idx) => idx !== removeIdx)
      const nextModel = { ...state.model, rowStrategies, payoffs }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        syncVersion: state.syncVersion + 1,
      }
    }),

  addCol: () =>
    set((state) => {
      if (state.model.colStrategies.length >= MAX_STRATEGIES) return state
      const newId = nextUniqueId(
        'c',
        state.model.colStrategies.map((s) => s.id),
      )
      const colStrategies = [
        ...state.model.colStrategies,
        { id: newId, label: `Response ${state.model.colStrategies.length + 1}` },
      ]
      const payoffs = state.model.payoffs.map((payoffRow) => [
        ...payoffRow,
        { rowPayoff: 0, colPayoff: 0, confidence: 'medium' as const },
      ])
      const nextModel = { ...state.model, colStrategies, payoffs }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        syncVersion: state.syncVersion + 1,
      }
    }),

  removeCol: (index) =>
    set((state) => {
      if (state.model.colStrategies.length <= MIN_STRATEGIES) return state
      const removeIdx =
        index !== undefined && index >= 0 && index < state.model.colStrategies.length
          ? index
          : state.model.colStrategies.length - 1
      const colStrategies = state.model.colStrategies.filter((_, idx) => idx !== removeIdx)
      const payoffs = state.model.payoffs.map((payoffRow) =>
        payoffRow.filter((_, idx) => idx !== removeIdx),
      )
      const nextModel = { ...state.model, colStrategies, payoffs }
      const derived = computeDerived(nextModel, state.sliderOverrides)
      return {
        model: nextModel,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        syncVersion: state.syncVersion + 1,
      }
    }),

  setSliderValue: (sliderId, value) =>
    set((state) => {
      const sliderOverrides = {
        ...state.sliderOverrides,
        [sliderId]: value,
      }
      const derived = computeDerived(state.model, sliderOverrides)
      return {
        sliderOverrides,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  resetSliders: () =>
    set((state) => {
      const sliderOverrides = buildDefaultOverrides(state.model)
      const derived = computeDerived(state.model, sliderOverrides)
      return {
        sliderOverrides,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
      }
    }),

  submitRedTeamProposal: async (proposal) => {
    const trimmed = proposal.trim()
    if (!trimmed) return

    const operatorMessage: RedTeamMessage = {
      id: `op-${Date.now()}`,
      role: 'operator',
      content: trimmed,
      timestamp: new Date().toISOString(),
    }

    set((state) => ({
      redTeamHistory: [...state.redTeamHistory, operatorMessage],
      isRedTeaming: true,
      aiError: null,
    }))

    const { effectiveModel, solverResult, redTeamHistory, aiConfig } = get()
    try {
      const reply = await simulateRedTeamPushback(
        trimmed,
        effectiveModel,
        solverResult,
        redTeamHistory,
        aiConfig,
      )
      set((state) => ({
        redTeamHistory: [...state.redTeamHistory, reply],
        isRedTeaming: false,
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Red-team simulation failed.'
      set({ isRedTeaming: false, aiError: message })
    }
  },

  clearRedTeamHistory: () => set({ redTeamHistory: [] }),

  recordDrillAttempt: (attempt) =>
    set((state) => {
      const next = {
        ...state.learningAttempts,
        [attempt.drillId]: attempt,
      }
      savePersistedAttempts(next)
      return { learningAttempts: next }
    }),

  resetLearningProgress: () => {
    savePersistedAttempts({})
    set({ learningAttempts: {} })
  },

  setTemplateDrawerOpen: (open) => set({ isTemplateDrawerOpen: open }),
  setAiSettingsOpen: (open) => set({ isAiSettingsOpen: open }),
  updateAiConfig: (partial) =>
    set((state) => ({
      aiConfig: { ...state.aiConfig, ...partial },
      aiError: null,
    })),
  clearAiError: () => set({ aiError: null }),

  getWorkspaceSnapshot: () => {
    const state = get()
    return {
      activeView: state.activeView,
      theme: state.theme,
      rawScenario: state.rawScenario,
      currentModel: cloneGameModel(state.model),
      sliderOverrides: { ...state.sliderOverrides },
      redTeamHistory: [...state.redTeamHistory],
      activeSavedScenarioId: state.activeSavedScenarioId,
      updatedAt: new Date().toISOString(),
    }
  },

  hydrateFromCloud: ({ workspace, savedScenarios, learningAttempts, preserveCurrentModel }) =>
    set((state) => {
      savePersistedScenarios(savedScenarios)
      savePersistedAttempts(learningAttempts)

      if (!workspace || preserveCurrentModel) {
        return {
          savedScenarios,
          learningAttempts,
        }
      }

      const nextModel = cloneGameModel(workspace.currentModel)
      const nextOverrides = {
        ...buildDefaultOverrides(nextModel),
        ...workspace.sliderOverrides,
      }
      const derived = computeDerived(nextModel, nextOverrides)

      const hydratedSnapshot: WorkspaceSnapshot = {
        ...workspace,
        currentModel: nextModel,
        sliderOverrides: nextOverrides,
      }
      savePersistedWorkspace(hydratedSnapshot)

      return {
        activeView: workspace.activeView,
        theme: workspace.theme,
        rawScenario: workspace.rawScenario,
        model: nextModel,
        sliderOverrides: nextOverrides,
        effectiveModel: derived.effectiveModel,
        solverResult: derived.solverResult,
        syncVersion: state.syncVersion + 1,
        redTeamHistory: [...workspace.redTeamHistory],
        activeSavedScenarioId: workspace.activeSavedScenarioId,
        savedScenarios,
        learningAttempts,
      }
    }),

  resetUserSessionState: () => {
    const freshModel = createDefaultGameModel()
    const freshOverrides = buildDefaultOverrides(freshModel)
    const derived = computeDerived(freshModel, freshOverrides)
    savePersistedScenarios([])
    savePersistedAttempts({})
    clearPersistedWorkspace()
    set((state) => ({
      activeView: 'intake',
      rawScenario: '',
      interviewQuestions: [],
      interviewAnswers: {},
      model: freshModel,
      sliderOverrides: freshOverrides,
      effectiveModel: derived.effectiveModel,
      solverResult: derived.solverResult,
      syncVersion: state.syncVersion + 1,
      redTeamHistory: [],
      activeSavedScenarioId: null,
      savedScenarios: [],
      learningAttempts: {},
    }))
  },
}))
