import type { MatrixGame, PayoffCell, Strategy } from '../types/game.ts'

export interface GamePreset {
  id: string
  name: string
  description: string
  game: MatrixGame
}

/**
 * Returns a deep clone of a MatrixGame so state edits never mutate
 * preset definitions or shared references.
 */
export function cloneMatrixGame(game: MatrixGame): MatrixGame {
  return {
    ...(game.title !== undefined ? { title: game.title } : {}),
    rowPlayer: { ...game.rowPlayer },
    colPlayer: { ...game.colPlayer },
    rowStrategies: game.rowStrategies.map((strategy): Strategy => ({ ...strategy })),
    colStrategies: game.colStrategies.map((strategy): Strategy => ({ ...strategy })),
    payoffs: game.payoffs.map((row) =>
      row.map((cell): PayoffCell => ({
        rowPayoff: cell.rowPayoff,
        colPayoff: cell.colPayoff,
      })),
    ),
  }
}

export const GAME_PRESETS: readonly GamePreset[] = [
  {
    id: 'prisoners-dilemma',
    name: "Prisoner's Dilemma",
    description:
      'Defect strictly dominates Cooperate, yielding a unique Pareto-inferior Nash equilibrium.',
    game: {
      title: "Prisoner's Dilemma",
      rowPlayer: { id: 'row', name: 'Player 1' },
      colPlayer: { id: 'col', name: 'Player 2' },
      rowStrategies: [
        { id: 'r1', label: 'Cooperate' },
        { id: 'r2', label: 'Defect' },
      ],
      colStrategies: [
        { id: 'c1', label: 'Cooperate' },
        { id: 'c2', label: 'Defect' },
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
    },
  },
  {
    id: 'matching-pennies',
    name: 'Matching Pennies',
    description:
      'Zero-sum game with no pure strategy equilibrium and a 50/50 mixed strategy equilibrium.',
    game: {
      title: 'Matching Pennies',
      rowPlayer: { id: 'row', name: 'Matcher' },
      colPlayer: { id: 'col', name: 'Mismatcher' },
      rowStrategies: [
        { id: 'r1', label: 'Heads' },
        { id: 'r2', label: 'Tails' },
      ],
      colStrategies: [
        { id: 'c1', label: 'Heads' },
        { id: 'c2', label: 'Tails' },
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
    },
  },
  {
    id: 'battle-of-the-sexes',
    name: 'Battle of the Sexes',
    description:
      'Coordination game with two asymmetric pure equilibria and one mixed strategy equilibrium.',
    game: {
      title: 'Battle of the Sexes',
      rowPlayer: { id: 'row', name: 'Player 1' },
      colPlayer: { id: 'col', name: 'Player 2' },
      rowStrategies: [
        { id: 'r1', label: 'Opera' },
        { id: 'r2', label: 'Football' },
      ],
      colStrategies: [
        { id: 'c1', label: 'Opera' },
        { id: 'c2', label: 'Football' },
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
    },
  },
  {
    id: 'stag-hunt',
    name: 'Stag Hunt',
    description:
      'Trust coordination game contrasting a payoff-dominant equilibrium with a risk-dominant one.',
    game: {
      title: 'Stag Hunt',
      rowPlayer: { id: 'row', name: 'Hunter 1' },
      colPlayer: { id: 'col', name: 'Hunter 2' },
      rowStrategies: [
        { id: 'r1', label: 'Stag' },
        { id: 'r2', label: 'Hare' },
      ],
      colStrategies: [
        { id: 'c1', label: 'Stag' },
        { id: 'c2', label: 'Hare' },
      ],
      payoffs: [
        [
          { rowPayoff: 4, colPayoff: 4 },
          { rowPayoff: 0, colPayoff: 3 },
        ],
        [
          { rowPayoff: 3, colPayoff: 0 },
          { rowPayoff: 2, colPayoff: 2 },
        ],
      ],
    },
  },
  {
    id: 'rock-paper-scissors',
    name: 'Rock-Paper-Scissors',
    description:
      'Classic 3×3 symmetric zero-sum game with cyclic best responses and no pure equilibrium.',
    game: {
      title: 'Rock-Paper-Scissors',
      rowPlayer: { id: 'row', name: 'Player 1' },
      colPlayer: { id: 'col', name: 'Player 2' },
      rowStrategies: [
        { id: 'r1', label: 'Rock' },
        { id: 'r2', label: 'Paper' },
        { id: 'r3', label: 'Scissors' },
      ],
      colStrategies: [
        { id: 'c1', label: 'Rock' },
        { id: 'c2', label: 'Paper' },
        { id: 'c3', label: 'Scissors' },
      ],
      payoffs: [
        [
          { rowPayoff: 0, colPayoff: 0 },
          { rowPayoff: -1, colPayoff: 1 },
          { rowPayoff: 1, colPayoff: -1 },
        ],
        [
          { rowPayoff: 1, colPayoff: -1 },
          { rowPayoff: 0, colPayoff: 0 },
          { rowPayoff: -1, colPayoff: 1 },
        ],
        [
          { rowPayoff: -1, colPayoff: 1 },
          { rowPayoff: 1, colPayoff: -1 },
          { rowPayoff: 0, colPayoff: 0 },
        ],
      ],
    },
  },
]

export const DEFAULT_PRESET_ID = GAME_PRESETS[0].id

export function createDefaultGame(): MatrixGame {
  return cloneMatrixGame(GAME_PRESETS[0].game)
}

export function getPresetById(id: string): GamePreset | undefined {
  return GAME_PRESETS.find((preset) => preset.id === id)
}

export function createPresetGame(id: string): MatrixGame | undefined {
  const preset = getPresetById(id)
  return preset ? cloneMatrixGame(preset.game) : undefined
}
