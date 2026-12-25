import { describe, expect, it } from 'vitest'
import type { GameModel, MatrixGame } from '../../types/strategy'
import {
  applySliderOverrides,
  classifyPureEquilibria,
  computeBestResponses,
  computeMinimax,
  computeMixedEquilibrium,
  findDominanceSteps,
  findParetoOptimal,
  findPureEquilibria,
  getDominanceRelation,
  isConstantColPayoffGame,
  runSensitivitySweep,
  solveGame,
} from '../index'

const prisonersDilemma: MatrixGame = {
  title: "Prisoner's Dilemma",
  rowPlayer: { id: 'row', name: 'Player 1' },
  colPlayer: { id: 'col', name: 'Player 2' },
  rowStrategies: [
    { id: 'r0', label: 'Cooperate' },
    { id: 'r1', label: 'Defect' },
  ],
  colStrategies: [
    { id: 'c0', label: 'Cooperate' },
    { id: 'c1', label: 'Defect' },
  ],
  payoffs: [
    [
      { rowPayoff: -1, colPayoff: -1 },
      { rowPayoff: -3, colPayoff: 0 },
    ],
    [
      { rowPayoff: 0, colPayoff: -3 },
      { rowPayoff: -2, colPayoff: -2 },
    ],
  ],
}

const matchingPennies: MatrixGame = {
  title: 'Matching Pennies',
  rowPlayer: { id: 'row', name: 'Matcher' },
  colPlayer: { id: 'col', name: 'Mismatcher' },
  rowStrategies: [
    { id: 'r0', label: 'Heads' },
    { id: 'r1', label: 'Tails' },
  ],
  colStrategies: [
    { id: 'c0', label: 'Heads' },
    { id: 'c1', label: 'Tails' },
  ],
  payoffs: [
    [
      { rowPayoff: 1, colPayoff: -1 },
      { rowPayoff: -1, colPayoff: 1 },
    ],
    [
      { rowPayoff: -1, colPayoff: 1 },
      { rowPayoff: 1, colPayoff: -1 },
    ],
  ],
}

const battleOfTheSexes: MatrixGame = {
  title: 'Battle of the Sexes',
  rowPlayer: { id: 'row', name: 'Alice' },
  colPlayer: { id: 'col', name: 'Bob' },
  rowStrategies: [
    { id: 'r0', label: 'Opera' },
    { id: 'r1', label: 'Football' },
  ],
  colStrategies: [
    { id: 'c0', label: 'Opera' },
    { id: 'c1', label: 'Football' },
  ],
  payoffs: [
    [
      { rowPayoff: 3, colPayoff: 2 },
      { rowPayoff: 0, colPayoff: 0 },
    ],
    [
      { rowPayoff: 0, colPayoff: 0 },
      { rowPayoff: 2, colPayoff: 3 },
    ],
  ],
}

describe("Prisoner's Dilemma", () => {
  it('identifies strictly dominated Cooperate for both players, unique PSNE (Defect, Defect), null MSNE, and Pareto-inferior PSNE', () => {
    const result = solveGame(prisonersDilemma)

    // Best responses: Defect is always the unique best response for both players
    expect(result.rowBestResponses).toEqual([
      [false, false],
      [true, true],
    ])
    expect(result.colBestResponses).toEqual([
      [false, true],
      [false, true],
    ])

    // Unique PSNE at (Defect, Defect) = (1, 1)
    expect(result.pureEquilibria).toEqual([{ row: 1, col: 1 }])

    // Strict dominance eliminates Cooperate (index 0) by Defect (index 1) for both players
    expect(result.dominanceSteps).toHaveLength(2)
    expect(result.dominanceSteps[0]).toMatchObject({
      player: 'row',
      eliminatedIndex: 0,
      dominatedByIndex: 1,
      kind: 'strict',
    })
    expect(result.dominanceSteps[0].rationale).toContain('Player 1')
    expect(result.dominanceSteps[0].rationale).toContain('Defect')
    expect(result.dominanceSteps[0].rationale).toContain('Cooperate')

    expect(result.dominanceSteps[1]).toMatchObject({
      player: 'col',
      eliminatedIndex: 0,
      dominatedByIndex: 1,
      kind: 'strict',
    })
    expect(result.dominanceSteps[1].rationale).toContain('Player 2')
    expect(result.dominanceSteps[1].rationale).toContain('Defect')
    expect(result.dominanceSteps[1].rationale).toContain('Cooperate')

    // No interior MSNE
    expect(result.mixedEquilibrium).toBeNull()

    // (Defect, Defect) is NOT Pareto optimal; the other 3 cells ARE Pareto optimal
    expect(result.paretoOptimal).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ])
  })
})

