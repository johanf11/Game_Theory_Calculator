import type { CellCoordinate, MatrixGame, PayoffCell } from '../types/game'

/**
 * Returns true if `candidate` is strictly Pareto dominated by `other`:
 * `other` gives at least as much payoff to both players and strictly more to at least one.
 */
export function isParetoDominatedBy(candidate: PayoffCell, other: PayoffCell): boolean {
  if (
    !Number.isFinite(candidate.rowPayoff) ||
    !Number.isFinite(candidate.colPayoff) ||
    !Number.isFinite(other.rowPayoff) ||
    !Number.isFinite(other.colPayoff)
  ) {
    return false
  }

  return (
    other.rowPayoff >= candidate.rowPayoff &&
    other.colPayoff >= candidate.colPayoff &&
    (other.rowPayoff > candidate.rowPayoff || other.colPayoff > candidate.colPayoff)
  )
}

/**
 * Finds all Pareto-optimal (Pareto-efficient) outcome coordinates in the matrix game.
 * A cell (r, c) is Pareto optimal iff no other cell (r2, c2) Pareto-dominates it.
 */
export function findParetoOptimal(game: MatrixGame): CellCoordinate[] {
  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  if (numRows === 0 || numCols === 0) {
    return []
  }

  const paretoOptimal: CellCoordinate[] = []

  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      const cell = game.payoffs[row]?.[col]
      if (!cell || !Number.isFinite(cell.rowPayoff) || !Number.isFinite(cell.colPayoff)) {
        continue
      }

      let dominated = false
      for (let r2 = 0; r2 < numRows && !dominated; r2++) {
        for (let c2 = 0; c2 < numCols; c2++) {
          if (r2 === row && c2 === col) continue
          const other = game.payoffs[r2]?.[c2]
          if (other && isParetoDominatedBy(cell, other)) {
            dominated = true
            break
          }
        }
      }

      if (!dominated) {
        paretoOptimal.push({ row, col })
      }
    }
  }

  return paretoOptimal
}
