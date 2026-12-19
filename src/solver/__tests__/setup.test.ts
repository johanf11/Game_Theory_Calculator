import { describe, expect, it } from 'vitest'
import type { MatrixGame } from '../../types/game'

describe('environment setup', () => {
  it('models a valid 2x2 normal-form payoff matrix', () => {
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

    expect(prisonersDilemma.rowStrategies).toHaveLength(2)
    expect(prisonersDilemma.colStrategies).toHaveLength(2)
    expect(prisonersDilemma.payoffs[1][1]).toEqual({ rowPayoff: -2, colPayoff: -2 })
  })
})