describe('Matching Pennies', () => {
  it('finds zero PSNE, exact 50/50 MSNE with 0 expected payoffs, non-empty indifferenceSteps, and all 4 cells Pareto optimal', () => {
    const result = solveGame(matchingPennies)

    expect(result.pureEquilibria).toEqual([])
    expect(result.dominanceSteps).toEqual([])

    expect(result.mixedEquilibrium).not.toBeNull()
    expect(result.mixedEquilibrium?.rowProb).toBeCloseTo(0.5, 10)
    expect(result.mixedEquilibrium?.colProb).toBeCloseTo(0.5, 10)
    expect(result.mixedEquilibrium?.expectedRowPayoff).toBe(0)
    expect(result.mixedEquilibrium?.expectedColPayoff).toBe(0)
    expect(result.mixedEquilibrium?.indifferenceSteps.length).toBeGreaterThan(0)
    expect(result.mixedEquilibrium?.indifferenceSteps.join(' ')).toContain('Heads')
    expect(result.mixedEquilibrium?.indifferenceSteps.join(' ')).toContain('Tails')

    // Zero-sum game: every outcome is Pareto optimal
    expect(result.paretoOptimal).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
    ])
  })
})

describe('Battle of the Sexes', () => {
  it('identifies both PSNEs and exact MSNE probabilities and expected payoffs', () => {
    const result = solveGame(battleOfTheSexes)

    expect(result.pureEquilibria).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
    ])
    expect(result.dominanceSteps).toEqual([])

    expect(result.mixedEquilibrium).not.toBeNull()
    // Alice mixes 3/5 Opera, 2/5 Football; Bob mixes 2/5 Opera, 3/5 Football
    expect(result.mixedEquilibrium?.rowProb).toBeCloseTo(0.6, 10)
    expect(result.mixedEquilibrium?.colProb).toBeCloseTo(0.4, 10)
    // Expected payoff for both is 6/5 = 1.2
    expect(result.mixedEquilibrium?.expectedRowPayoff).toBeCloseTo(1.2, 10)
    expect(result.mixedEquilibrium?.expectedColPayoff).toBeCloseTo(1.2, 10)
    expect(result.mixedEquilibrium?.indifferenceSteps.length).toBeGreaterThan(0)

    expect(result.paretoOptimal).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
    ])
  })
})

