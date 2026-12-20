import type { CellCoordinate, MatrixGame } from '../types/game'

export interface PsneResult {
  pureEquilibria: CellCoordinate[]
  rowBestResponses: boolean[][]
  colBestResponses: boolean[][]
}

/**
 * Computes best-response boolean matrices for both players.
 * Tied maximum payoffs in a column (for the row player) or in a row (for the column player)
 * are all marked as `true`.
 */
export function computeBestResponses(game: MatrixGame): {
  rowBestResponses: boolean[][]
  colBestResponses: boolean[][]
} {
  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  const rowBestResponses: boolean[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => false),
  )
  const colBestResponses: boolean[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => false),
  )

  if (numRows === 0 || numCols === 0) {
    return { rowBestResponses, colBestResponses }
  }

  // Row player best responses: maximize rowPayoff within each column
  for (let col = 0; col < numCols; col++) {
    let maxRowPayoff = -Infinity
    for (let row = 0; row < numRows; row++) {
      const payoff = game.payoffs[row]?.[col]?.rowPayoff
      if (typeof payoff === 'number' && Number.isFinite(payoff) && payoff > maxRowPayoff) {
        maxRowPayoff = payoff
      }
    }

    if (maxRowPayoff !== -Infinity) {
      for (let row = 0; row < numRows; row++) {
        const payoff = game.payoffs[row]?.[col]?.rowPayoff
        if (payoff === maxRowPayoff) {
          rowBestResponses[row][col] = true
        }
      }
    }
  }

  // Column player best responses: maximize colPayoff within each row
  for (let row = 0; row < numRows; row++) {
    let maxColPayoff = -Infinity
    for (let col = 0; col < numCols; col++) {
      const payoff = game.payoffs[row]?.[col]?.colPayoff
      if (typeof payoff === 'number' && Number.isFinite(payoff) && payoff > maxColPayoff) {
        maxColPayoff = payoff
      }
    }

    if (maxColPayoff !== -Infinity) {
      for (let col = 0; col < numCols; col++) {
        const payoff = game.payoffs[row]?.[col]?.colPayoff
        if (payoff === maxColPayoff) {
          colBestResponses[row][col] = true
        }
      }
    }
  }

  return { rowBestResponses, colBestResponses }
}

/**
 * Finds all Pure Strategy Nash Equilibria (PSNE) along with both players' best-response matrices.
 * A cell (r, c) is a PSNE iff both rowBestResponses[r][c] and colBestResponses[r][c] are true.
 */
export function findPureEquilibria(game: MatrixGame): PsneResult {
  const { rowBestResponses, colBestResponses } = computeBestResponses(game)
  const pureEquilibria: CellCoordinate[] = []

  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      if (rowBestResponses[row][col] && colBestResponses[row][col]) {
        pureEquilibria.push({ row, col })
      }
    }
  }

  return {
    pureEquilibria,
    rowBestResponses,
    colBestResponses,
  }
}
