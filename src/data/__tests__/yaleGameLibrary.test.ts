import { describe, expect, it } from 'vitest'
import { solveGame } from '../../solver/index.ts'
import {
  LEARNING_CATEGORIES,
  STRATEGIC_FACTORS,
  type FactorId,
} from '../../types/learning.ts'
import { getYaleDrillById, YALE_GAME_LIBRARY } from '../yaleGameLibrary.ts'

const ALL_FACTOR_IDS: FactorId[] = STRATEGIC_FACTORS.map((factor) => factor.id)

describe('YALE_GAME_LIBRARY (Yale ECON 159 Curriculum)', () => {
  it('contains exactly 24 unique curated drills matching PRD v2 Section 5.B', () => {
    expect(YALE_GAME_LIBRARY).toHaveLength(24)

    const ids = YALE_GAME_LIBRARY.map((drill) => drill.id)
    expect(new Set(ids).size).toBe(24)

    const expectedIds = [
      'yale-prisoners-dilemma',
      'yale-guess-two-thirds',
      'yale-hotelling-median-voter',
      'yale-battle-of-sexes',
      'yale-bank-run',
      'yale-partnership-effort',
      'yale-cournot-bertrand',
      'yale-schelling-focal',
      'yale-penalty-shot',
      'yale-tennis-serve',
      'yale-matching-pennies-rps',
      'yale-hawk-dove',
      'yale-social-conventions',
      'yale-hungry-lions',
      'yale-burning-boats',
      'yale-entry-deterrence',
      'yale-ultimatum-bargaining',
      'yale-war-of-attrition',
      'yale-matchmaker-stackelberg',
      'yale-repeated-pd',
      'yale-repeated-moral-hazard',
      'yale-spence-signaling',
      'yale-informational-unraveling',
      'yale-auctions-winners-curse',
    ]
    expect(ids).toEqual(expectedIds)
  })

  it('covers all 7 LEARNING_CATEGORIES with matching category labels', () => {
    const categoryLabelById = new Map(
      LEARNING_CATEGORIES.map((category) => [category.id, category.label]),
    )
    const coveredCategories = new Set(YALE_GAME_LIBRARY.map((drill) => drill.category))

    expect(coveredCategories.size).toBe(LEARNING_CATEGORIES.length)
    for (const category of LEARNING_CATEGORIES) {
      expect(coveredCategories.has(category.id)).toBe(true)
    }

    for (const drill of YALE_GAME_LIBRARY) {
      expect(drill.categoryLabel).toBe(categoryLabelById.get(drill.category))
    }
  })

  it('provides getYaleDrillById lookup helper', () => {
    const pd = getYaleDrillById('yale-prisoners-dilemma')
    expect(pd?.title).toBe("Prisoner's Dilemma (Grade Game)")

    const auctions = getYaleDrillById('yale-auctions-winners-curse')
    expect(auctions?.lectureRef).toBe('Lecture 24')

    expect(getYaleDrillById('non-existent-drill')).toBeUndefined()
  })

  it('validates blind prompt structure, choices, factor checklists, and debrief content for all 24 drills', () => {
    for (const drill of YALE_GAME_LIBRARY) {
      expect(drill.blindTitle.trim().length).toBeGreaterThan(5)
      expect(drill.title.trim().length).toBeGreaterThan(3)
      expect(drill.prompt.trim().length).toBeGreaterThan(40)
      expect(drill.solutionConcept.trim().length).toBeGreaterThan(5)
      expect(drill.keyLesson.trim().length).toBeGreaterThan(15)
      expect(drill.commonTrap.trim().length).toBeGreaterThan(15)
      expect(drill.executiveAnalogy.trim().length).toBeGreaterThan(15)
      expect(drill.idealAnswer.summary.trim().length).toBeGreaterThan(15)
      expect(drill.idealAnswer.proof.trim().length).toBeGreaterThan(25)

      // Choices & valid idealAnswer.choiceId
      expect(drill.choices.length).toBeGreaterThanOrEqual(3)
      const choiceIds = drill.choices.map((choice) => choice.id)
      expect(new Set(choiceIds).size).toBe(drill.choices.length)
      expect(choiceIds).toContain(drill.idealAnswer.choiceId)

      // Factor checklist & all 5 explanations
      expect(drill.factorChecklist.length).toBeGreaterThan(0)
      for (const factorId of drill.factorChecklist) {
        expect(ALL_FACTOR_IDS).toContain(factorId)
      }
      expect(Object.keys(drill.factorExplanations).sort()).toEqual([...ALL_FACTOR_IDS].sort())
      for (const factorId of ALL_FACTOR_IDS) {
        expect(drill.factorExplanations[factorId].trim().length).toBeGreaterThan(15)
      }
    }
  })

  it('validates rectangular warRoomModel payoff matrices and rich War Room metadata for all 24 drills', () => {
    for (const drill of YALE_GAME_LIBRARY) {
      const model = drill.warRoomModel
      const numRows = model.rowStrategies.length
      const numCols = model.colStrategies.length

      expect(numRows).toBeGreaterThanOrEqual(2)
      expect(numCols).toBeGreaterThanOrEqual(2)
      expect(model.payoffs).toHaveLength(numRows)

      for (const row of model.payoffs) {
        expect(row).toHaveLength(numCols)
        for (const cell of row) {
          expect(Number.isFinite(cell.rowPayoff)).toBe(true)
          expect(Number.isFinite(cell.colPayoff)).toBe(true)
          expect(cell.confidence).toBeDefined()
        }
      }

      expect(model.vetoPlayers.length).toBeGreaterThanOrEqual(1)
      expect(model.incentives.length).toBeGreaterThanOrEqual(2)
      expect(model.credibilityNotes.length).toBeGreaterThanOrEqual(1)
      expect(model.sliders.length).toBeGreaterThanOrEqual(1)
      expect(model.levers.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('solves all 24 warRoomModels cleanly via solveGame with finite robustness diagnostics', () => {
    for (const drill of YALE_GAME_LIBRARY) {
      const result = solveGame(drill.warRoomModel)

      expect(result.rowBestResponses).toHaveLength(drill.warRoomModel.rowStrategies.length)
      expect(result.colBestResponses).toHaveLength(drill.warRoomModel.rowStrategies.length)
      expect(result.paretoOptimal.length).toBeGreaterThan(0)
      expect(result.robustness).toBeDefined()

      const robustness = result.robustness!
      expect(robustness.rowMinimax).not.toBeNull()
      expect(robustness.colMinimax).not.toBeNull()
      expect(Number.isFinite(robustness.rowMinimax!.guaranteedPayoff)).toBe(true)
      expect(Number.isFinite(robustness.colMinimax!.guaranteedPayoff)).toBe(true)
      expect(robustness.recommendedRowLabel).not.toBeNull()
      expect(robustness.recommendedRationale.length).toBeGreaterThan(10)

      if (robustness.expectedRowValueRange) {
        expect(Number.isFinite(robustness.expectedRowValueRange.min)).toBe(true)
        expect(Number.isFinite(robustness.expectedRowValueRange.expected)).toBe(true)
        expect(Number.isFinite(robustness.expectedRowValueRange.max)).toBe(true)
      }

      if (result.mixedEquilibrium) {
        expect(Number.isFinite(result.mixedEquilibrium.rowProb)).toBe(true)
        expect(Number.isFinite(result.mixedEquilibrium.colProb)).toBe(true)
        expect(Number.isFinite(result.mixedEquilibrium.expectedRowPayoff)).toBe(true)
        expect(Number.isFinite(result.mixedEquilibrium.expectedColPayoff)).toBe(true)
      }
    }
  })

  it('verifies canonical Ben Polak equilibrium math across flagship curriculum models', () => {
    // 1. Prisoner's Dilemma: unique PSNE (1, 1) via strict dominance
    const pdResult = solveGame(getYaleDrillById('yale-prisoners-dilemma')!.warRoomModel)
    expect(pdResult.pureEquilibria).toEqual([{ row: 1, col: 1 }])
    expect(pdResult.dominanceSteps.length).toBeGreaterThanOrEqual(2)

    // 2. Guess 2/3 of the Average: 3x3 IESDS collapses uniquely to (2, 2)
    const twoThirdsResult = solveGame(getYaleDrillById('yale-guess-two-thirds')!.warRoomModel)
    expect(twoThirdsResult.pureEquilibria).toEqual([{ row: 2, col: 2 }])
    expect(twoThirdsResult.dominanceSteps.length).toBeGreaterThanOrEqual(4)

    // 3. Penalty-Shot Soccer: no PSNE, exact MSNE p=0.60, q=0.70, E[Row]=62
    const penaltyResult = solveGame(getYaleDrillById('yale-penalty-shot')!.warRoomModel)
    expect(penaltyResult.pureEquilibria).toHaveLength(0)
    expect(penaltyResult.mixedEquilibrium).not.toBeNull()
    expect(penaltyResult.mixedEquilibrium!.rowProb).toBeCloseTo(0.6, 5)
    expect(penaltyResult.mixedEquilibrium!.colProb).toBeCloseTo(0.7, 5)
    expect(penaltyResult.mixedEquilibrium!.expectedRowPayoff).toBeCloseTo(62, 5)

    // 4. Hawk-Dove (V=4, C=6): 2 asymmetric PSNEs + symmetric ESS p* = V/C = 2/3
    const hawkDoveResult = solveGame(getYaleDrillById('yale-hawk-dove')!.warRoomModel)
    expect(hawkDoveResult.pureEquilibria).toHaveLength(2)
    expect(hawkDoveResult.mixedEquilibrium).not.toBeNull()
    expect(hawkDoveResult.mixedEquilibrium!.rowProb).toBeCloseTo(2 / 3, 5)
    expect(hawkDoveResult.mixedEquilibrium!.colProb).toBeCloseTo(2 / 3, 5)

    // 5. Cournot Duopoly (P=14-Q, MC=2): unique PSNE at (q=4, q=4) -> cell (1, 1)
    const cournotResult = solveGame(getYaleDrillById('yale-cournot-bertrand')!.warRoomModel)
    expect(cournotResult.pureEquilibria).toEqual([{ row: 1, col: 1 }])

    // 6. Repeated PD (delta=0.75): Folk Theorem unlocks (Grim, Grim) alongside (Defect, Defect)
    const repeatedPdResult = solveGame(getYaleDrillById('yale-repeated-pd')!.warRoomModel)
    expect(repeatedPdResult.pureEquilibria).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
    ])
  })
})
