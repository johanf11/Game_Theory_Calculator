import { describe, expect, it } from 'vitest'
import type { MatrixGame } from '../../types/strategy.ts'
import { solveExtensiveForm } from '../extensiveForm.ts'

const ENTRY_DETERRENCE: MatrixGame = {
  title: 'Entry Deterrence',
  rowPlayer: { id: 'row', name: 'Entrant' },
  colPlayer: { id: 'col', name: 'Incumbent' },
  rowStrategies: [
    { id: 'r0', label: 'Enter' },
    { id: 'r1', label: 'Stay Out' },
  ],
  colStrategies: [
    { id: 'c0', label: 'Accommodate' },
    { id: 'c1', label: 'Fight' },
  ],
  payoffs: [
    [
      { rowPayoff: 2, colPayoff: 2 },
      { rowPayoff: -1, colPayoff: -1 },
    ],
    [
      { rowPayoff: 0, colPayoff: 5 },
      { rowPayoff: 0, colPayoff: 5 },
    ],
  ],
}

const CHICKEN: MatrixGame = {
  title: 'Chicken',
  rowPlayer: { id: 'row', name: 'Driver 1' },
  colPlayer: { id: 'col', name: 'Driver 2' },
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
      { rowPayoff: -1, colPayoff: 2 },
    ],
    [
      { rowPayoff: 2, colPayoff: -1 },
      { rowPayoff: -10, colPayoff: -10 },
    ],
  ],
}

const MATCHING_PENNIES: MatrixGame = {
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

const PRISONERS_DILEMMA: MatrixGame = {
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

describe('solveExtensiveForm (backward induction)', () => {
  it('computes unique SPE and flags non-credible threat in Entry Deterrence', () => {
    const result = solveExtensiveForm(ENTRY_DETERRENCE, { firstMover: 'row' })

    expect(result.speOutcomes).toHaveLength(1)
    expect(result.speOutcomes[0].cell).toEqual({ row: 0, col: 0 })
    expect(result.speOutcomes[0].pathLabel).toBe('Enter → Accommodate')

    // Incumbent's threat to Fight after Enter is flagged as non-credible
    expect(result.nonCredibleThreats).toHaveLength(1)
    expect(result.nonCredibleThreats[0].threatenedSecondLabel).toBe('Fight')
    expect(result.nonCredibleThreats[0].rationalSecondLabel).toBe('Accommodate')
    expect(result.nonCredibleThreats[0].burnBoatsBranch).toEqual({
      firstMoveIndex: 0,
      secondMoveIndex: 0,
    })
  })

  it('flips SPE when Incumbent burns the boats (prunes Accommodate after Enter)', () => {
    const result = solveExtensiveForm(ENTRY_DETERRENCE, {
      firstMover: 'row',
      prunedBranches: [{ firstMoveIndex: 0, secondMoveIndex: 0 }],
    })

    // With Accommodate eliminated after Enter, Entrant stays out and Incumbent earns 5 (+3 gain!)
    expect(result.speOutcomes[0].firstMoveLabel).toBe('Stay Out')
    expect(result.speOutcomes[0].rowPayoff).toBe(0)
    expect(result.speOutcomes[0].colPayoff).toBe(5)
    expect(result.subgames[0].hasEffectiveCommitment).toBe(true)
    expect(result.commitmentShift?.flippedEquilibrium).toBe(true)
    expect(result.commitmentShift?.secondPayoffDelta).toBe(3)
  })

  it('detects strong first-mover advantage in Chicken when toggling move order', () => {
    const rowFirst = solveExtensiveForm(CHICKEN, { firstMover: 'row' })
    expect(rowFirst.speOutcomes[0].cell).toEqual({ row: 1, col: 0 })
    expect(rowFirst.speOutcomes[0].pathLabel).toBe('Straight → Swerve')
    expect(rowFirst.moveOrderComparison.verdict).toBe('first-mover-advantage')
    expect(rowFirst.moveOrderComparison.rowDeltaMovingFirst).toBe(3)
    expect(rowFirst.moveOrderComparison.colDeltaMovingFirst).toBe(3)

    const colFirst = solveExtensiveForm(CHICKEN, { firstMover: 'col' })
    expect(colFirst.speOutcomes[0].cell).toEqual({ row: 0, col: 1 })
    expect(colFirst.speOutcomes[0].pathLabel).toBe('Straight → Swerve')
  })

  it('detects second-mover advantage in Matching Pennies', () => {
    const result = solveExtensiveForm(MATCHING_PENNIES, { firstMover: 'row' })
    expect(result.moveOrderComparison.verdict).toBe('second-mover-advantage')
    expect(result.moveOrderComparison.rowDeltaMovingFirst).toBe(-2)
    expect(result.moveOrderComparison.colDeltaMovingFirst).toBe(-2)
  })

  it('detects order-neutrality in Prisoner’s Dilemma', () => {
    const result = solveExtensiveForm(PRISONERS_DILEMMA, { firstMover: 'row' })
    expect(result.speOutcomes).toHaveLength(1)
    expect(result.speOutcomes[0].cell).toEqual({ row: 1, col: 1 })
    expect(result.moveOrderComparison.verdict).toBe('order-neutral')
    expect(result.moveOrderComparison.rowDeltaMovingFirst).toBe(0)
    expect(result.moveOrderComparison.colDeltaMovingFirst).toBe(0)
  })

  it('guards against pruning all branches in a subgame', () => {
    const result = solveExtensiveForm(ENTRY_DETERRENCE, {
      firstMover: 'row',
      prunedBranches: [
        { firstMoveIndex: 0, secondMoveIndex: 0 },
        { firstMoveIndex: 0, secondMoveIndex: 1 },
      ],
    })
    // Safety guard prevents empty subgame
    expect(result.subgames[0].branches.every((b) => !b.isPruned)).toBe(true)
    expect(result.speOutcomes.length).toBeGreaterThan(0)
  })
})