describe('Weak dominance & multi-round iterated elimination', () => {
  it('solves a 3x3 game via multi-round strict iterated elimination with original indices', () => {
    const strict3x3: MatrixGame = {
      title: '3x3 Strict IEDS',
      rowPlayer: { id: 'row', name: 'Row' },
      colPlayer: { id: 'col', name: 'Col' },
      rowStrategies: [
        { id: 'r0', label: 'Top' },
        { id: 'r1', label: 'Middle' },
        { id: 'r2', label: 'Bottom' },
      ],
      colStrategies: [
        { id: 'c0', label: 'Left' },
        { id: 'c1', label: 'Center' },
        { id: 'c2', label: 'Right' },
      ],
      payoffs: [
        [
          { rowPayoff: 1, colPayoff: 0 },
          { rowPayoff: 1, colPayoff: 2 },
          { rowPayoff: 0, colPayoff: 1 },
        ],
        [
          { rowPayoff: 0, colPayoff: 3 },
          { rowPayoff: 0, colPayoff: 1 },
          { rowPayoff: 2, colPayoff: 0 },
        ],
        [
          { rowPayoff: 3, colPayoff: 1 },
          { rowPayoff: 2, colPayoff: 3 },
          { rowPayoff: 1, colPayoff: 2 },
        ],
      ],
    }

    const result = solveGame(strict3x3)

    expect(result.dominanceSteps).toHaveLength(4)
    expect(result.dominanceSteps.map(({ player, eliminatedIndex, dominatedByIndex, kind }) => ({
      player,
      eliminatedIndex,
      dominatedByIndex,
      kind,
    }))).toEqual([
      { player: 'row', eliminatedIndex: 0, dominatedByIndex: 2, kind: 'strict' },
      { player: 'col', eliminatedIndex: 2, dominatedByIndex: 1, kind: 'strict' },
      { player: 'row', eliminatedIndex: 1, dominatedByIndex: 2, kind: 'strict' },
      { player: 'col', eliminatedIndex: 0, dominatedByIndex: 1, kind: 'strict' },
    ])

    // Survivor (Bottom, Center) = (2, 1) is the unique PSNE
    expect(result.pureEquilibria).toEqual([{ row: 2, col: 1 }])
    // Non-2x2 game has null mixedEquilibrium
    expect(result.mixedEquilibrium).toBeNull()
  })

  it('prioritizes strict dominance before weak dominance and performs multi-round mixed strict/weak elimination', () => {
    const mixedWeakStrict3x3: MatrixGame = {
      title: '3x3 Strict and Weak IEDWS',
      rowPlayer: { id: 'row', name: 'Alpha' },
      colPlayer: { id: 'col', name: 'Beta' },
      rowStrategies: [
        { id: 'r0', label: 'Top' },
        { id: 'r1', label: 'Middle' },
        { id: 'r2', label: 'Bottom' },
      ],
      colStrategies: [
        { id: 'c0', label: 'Left' },
        { id: 'c1', label: 'Center' },
        { id: 'c2', label: 'Right' },
      ],
      payoffs: [
        [
          { rowPayoff: 2, colPayoff: 2 },
          { rowPayoff: 1, colPayoff: 1 },
          { rowPayoff: 0, colPayoff: 0 },
        ],
        [
          { rowPayoff: 2, colPayoff: 2 },
          { rowPayoff: 0, colPayoff: 3 },
          { rowPayoff: 0, colPayoff: 1 },
        ],
        [
          { rowPayoff: 1, colPayoff: 0 },
          { rowPayoff: 1, colPayoff: 2 },
          { rowPayoff: 3, colPayoff: 1 },
        ],
      ],
    }

    const steps = findDominanceSteps(mixedWeakStrict3x3)

    // Round 1: Col Right (2) is strictly dominated by Center (1) -> must happen before Row weak dominance
    // Round 2: Row Middle (1) is weakly dominated by Top (0)
    // Round 3: Row Bottom (2) is weakly dominated by Top (0)
    // Round 4: Col Center (1) is strictly dominated by Left (0) against remaining Row Top (0)
    expect(
      steps.map(({ player, eliminatedIndex, dominatedByIndex, kind }) => ({
        player,
        eliminatedIndex,
        dominatedByIndex,
        kind,
      })),
    ).toEqual([
      { player: 'col', eliminatedIndex: 2, dominatedByIndex: 1, kind: 'strict' },
      { player: 'row', eliminatedIndex: 1, dominatedByIndex: 0, kind: 'weak' },
      { player: 'row', eliminatedIndex: 2, dominatedByIndex: 0, kind: 'weak' },
      { player: 'col', eliminatedIndex: 1, dominatedByIndex: 0, kind: 'strict' },
    ])

    // Verify human-readable rationales include player names and strategy labels
    expect(steps[0].rationale).toContain('Beta')
    expect(steps[0].rationale).toContain('Center')
    expect(steps[0].rationale).toContain('Right')
    expect(steps[0].rationale).toContain('strictly')

    expect(steps[1].rationale).toContain('Alpha')
    expect(steps[1].rationale).toContain('Top')
    expect(steps[1].rationale).toContain('Middle')
    expect(steps[1].rationale).toContain('weakly')

    // Never eliminates last remaining strategy (3 rows -> max 2 eliminated; 3 cols -> max 2 eliminated)
    const rowElims = steps.filter((s) => s.player === 'row')
    const colElims = steps.filter((s) => s.player === 'col')
    expect(rowElims.length).toBeLessThan(mixedWeakStrict3x3.rowStrategies.length)
    expect(colElims.length).toBeLessThan(mixedWeakStrict3x3.colStrategies.length)

    // Strict-only option stops after round 1
    const strictOnlySteps = findDominanceSteps(mixedWeakStrict3x3, { includeWeak: false })
    expect(strictOnlySteps).toHaveLength(1)
    expect(strictOnlySteps[0].kind).toBe('strict')
  })

  it('does not treat identical payoff vectors as dominant', () => {
    expect(getDominanceRelation([2, 2], [2, 2])).toBeNull()
    expect(getDominanceRelation([2, 3], [2, 2])).toBe('weak')
    expect(getDominanceRelation([3, 3], [2, 2])).toBe('strict')
    expect(getDominanceRelation([3, 1], [2, 2])).toBeNull()
  })
})

