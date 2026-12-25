import { afterEach, describe, expect, it } from 'vitest'
import { getSupabaseRuntimeConfig } from '../../config/runtimeConfig.ts'
import { useWarRoomStore } from '../../state/useWarRoomStore.ts'
import type { DrillAttempt } from '../../types/learning.ts'
import type { SavedScenarioRecord } from '../../types/strategy.ts'
import {
  mergeLearningAttempts,
  mergeSavedScenarios,
  type WorkspaceSnapshot,
} from '../accountSync.ts'
import { createDefaultGameModel, getScenarioById } from '../mockScenarios.ts'

describe('accountSync merge helpers and runtime config', () => {
  afterEach(() => {
    if (typeof window !== 'undefined') {
      delete window.__APP_CONFIG__
    }
  })

  it('merges local guest saved scenarios with cloud records keeping the newest updatedAt', () => {
    const modelA = createDefaultGameModel()
    const modelB = getScenarioById('prisoners-dilemma') ?? createDefaultGameModel()

    const local: SavedScenarioRecord[] = [
      {
        id: 'local-only',
        name: 'Guest Deal',
        savedAt: '2026-12-25T10:00:00.000Z',
        updatedAt: '2026-12-25T10:00:00.000Z',
        model: modelA,
        sliderOverrides: {},
        redTeamHistory: [],
      },
      {
        id: 'shared-1',
        name: 'Updated Locally',
        savedAt: '2026-12-25T08:00:00.000Z',
        updatedAt: '2026-12-25T12:00:00.000Z',
        model: modelA,
        sliderOverrides: {},
        redTeamHistory: [],
      },
    ]

    const cloud: SavedScenarioRecord[] = [
      {
        id: 'shared-1',
        name: 'Older Cloud Copy',
        savedAt: '2026-12-25T08:00:00.000Z',
        updatedAt: '2026-12-25T09:00:00.000Z',
        model: modelA,
        sliderOverrides: {},
        redTeamHistory: [],
      },
      {
        id: 'cloud-only',
        name: 'Past Cloud Game',
        savedAt: '2026-12-25T11:00:00.000Z',
        updatedAt: '2026-12-25T11:00:00.000Z',
        model: modelB,
        sliderOverrides: {},
        redTeamHistory: [],
      },
    ]

    const { merged, toUpload } = mergeSavedScenarios(local, cloud)
    expect(merged.map((r) => r.id)).toEqual(['shared-1', 'cloud-only', 'local-only'])
    expect(merged[0].name).toBe('Updated Locally')
    expect(toUpload.map((r) => r.id).sort()).toEqual(['local-only', 'shared-1'])
  })

  it('merges local and cloud Learning Arena drill attempts keeping the most recent completion', () => {
    const local: Record<string, DrillAttempt> = {
      'drill-1': {
        drillId: 'drill-1',
        selectedChoiceId: 'a',
        selectedFactors: ['dominant-strategy'],
        choiceCorrect: true,
        factorAccuracy: 1,
        completedAt: '2026-12-25T12:00:00.000Z',
      },
      'drill-2': {
        drillId: 'drill-2',
        selectedChoiceId: 'b',
        selectedFactors: ['repeated-horizon'],
        choiceCorrect: false,
        factorAccuracy: 0.6,
        completedAt: '2026-12-25T09:00:00.000Z',
      },
    }

    const cloud: Record<string, DrillAttempt> = {
      'drill-2': {
        drillId: 'drill-2',
        selectedChoiceId: 'a',
        selectedFactors: ['repeated-horizon'],
        choiceCorrect: true,
        factorAccuracy: 1,
        completedAt: '2026-12-25T11:00:00.000Z',
      },
      'drill-3': {
        drillId: 'drill-3',
        selectedChoiceId: 'c',
        selectedFactors: ['asymmetric-info'],
        choiceCorrect: true,
        factorAccuracy: 0.8,
        completedAt: '2026-12-25T10:00:00.000Z',
      },
    }

    const { merged, toUpload } = mergeLearningAttempts(local, cloud)
    expect(Object.keys(merged).sort()).toEqual(['drill-1', 'drill-2', 'drill-3'])
    expect(merged['drill-2'].choiceCorrect).toBe(true)
    expect(toUpload.map((a) => a.drillId)).toEqual(['drill-1'])
  })

  it('hydrates workspace position, saved games, and learning progress and resets cleanly on sign-out', () => {
    const pd = getScenarioById('prisoners-dilemma') ?? createDefaultGameModel()
    const snapshot: WorkspaceSnapshot = {
      activeView: 'war-room',
      theme: 'light',
      rawScenario: 'Saved draft scenario',
      currentModel: pd,
      sliderOverrides: {},
      redTeamHistory: [],
      activeSavedScenarioId: 'saved-1',
      updatedAt: '2026-12-25T12:00:00.000Z',
    }

    useWarRoomStore.getState().hydrateFromCloud({
      workspace: snapshot,
      savedScenarios: [
        {
          id: 'saved-1',
          name: 'My Saved PD',
          savedAt: '2026-12-25T12:00:00.000Z',
          updatedAt: '2026-12-25T12:00:00.000Z',
          model: pd,
          sliderOverrides: {},
          redTeamHistory: [],
        },
      ],
      learningAttempts: {
        'drill-pd': {
          drillId: 'drill-pd',
          selectedChoiceId: 'b',
          selectedFactors: ['dominant-strategy'],
          choiceCorrect: true,
          factorAccuracy: 1,
          completedAt: '2026-12-25T12:00:00.000Z',
        },
      },
    })

    const hydrated = useWarRoomStore.getState()
    expect(hydrated.activeView).toBe('war-room')
    expect(hydrated.theme).toBe('light')
    expect(hydrated.model.id).toBe(pd.id)
    expect(hydrated.savedScenarios).toHaveLength(1)
    expect(hydrated.learningAttempts['drill-pd']?.choiceCorrect).toBe(true)

    const exportedSnap = hydrated.getWorkspaceSnapshot()
    expect(exportedSnap.rawScenario).toBe('Saved draft scenario')
    expect(exportedSnap.activeSavedScenarioId).toBe('saved-1')

    useWarRoomStore.getState().resetUserSessionState()
    const cleared = useWarRoomStore.getState()
    expect(cleared.savedScenarios).toHaveLength(0)
    expect(Object.keys(cleared.learningAttempts)).toHaveLength(0)
    expect(cleared.activeSavedScenarioId).toBeNull()
    expect(cleared.activeView).toBe('intake')
  })

  it('returns null Supabase config when unconfigured in test environment', () => {
    expect(getSupabaseRuntimeConfig()).toBeNull()
  })
})
