import { beforeEach, describe, expect, it } from 'vitest'
import { useWarRoomStore } from '../useWarRoomStore.ts'

describe('useWarRoomStore', () => {
  beforeEach(() => {
    useWarRoomStore.getState().loadScenario('vendor-lock-in')
    useWarRoomStore.getState().resetInterview()
    useWarRoomStore.getState().setActiveView('intake')
  })

  it('loads executive scenarios and recomputes solver results immediately', () => {
    const store = useWarRoomStore.getState()
    store.loadScenario('geopolitical-ceasefire')

    const next = useWarRoomStore.getState()
    expect(next.model.id).toBe('geopolitical-ceasefire')
    expect(next.activeView).toBe('war-room')
    expect(next.solverResult.robustness).toBeDefined()
    expect(next.model.sliders.length).toBeGreaterThanOrEqual(3)
  })

  it('applies sensitivity slider overrides to effectiveModel and solverResult', () => {
    useWarRoomStore.getState().loadScenario('geopolitical-ceasefire')
    const initial = useWarRoomStore.getState()
    const slider = initial.model.sliders[0]
    expect(slider).toBeDefined()

    initial.setSliderValue(slider.id, slider.max)
    const updated = useWarRoomStore.getState()
    expect(updated.sliderOverrides[slider.id]).toBe(slider.max)
    expect(updated.effectiveModel).not.toEqual(updated.model)

    updated.resetSliders()
    expect(useWarRoomStore.getState().sliderOverrides[slider.id]).toBe(slider.defaultValue)
  })

  it('supports editing payoffs, bounds clamping (2..5), index deletion, and invalid payoff guards', () => {
    useWarRoomStore.getState().loadScenario('prisoners-dilemma')

    // Cannot shrink below 2x2
    useWarRoomStore.getState().removeRow()
    useWarRoomStore.getState().removeCol()
    expect(useWarRoomStore.getState().model.rowStrategies).toHaveLength(2)
    expect(useWarRoomStore.getState().model.colStrategies).toHaveLength(2)

    // Expand up to max 5x5 and verify upper clamp
    for (let i = 0; i < 5; i += 1) {
      useWarRoomStore.getState().addRow()
      useWarRoomStore.getState().addCol()
    }
    expect(useWarRoomStore.getState().model.rowStrategies).toHaveLength(5)
    expect(useWarRoomStore.getState().model.colStrategies).toHaveLength(5)

    // Payoff updates + non-finite / -0 guards
    useWarRoomStore.getState().setPayoff(2, 2, 'row', 9)
    expect(useWarRoomStore.getState().model.payoffs[2][2].rowPayoff).toBe(9)
    useWarRoomStore.getState().setPayoff(2, 2, 'row', Number.NaN)
    useWarRoomStore.getState().setPayoff(2, 2, 'row', Number.POSITIVE_INFINITY)
    expect(useWarRoomStore.getState().model.payoffs[2][2].rowPayoff).toBe(9)
    useWarRoomStore.getState().setPayoff(2, 2, 'col', -0)
    expect(Object.is(useWarRoomStore.getState().model.payoffs[2][2].colPayoff, 0)).toBe(true)

    // Delete specific middle row/col and verify remaining strategies stay unique on re-add
    useWarRoomStore.getState().removeRow(1)
    useWarRoomStore.getState().removeCol(1)
    expect(useWarRoomStore.getState().model.rowStrategies).toHaveLength(4)
    expect(useWarRoomStore.getState().model.colStrategies).toHaveLength(4)
    useWarRoomStore.getState().addRow()
    const rowIds = useWarRoomStore.getState().model.rowStrategies.map((s) => s.id)
    expect(new Set(rowIds).size).toBe(rowIds.length)
  })

  it('runs the full mock AI intake flow and populates the War Room', async () => {
    const store = useWarRoomStore.getState()
    store.setRawScenario(
      'We are negotiating an exclusive supply deal with a sole-source vendor before peak quarter.',
    )
    await store.startInterview()

    const afterQuestions = useWarRoomStore.getState()
    expect(afterQuestions.interviewQuestions).toHaveLength(5)

    for (const q of afterQuestions.interviewQuestions) {
      afterQuestions.setInterviewAnswer(q.id, `Answer for ${q.dimension}`)
    }

    await useWarRoomStore.getState().generateModelFromInterview()
    const afterGenerate = useWarRoomStore.getState()
    expect(afterGenerate.activeView).toBe('war-room')
    expect(afterGenerate.model.payoffs.length).toBeGreaterThanOrEqual(2)
    expect(afterGenerate.solverResult.robustness).toBeDefined()
  })

  it('simulates adversarial Red-Team pushback in mock mode', async () => {
    useWarRoomStore.getState().loadScenario('vendor-lock-in')
    await useWarRoomStore
      .getState()
      .submitRedTeamProposal('We demand a 10% discount or we walk away tomorrow.')

    const history = useWarRoomStore.getState().redTeamHistory
    expect(history).toHaveLength(2)
    expect(history[0].role).toBe('operator')
    expect(history[1].role).toBe('counterpart')
    expect(history[1].exposedWeaknesses?.length).toBeGreaterThan(0)
  })

  it('records and resets Guided Learning Arena drill attempts', () => {
    const store = useWarRoomStore.getState()
    store.resetLearningProgress()

    store.recordDrillAttempt({
      drillId: 'yale-prisoners-dilemma',
      selectedChoiceId: 'a',
      selectedFactors: ['dominant-strategy'],
      choiceCorrect: true,
      factorAccuracy: 1,
      completedAt: new Date().toISOString(),
    })

    expect(useWarRoomStore.getState().learningAttempts['yale-prisoners-dilemma']?.choiceCorrect).toBe(
      true,
    )

    useWarRoomStore.getState().resetLearningProgress()
    expect(Object.keys(useWarRoomStore.getState().learningAttempts)).toHaveLength(0)
  })

  it('saves, updates, reloads (with sliders and Red-Team history), renames, duplicates, and deletes custom scenarios', async () => {
    // Clean any pre-existing saved scenarios
    for (const item of [...useWarRoomStore.getState().savedScenarios]) {
      useWarRoomStore.getState().deleteSavedScenario(item.id)
    }

    useWarRoomStore.getState().loadScenario('vendor-lock-in')
    const firstSlider = useWarRoomStore.getState().model.sliders[0]
    useWarRoomStore.getState().setPayoff(0, 0, 'row', 77)
    useWarRoomStore.getState().setSliderValue(firstSlider.id, firstSlider.max)
    await useWarRoomStore.getState().submitRedTeamProposal('Propose phased escrow milestones.')

    const saved = useWarRoomStore.getState().saveCurrentScenario('Q4 Sole-Source Deal')
    expect(saved.name).toBe('Q4 Sole-Source Deal')
    expect(useWarRoomStore.getState().activeSavedScenarioId).toBe(saved.id)
    expect(useWarRoomStore.getState().savedScenarios).toHaveLength(1)

    // Switch away to a different built-in scenario, then reload the saved one
    useWarRoomStore.getState().loadScenario('prisoners-dilemma')
    expect(useWarRoomStore.getState().activeSavedScenarioId).toBeNull()

    useWarRoomStore.getState().loadSavedScenario(saved.id)
    const reloaded = useWarRoomStore.getState()
    expect(reloaded.activeSavedScenarioId).toBe(saved.id)
    expect(reloaded.model.payoffs[0][0].rowPayoff).toBe(77)
    expect(reloaded.sliderOverrides[firstSlider.id]).toBe(firstSlider.max)
    expect(reloaded.redTeamHistory).toHaveLength(2)

    // Rename active saved scenario
    reloaded.renameSavedScenario(saved.id, 'Q4 Sole-Source Deal — Final')
    expect(useWarRoomStore.getState().model.title).toBe('Q4 Sole-Source Deal — Final')
    expect(useWarRoomStore.getState().savedScenarios[0]?.name).toBe('Q4 Sole-Source Deal — Final')

    // Duplicate saved scenario
    const copy = useWarRoomStore.getState().duplicateSavedScenario(saved.id)
    expect(copy).not.toBeNull()
    expect(copy?.name).toBe('Q4 Sole-Source Deal — Final (Copy)')
    expect(useWarRoomStore.getState().savedScenarios).toHaveLength(2)

    // Delete both
    useWarRoomStore.getState().deleteSavedScenario(saved.id)
    expect(useWarRoomStore.getState().activeSavedScenarioId).toBeNull()
    if (copy) {
      useWarRoomStore.getState().deleteSavedScenario(copy.id)
    }
    expect(useWarRoomStore.getState().savedScenarios).toHaveLength(0)
  })
})