describe('Edge cases', () => {
  it('marks all tied best responses as true and finds all resulting PSNEs', () => {
    const tieGame: MatrixGame = {
      title: 'Tied Best Responses',
      rowPlayer: { id: 'row', name: 'P1' },
      colPlayer: { id: 'col', name: 'P2' },
      rowStrategies: [
        { id: 'r0', label: 'A' },
        { id: 'r1', label: 'B' },
      ],
      colStrategies: [
        { id: 'c0', label: 'X' },
        { id: 'c1', label: 'Y' },
      ],
      payoffs: [
        [
          { rowPayoff: 5, colPayoff: 5 },
          { rowPayoff: 5, colPayoff: 5 },
        ],
        [
          { rowPayoff: 5, colPayoff: 5 },
          { rowPayoff: 1, colPayoff: 1 },
        ],
      ],
    }

    const { rowBestResponses, colBestResponses } = computeBestResponses(tieGame)
    expect(rowBestResponses).toEqual([
      [true, true],
      [true, false],
    ])
    expect(colBestResponses).toEqual([
      [true, true],
      [true, false],
    ])

    const { pureEquilibria } = findPureEquilibria(tieGame)
    expect(pureEquilibria).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ])

    // All three tied (5,5) cells are Pareto optimal; (1,1) is dominated
    expect(findParetoOptimal(tieGame)).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ])
  })

  it('returns null MSNE for degenerate 2x2 games with zero denominator or boundary probabilities', () => {
    const zeroDenomGame: MatrixGame = {
      title: 'Constant Payoffs',
      rowPlayer: { id: 'row', name: 'P1' },
      colPlayer: { id: 'col', name: 'P2' },
      rowStrategies: [
        { id: 'r0', label: 'A' },
        { id: 'r1', label: 'B' },
      ],
      colStrategies: [
        { id: 'c0', label: 'X' },
        { id: 'c1', label: 'Y' },
      ],
      payoffs: [
        [
          { rowPayoff: 2, colPayoff: 2 },
          { rowPayoff: 2, colPayoff: 2 },
        ],
        [
          { rowPayoff: 2, colPayoff: 2 },
          { rowPayoff: 2, colPayoff: 2 },
        ],
      ],
    }

    expect(computeMixedEquilibrium(zeroDenomGame)).toBeNull()
    expect(findDominanceSteps(zeroDenomGame)).toEqual([])

    // Non-zero denominator but probability hits boundary (p = 0 or q = 1)
    const boundaryGame: MatrixGame = {
      title: 'Boundary Mixed Prob',
      rowPlayer: { id: 'row', name: 'P1' },
      colPlayer: { id: 'col', name: 'P2' },
      rowStrategies: [
        { id: 'r0', label: 'A' },
        { id: 'r1', label: 'B' },
      ],
      colStrategies: [
        { id: 'c0', label: 'X' },
        { id: 'c1', label: 'Y' },
      ],
      payoffs: [
        [
          { rowPayoff: 2, colPayoff: 2 },
          { rowPayoff: 1, colPayoff: 1 },
        ],
        [
          { rowPayoff: 0, colPayoff: 1 },
          { rowPayoff: 1, colPayoff: 1 },
        ],
      ],
    }
    expect(computeMixedEquilibrium(boundaryGame)).toBeNull()
  })

  it('returns null MSNE for non-2x2 rectangular and 1x1 games', () => {
    const rect2x3: MatrixGame = {
      title: '2x3 Game',
      rowPlayer: { id: 'row', name: 'P1' },
      colPlayer: { id: 'col', name: 'P2' },
      rowStrategies: [
        { id: 'r0', label: 'R1' },
        { id: 'r1', label: 'R2' },
      ],
      colStrategies: [
        { id: 'c0', label: 'C1' },
        { id: 'c1', label: 'C2' },
        { id: 'c2', label: 'C3' },
      ],
      payoffs: [
        [
          { rowPayoff: 1, colPayoff: 2 },
          { rowPayoff: 3, colPayoff: 1 },
          { rowPayoff: 0, colPayoff: 4 },
        ],
        [
          { rowPayoff: 2, colPayoff: 0 },
          { rowPayoff: 1, colPayoff: 3 },
          { rowPayoff: 4, colPayoff: 1 },
        ],
      ],
    }

    const res2x3 = solveGame(rect2x3)
    expect(res2x3.mixedEquilibrium).toBeNull()
    expect(res2x3.rowBestResponses).toHaveLength(2)
    expect(res2x3.rowBestResponses[0]).toHaveLength(3)

    const singleCell: MatrixGame = {
      title: '1x1 Game',
      rowPlayer: { id: 'row', name: 'P1' },
      colPlayer: { id: 'col', name: 'P2' },
      rowStrategies: [{ id: 'r0', label: 'OnlyRow' }],
      colStrategies: [{ id: 'c0', label: 'OnlyCol' }],
      payoffs: [[{ rowPayoff: 7, colPayoff: 9 }]],
    }

    const res1x1 = solveGame(singleCell)
    expect(res1x1.pureEquilibria).toEqual([{ row: 0, col: 0 }])
    expect(res1x1.dominanceSteps).toEqual([])
    expect(res1x1.mixedEquilibrium).toBeNull()
    expect(res1x1.paretoOptimal).toEqual([{ row: 0, col: 0 }])
  })
})

