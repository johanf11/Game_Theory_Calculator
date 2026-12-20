import { cloneMatrixGame, createDefaultGame } from '../data/presets.ts'
import type { MatrixGame, PayoffCell, PlayerId, Strategy } from '../types/game.ts'

export const MIN_STRATEGIES = 2
export const MAX_STRATEGIES = 5

export type GameAction =
  | { type: 'SET_PLAYER_NAME'; player: PlayerId; name: string }
  | { type: 'SET_STRATEGY_LABEL'; player: PlayerId; index: number; label: string }
  | { type: 'SET_PAYOFF'; row: number; col: number; player: PlayerId; value: number }
  | { type: 'ADD_ROW'; label?: string }
  | { type: 'REMOVE_ROW'; index?: number }
  | { type: 'ADD_COL'; label?: string }
  | { type: 'REMOVE_COL'; index?: number }
  | { type: 'SET_DIMENSIONS'; rows: number; cols: number }
  | { type: 'LOAD_GAME'; game: MatrixGame }
  | { type: 'RESET_GAME' }

export function clampDimension(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_STRATEGIES
  }
  return Math.min(MAX_STRATEGIES, Math.max(MIN_STRATEGIES, Math.trunc(value)))
}

function createZeroCell(): PayoffCell {
  return { rowPayoff: 0, colPayoff: 0 }
}

function createNextStrategy(
  existing: readonly Strategy[],
  player: PlayerId,
  customLabel?: string,
): Strategy {
  const idPrefix = player === 'row' ? 'r' : 'c'
  const labelPrefix = player === 'row' ? 'Row' : 'Col'
  const usedIds = new Set(existing.map((strategy) => strategy.id))

  let candidate = existing.length + 1
  while (usedIds.has(`${idPrefix}${candidate}`)) {
    candidate += 1
  }

  return {
    id: `${idPrefix}${candidate}`,
    label: customLabel ?? `${labelPrefix} ${candidate}`,
  }
}

function resizeGame(state: MatrixGame, requestedRows: number, requestedCols: number): MatrixGame {
  const nextRows = clampDimension(requestedRows)
  const nextCols = clampDimension(requestedCols)

  if (nextRows === state.rowStrategies.length && nextCols === state.colStrategies.length) {
    return state
  }

  const rowStrategies: Strategy[] = state.rowStrategies
    .slice(0, nextRows)
    .map((strategy) => ({ ...strategy }))
  while (rowStrategies.length < nextRows) {
    rowStrategies.push(createNextStrategy(rowStrategies, 'row'))
  }

  const colStrategies: Strategy[] = state.colStrategies
    .slice(0, nextCols)
    .map((strategy) => ({ ...strategy }))
  while (colStrategies.length < nextCols) {
    colStrategies.push(createNextStrategy(colStrategies, 'col'))
  }

  const payoffs: PayoffCell[][] = Array.from({ length: nextRows }, (_, rowIndex) =>
    Array.from({ length: nextCols }, (_, colIndex) => {
      const existing = state.payoffs[rowIndex]?.[colIndex]
      return existing
        ? { rowPayoff: existing.rowPayoff, colPayoff: existing.colPayoff }
        : createZeroCell()
    }),
  )

  return {
    ...state,
    rowPlayer: { ...state.rowPlayer },
    colPlayer: { ...state.colPlayer },
    rowStrategies,
    colStrategies,
    payoffs,
  }
}