describe('Performance', () => {
  it('solves a 5x5 matrix game with full robustness in under 50ms', () => {
    const size = 5
    const game5x5: GameModel = {
      id: 'bench-5x5',
      title: '5x5 Benchmark',
      subtitle: 'Performance benchmark',
      summary: 'Synthetic 5x5 model with sensitivity sliders',
      archetype: 'custom',
      archetypeLabel: 'Custom',
      timeHorizon: 'repeated',
      vetoPlayers: [],
      incentives: [],
      credibilityNotes: [],
      levers: [],
      rowPlayer: { id: 'row', name: 'Player 1' },
      colPlayer: { id: 'col', name: 'Player 2' },
      rowStrategies: Array.from({ length: size }, (_, i) => ({
        id: `r${i}`,
        label: `R${i + 1}`,
      })),
      colStrategies: Array.from({ length: size }, (_, j) => ({
        id: `c${j}`,
        label: `C${j + 1}`,
      })),
      payoffs: Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => ({
          rowPayoff: ((r * 7 + c * 3) % 11) - 5,
          colPayoff: ((c * 5 + r * 2) % 11) - 5,
        })),
      ),
      sliders: [
        {
          id: 's1',
          label: 'Row Shift',
          description: 'Shifts row 0 payoffs',
          min: 0,
          max: 10,
          step: 1,
          defaultValue: 0,
          impacts: [{ rowIndex: 0, rowDeltaPerUnit: 1 }],
        },
      ],
    }

    const start = performance.now()
    const result = solveGame(game5x5, { s1: 2 })
    const elapsedMs = performance.now() - start

    expect(elapsedMs).toBeLessThan(50)
    expect(result.rowBestResponses).toHaveLength(5)
    expect(result.colBestResponses).toHaveLength(5)
    expect(result.mixedEquilibrium).toBeNull()
    expect(result.paretoOptimal.length).toBeGreaterThan(0)
    expect(result.robustness).toBeDefined()
    expect(result.robustness?.rowMinimax).not.toBeNull()
    expect(result.robustness?.colMinimax).not.toBeNull()
    expect(result.robustness?.recommendedRowIndex).not.toBeNull()
  })
})

describe('Robustness, structural traps & sensitivity sweeps (PRD v2)', () => {
  it('analyzes Chicken / Brinkmanship with 2 asymmetric PSNEs, mixed equilibrium, and multiple-equilibria-brinkmanship flag', () => {
    const chicken: MatrixGame = {
      title: 'Chicken / Brinkmanship',
      rowPlayer: { id: 'row', name: 'Driver A' },
      colPlayer: { id: 'col', name: 'Driver B' },
      rowStrategies: [
        { id: 'r0', label: 'Swerve' },
        { id: 'r1', label: 'Straight' },
      ],
      colStrategies: [
        { id: 'c0', label: 'Swerve' },
        { id: 'c1', label: 'Straight' },
      ],
      payoffs: [
        [
          { rowPayoff: 0, colPayoff: 0 },
          { rowPayoff: -1, colPayoff: 1 },
        ],
        [
          { rowPayoff: 1, colPayoff: -1 },
          { rowPayoff: -10, colPayoff: -10 },
        ],
      ],
    }

    const result = solveGame(chicken)

    // Two asymmetric pure equilibria: (Swerve, Straight) and (Straight, Swerve)
    expect(result.pureEquilibria).toEqual([
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ])

    // Mixed equilibrium: p = q = 0.9 Swerve, expected payoff = -0.1
    expect(result.mixedEquilibrium).not.toBeNull()
    expect(result.mixedEquilibrium?.rowProb).toBeCloseTo(0.9, 10)
    expect(result.mixedEquilibrium?.colProb).toBeCloseTo(0.9, 10)
    expect(result.mixedEquilibrium?.expectedRowPayoff).toBeCloseTo(-0.1, 10)

    // Structural flag: multiple-equilibria-brinkmanship
    const brinkmanshipFlag = result.robustness?.structuralFlags.find(
      (f) => f.kind === 'multiple-equilibria-brinkmanship',
    )
    expect(brinkmanshipFlag).toBeDefined()
    expect(brinkmanshipFlag?.severity).toBe('warning')

    // Minimax downside hedge selects Swerve (guaranteed -1 vs -10)
    expect(result.robustness?.rowMinimax).toEqual({
      strategyIndex: 0,
      strategyLabel: 'Swerve',
      guaranteedPayoff: -1,
      worstCaseCell: { row: 0, col: 1 },
    })
    expect(result.robustness?.recommendedRowIndex).toBe(0)
    expect(result.robustness?.recommendedRowLabel).toBe('Swerve')
    expect(result.robustness?.recommendedRationale).toContain('90%')
    expect(result.robustness?.recommendedRationale).toContain('-0.1')
    expect(result.robustness?.expectedRowValueRange).toEqual({
      min: -1,
      expected: -0.1,
      max: 0,
    })
  })

  it("analyzes Pascal's Wager with weak dominance and minimax downside protection recommending Belief", () => {
    const pascalsWager: MatrixGame = {
      title: "Pascal's Wager",
      rowPlayer: { id: 'row', name: 'Seeker' },
      colPlayer: { id: 'col', name: 'Reality' },
      rowStrategies: [
        { id: 'r0', label: 'Believe' },
        { id: 'r1', label: 'Disbelieve' },
      ],
      colStrategies: [
        { id: 'c0', label: 'God Exists' },
        { id: 'c1', label: 'No God' },
      ],
      payoffs: [
        [
          { rowPayoff: 100, colPayoff: 0 },
          { rowPayoff: 0, colPayoff: 0 },
        ],
        [
          { rowPayoff: -100, colPayoff: 0 },
          { rowPayoff: 0, colPayoff: 0 },
        ],
      ],
    }

    const result = solveGame(pascalsWager)

    // Weak dominance eliminates Disbelieve (1) by Believe (0)
    expect(result.dominanceSteps).toHaveLength(1)
    expect(result.dominanceSteps[0]).toMatchObject({
      player: 'row',
      eliminatedIndex: 1,
      dominatedByIndex: 0,
      kind: 'weak',
    })

    // Minimax downside protection strongly prefers Believe (guaranteed 0 vs -100)
    expect(result.robustness?.rowMinimax).toEqual({
      strategyIndex: 0,
      strategyLabel: 'Believe',
      guaranteedPayoff: 0,
      worstCaseCell: { row: 0, col: 1 },
    })

    // Recommendation picks Believe
    expect(result.robustness?.recommendedRowIndex).toBe(0)
    expect(result.robustness?.recommendedRowLabel).toBe('Believe')
    expect(result.robustness?.recommendedRationale).toContain('Believe')
    expect(result.robustness?.recommendedRationale).toContain('weakly dominant')
  })

  it("flags Prisoner's Dilemma structural traps (prisoners-dilemma-trap, pareto-gap, commitment-problem) and Matching Pennies instability", () => {
    const pdResult = solveGame(prisonersDilemma)
    const pdFlags = pdResult.robustness?.structuralFlags ?? []

    const pdTrap = pdFlags.find((f) => f.kind === 'prisoners-dilemma-trap')
    expect(pdTrap).toBeDefined()
    expect(pdTrap?.severity).toBe('critical')

    const paretoGap = pdFlags.find((f) => f.kind === 'pareto-gap')
    expect(paretoGap).toBeDefined()
    expect(paretoGap?.severity).toBe('info')
    expect(paretoGap?.explanation).toContain('(Cooperate, Cooperate)')

    expect(pdResult.robustness?.recommendedRowIndex).toBe(1)
    expect(pdResult.robustness?.recommendedRowLabel).toBe('Defect')
    expect(pdResult.robustness?.recommendedRationale).toContain('strictly dominant')
    expect(pdResult.robustness?.recommendedRationale).toContain('Pareto-inferior')

    // One-shot Prisoner's Dilemma GameModel should also flag commitment-problem
    const oneShotPd: GameModel = {
      ...prisonersDilemma,
      id: 'pd-one-shot',
      title: "One-Shot Prisoner's Dilemma",
      subtitle: 'Single interaction',
      summary: 'No repeated play',
      archetype: 'prisoners-dilemma',
      archetypeLabel: "Prisoner's Dilemma",
      timeHorizon: 'one-shot',
      vetoPlayers: [],
      incentives: [],
      credibilityNotes: [],
      sliders: [],
      levers: [],
    }
    const oneShotResult = solveGame(oneShotPd)
    expect(
      oneShotResult.robustness?.structuralFlags.some(
        (f) => f.kind === 'commitment-problem' && f.severity === 'critical',
      ),
    ).toBe(true)

    // Matching Pennies should flag no-pure-equilibrium
    const mpResult = solveGame(matchingPennies)
    expect(
      mpResult.robustness?.structuralFlags.some(
        (f) => f.kind === 'no-pure-equilibrium' && f.severity === 'warning',
      ),
    ).toBe(true)
  })

  it('applies slider overrides (including ranges & rounding) and detects equilibrium tipping points in sensitivity sweep', () => {
    const modelWithSliders: GameModel = {
      id: 'pd-enforceable',
      title: 'Enforceable Cooperation',
      subtitle: 'Defection penalty shifts equilibrium',
      summary: 'Adding a verifiable penalty for defection turns Prisoner’s Dilemma into cooperation.',
      archetype: 'prisoners-dilemma',
      archetypeLabel: "Prisoner's Dilemma",
      timeHorizon: 'one-shot',
      vetoPlayers: [],
      incentives: [],
      credibilityNotes: [],
      levers: [],
      rowPlayer: { id: 'row', name: 'Firm A' },
      colPlayer: { id: 'col', name: 'Firm B' },
      rowStrategies: [
        { id: 'r0', label: 'Cooperate' },
        { id: 'r1', label: 'Defect' },
      ],
      colStrategies: [
        { id: 'c0', label: 'Cooperate' },
        { id: 'c1', label: 'Defect' },
      ],
      payoffs: [
        [
          {
            rowPayoff: 3,
            colPayoff: 3,
            rowRange: { min: 2, expected: 3, max: 4, confidence: 'high' },
            colRange: { min: 2, expected: 3, max: 4, confidence: 'high' },
          },
          { rowPayoff: 0, colPayoff: 5 },
        ],
        [
          { rowPayoff: 5, colPayoff: 0 },
          { rowPayoff: 1, colPayoff: 1 },
        ],
      ],
      sliders: [
        {
          id: 'defection-penalty',
          label: 'Defection Penalty',
          description: 'Contractual penalty applied whenever a firm defects',
          min: 0,
          max: 4,
          step: 0.5,
          defaultValue: 0,
          unit: 'pts',
          impacts: [
            // Penalize Firm A whenever Firm A plays Defect (row 1, any col)
            { rowIndex: 1, rowDeltaPerUnit: -1 },
            // Penalize Firm B whenever Firm B plays Defect (any row, col 1)
            { colIndex: 1, colDeltaPerUnit: -1 },
          ],
        },
        {
          id: 'coop-bonus',
          label: 'Cooperation Synergy',
          description: 'Extra joint upside when both cooperate',
          min: 0,
          max: 2,
          step: 0.1,
          defaultValue: 0,
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 0.3, colDeltaPerUnit: 0.3 }],
        },
      ],
    }

    // Without overrides, returns original object unchanged
    expect(applySliderOverrides(modelWithSliders)).toBe(modelWithSliders)

    // With overrides, shifts payoffs & ranges cleanly without mutating original model
    const shifted = applySliderOverrides(modelWithSliders, {
      'defection-penalty': 3,
      'coop-bonus': 0.3,
    })
    expect(shifted).not.toBe(modelWithSliders)
    expect(modelWithSliders.payoffs[1][0].rowPayoff).toBe(5)
    expect(shifted.payoffs[1][0].rowPayoff).toBe(2)
    expect(shifted.payoffs[1][1].rowPayoff).toBe(-2)
    expect(shifted.payoffs[0][1].colPayoff).toBe(2)
    expect(shifted.payoffs[1][1].colPayoff).toBe(-2)
    // 3 + 0.3 * 0.3 = 3.09 (rounded cleanly to 2 decimals, no float noise)
    expect(shifted.payoffs[0][0].rowPayoff).toBe(3.09)
    expect(shifted.payoffs[0][0].rowRange).toEqual({
      min: 2.09,
      expected: 3.09,
      max: 4.09,
      confidence: 'high',
    })

    // Base game (penalty = 0) has unique PSNE at (Defect, Defect)
    const baseSolved = solveGame(modelWithSliders)
    expect(baseSolved.pureEquilibria).toEqual([{ row: 1, col: 1 }])

    // Penalty = 3 flips unique PSNE to (Cooperate, Cooperate)
    const highPenaltySolved = solveGame(modelWithSliders, { 'defection-penalty': 3 })
    expect(highPenaltySolved.pureEquilibria).toEqual([{ row: 0, col: 0 }])
    expect(highPenaltySolved.robustness?.recommendedRowLabel).toBe('Cooperate')

    // Sensitivity sweep detects the equilibrium flip tipping point on defection-penalty
    const sweepPoints = runSensitivitySweep(modelWithSliders)
    const penaltyTips = sweepPoints.filter((tp) => tp.sliderId === 'defection-penalty')
    expect(penaltyTips.length).toBeGreaterThanOrEqual(1)
    expect(penaltyTips[0].fromEquilibrium).toContain('(Defect, Defect)')
    expect(penaltyTips[penaltyTips.length - 1].toEquilibrium).toContain('(Cooperate, Cooperate)')
    expect(penaltyTips[0].thresholdValue).toBeGreaterThan(0)
    expect(penaltyTips[0].thresholdValue).toBeLessThanOrEqual(4)

    // Passing sliderOverrides into solveGame should NOT double-apply overrides during sweep
    const tipsFromOverriddenSolve =
      highPenaltySolved.robustness?.tippingPoints.filter(
        (tp) => tp.sliderId === 'defection-penalty',
      ) ?? []
    expect(tipsFromOverriddenSolve).toEqual(penaltyTips)
  })

  it('computes minimax choices accurately for asymmetric rectangular matrices', () => {
    const rect: MatrixGame = {
      title: '2x3 Minimax Check',
      rowPlayer: { id: 'row', name: 'R' },
      colPlayer: { id: 'col', name: 'C' },
      rowStrategies: [
        { id: 'r0', label: 'Safe' },
        { id: 'r1', label: 'Risky' },
      ],
      colStrategies: [
        { id: 'c0', label: 'Left' },
        { id: 'c1', label: 'Mid' },
        { id: 'c2', label: 'Right' },
      ],
      payoffs: [
        [
          { rowPayoff: 2, colPayoff: 1 },
          { rowPayoff: 3, colPayoff: 4 },
          { rowPayoff: 2, colPayoff: -2 },
        ],
        [
          { rowPayoff: 10, colPayoff: 2 },
          { rowPayoff: -5, colPayoff: 3 },
          { rowPayoff: 4, colPayoff: 5 },
        ],
      ],
    }

    const { rowMinimax, colMinimax } = computeMinimax(rect)
    expect(rowMinimax).toEqual({
      strategyIndex: 0,
      strategyLabel: 'Safe',
      guaranteedPayoff: 2,
      worstCaseCell: { row: 0, col: 0 },
    })
    expect(colMinimax).toEqual({
      strategyIndex: 1,
      strategyLabel: 'Mid',
      guaranteedPayoff: 3,
      worstCaseCell: { row: 1, col: 1 },
    })
  })

  it("ranks Pascal's Wager and Stag Hunt best-payoff PSNE above Pareto-inferior PSNE and detects Game vs. Nature", () => {
    const pascalWithCost: MatrixGame = {
      title: "Pascal's Wager (Finite Cost)",
      rowPlayer: { id: 'row', name: 'Decision Maker' },
      colPlayer: { id: 'col', name: 'State of Nature' },
      rowStrategies: [
        { id: 'r0', label: 'Believe' },
        { id: 'r1', label: 'Disbelieve' },
      ],
      colStrategies: [
        { id: 'c0', label: 'God Exists' },
        { id: 'c1', label: 'God Does Not Exist' },
      ],
      payoffs: [
        [
          { rowPayoff: 1000, colPayoff: 0 },
          { rowPayoff: -1, colPayoff: 0 },
        ],
        [
          { rowPayoff: -1000, colPayoff: 0 },
          { rowPayoff: 0, colPayoff: 0 },
        ],
      ],
    }

    expect(isConstantColPayoffGame(pascalWithCost)).toBe(true)
    expect(isConstantColPayoffGame(battleOfTheSexes)).toBe(false)

    const pascalSolved = solveGame(pascalWithCost)
    const pascalRanked = classifyPureEquilibria(pascalWithCost, pascalSolved.pureEquilibria)
    expect(pascalRanked).toHaveLength(2)
    expect(pascalRanked[0]).toMatchObject({
      coord: { row: 0, col: 0 },
      tier: 'best',
      isBestForRow: true,
    })
    expect(pascalRanked[1]).toMatchObject({
      coord: { row: 1, col: 1 },
      tier: 'inferior',
      dominatedByPsne: { row: 0, col: 0 },
    })
    expect(pascalSolved.robustness?.recommendedRationale).toContain('non-strategic')
    expect(pascalSolved.robustness?.recommendedRationale).not.toContain('Coordinate expectations')

    // Battle of the Sexes: neither PSNE Pareto-dominates the other -> both stay primary, Opera marked best for Row
    const bosSolved = solveGame(battleOfTheSexes)
    const bosRanked = classifyPureEquilibria(battleOfTheSexes, bosSolved.pureEquilibria)
    expect(bosRanked.map((c) => c.tier)).toEqual(['primary', 'primary'])
    expect(bosRanked[0]).toMatchObject({ coord: { row: 0, col: 0 }, isBestForRow: true })
    expect(bosRanked[1]).toMatchObject({ coord: { row: 1, col: 1 }, isBestForRow: false })
  })
})