export function gameReducer(state: MatrixGame, action: GameAction): MatrixGame {
  switch (action.type) {
    case 'SET_PLAYER_NAME': {
      if (action.player === 'row') {
        if (state.rowPlayer.name === action.name) {
          return state
        }
        return {
          ...state,
          rowPlayer: { ...state.rowPlayer, name: action.name },
        }
      }
      if (state.colPlayer.name === action.name) {
        return state
      }
      return {
        ...state,
        colPlayer: { ...state.colPlayer, name: action.name },
      }
    }

    case 'SET_STRATEGY_LABEL': {
      if (action.player === 'row') {
        if (action.index < 0 || action.index >= state.rowStrategies.length) {
          return state
        }
        if (state.rowStrategies[action.index].label === action.label) {
          return state
        }
        return {
          ...state,
          rowStrategies: state.rowStrategies.map((strategy, index) =>
            index === action.index ? { ...strategy, label: action.label } : strategy,
          ),
        }
      }

      if (action.index < 0 || action.index >= state.colStrategies.length) {
        return state
      }
      if (state.colStrategies[action.index].label === action.label) {
        return state
      }
      return {
        ...state,
        colStrategies: state.colStrategies.map((strategy, index) =>
          index === action.index ? { ...strategy, label: action.label } : strategy,
        ),
      }
    }

    case 'SET_PAYOFF': {
      if (!Number.isFinite(action.value)) {
        return state
      }
      if (
        action.row < 0 ||
        action.row >= state.rowStrategies.length ||
        action.col < 0 ||
        action.col >= state.colStrategies.length
      ) {
        return state
      }

      const normalizedValue = Object.is(action.value, -0) ? 0 : action.value
      const currentCell = state.payoffs[action.row]?.[action.col]
      if (!currentCell) {
        return state
      }

      const currentValue =
        action.player === 'row' ? currentCell.rowPayoff : currentCell.colPayoff
      if (currentValue === normalizedValue) {
        return state
      }

      return {
        ...state,
        payoffs: state.payoffs.map((row, rowIndex) =>
          rowIndex !== action.row
            ? row
            : row.map((cell, colIndex) =>
                colIndex !== action.col
                  ? cell
                  : action.player === 'row'
                    ? { ...cell, rowPayoff: normalizedValue }
                    : { ...cell, colPayoff: normalizedValue },
              ),
        ),
      }
    }

    case 'ADD_ROW': {
      if (state.rowStrategies.length >= MAX_STRATEGIES) {
        return state
      }
      const nextStrategy = createNextStrategy(state.rowStrategies, 'row', action.label)
      const newRow = Array.from({ length: state.colStrategies.length }, () => createZeroCell())
      return {
        ...state,
        rowStrategies: [...state.rowStrategies, nextStrategy],
        payoffs: [...state.payoffs, newRow],
      }
    }

    case 'REMOVE_ROW': {
      const rowCount = state.rowStrategies.length
      if (rowCount <= MIN_STRATEGIES) {
        return state
      }
      const targetIndex = action.index ?? rowCount - 1
      if (targetIndex < 0 || targetIndex >= rowCount) {
        return state
      }
      return {
        ...state,
        rowStrategies: state.rowStrategies.filter((_, index) => index !== targetIndex),
        payoffs: state.payoffs.filter((_, index) => index !== targetIndex),
      }
    }

    case 'ADD_COL': {
      if (state.colStrategies.length >= MAX_STRATEGIES) {
        return state
      }
      const nextStrategy = createNextStrategy(state.colStrategies, 'col', action.label)
      return {
        ...state,
        colStrategies: [...state.colStrategies, nextStrategy],
        payoffs: state.payoffs.map((row) => [...row, createZeroCell()]),
      }
    }

    case 'REMOVE_COL': {
      const colCount = state.colStrategies.length
      if (colCount <= MIN_STRATEGIES) {
        return state
      }
      const targetIndex = action.index ?? colCount - 1
      if (targetIndex < 0 || targetIndex >= colCount) {
        return state
      }
      return {
        ...state,
        colStrategies: state.colStrategies.filter((_, index) => index !== targetIndex),
        payoffs: state.payoffs.map((row) => row.filter((_, index) => index !== targetIndex)),
      }
    }

    case 'SET_DIMENSIONS': {
      return resizeGame(state, action.rows, action.cols)
    }

    case 'LOAD_GAME': {
      const cloned = cloneMatrixGame(action.game)
      const clampedRows = clampDimension(cloned.rowStrategies.length)
      const clampedCols = clampDimension(cloned.colStrategies.length)
      return resizeGame(cloned, clampedRows, clampedCols)
    }

    case 'RESET_GAME': {
      return createDefaultGame()
    }
  }
}
