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

export type PsneTier = 'best' | 'primary' | 'inferior'

export interface ClassifiedPsne {
  coord: CellCoordinate
  rowPayoff: number
  colPayoff: number
  /**
   * - `best`: Payoff-dominant / highest-payoff PSNE when another PSNE is strictly Pareto-inferior
   * - `primary`: Standard PSNE (unique PSNE, or tied/non-dominated trade-off like Battle of the Sexes)
   * - `inferior`: Pareto-dominated by another PSNE (e.g., (Disbelieve, God Does Not Exist) vs (Believe, God Exists), or (Hare, Hare) vs (Stag, Stag))
   */
  tier: PsneTier
  /** True when multiple PSNEs exist and this cell gives the Row player the highest equilibrium payoff */
  isBestForRow: boolean
  /** The dominating equilibrium cell when tier === 'inferior' */
  dominatedByPsne?: CellCoordinate
}

/**
 * Returns true when the Column player receives the exact same payoff in every cell
 * (a "Game vs. Nature" such as Pascal's Wager where Column is non-strategic).
 */
export function isConstantColPayoffGame(game: MatrixGame): boolean {
  let firstVal: number | null = null
  for (let r = 0; r < game.rowStrategies.length; r++) {
    for (let c = 0; c < game.colStrategies.length; c++) {
      const val = game.payoffs[r]?.[c]?.colPayoff
      if (typeof val !== 'number' || !Number.isFinite(val)) return false
      if (firstVal === null) {
        firstVal = val
      } else if (Math.abs(val - firstVal) > 1e-9) {
        return false
      }
    }
  }
  return firstVal !== null
}

/**
 * Classifies and ranks Pure Strategy Nash Equilibria so the UI can clearly highlight
 * the highest-payoff / payoff-dominant PSNE while visually demoting Pareto-inferior
 * secondary equilibria (such as (0, 0) vs (1000, 0) in Pascal's Wager or (2, 2) vs (4, 4) in Stag Hunt).
 */
export function classifyPureEquilibria(
  game: MatrixGame,
  pureEquilibria: readonly CellCoordinate[],
): ClassifiedPsne[] {
  if (pureEquilibria.length === 0) return []

  const entries = pureEquilibria.map((coord) => {
    const cell = game.payoffs[coord.row]?.[coord.col]
    return {
      coord,
      rowPayoff: cell?.rowPayoff ?? -Infinity,
      colPayoff: cell?.colPayoff ?? -Infinity,
    }
  })

  if (entries.length === 1) {
    return [
      {
        ...entries[0],
        tier: 'primary',
        isBestForRow: true,
      },
    ]
  }

  let maxRowPayoff = -Infinity
  for (const e of entries) {
    if (e.rowPayoff > maxRowPayoff) maxRowPayoff = e.rowPayoff
  }

  // Check if any PSNE Pareto-dominates another PSNE
  const dominatedByMap = new Map<number, CellCoordinate>()
  for (let i = 0; i < entries.length; i++) {
    const candidate = entries[i]
    for (let j = 0; j < entries.length; j++) {
      if (i === j) continue
      const other = entries[j]
      const dominates =
        other.rowPayoff >= candidate.rowPayoff - 1e-9 &&
        other.colPayoff >= candidate.colPayoff - 1e-9 &&
        (other.rowPayoff > candidate.rowPayoff + 1e-9 ||
          other.colPayoff > candidate.colPayoff + 1e-9)
      if (dominates) {
        dominatedByMap.set(i, other.coord)
        break
      }
    }
  }

  const hasInferior = dominatedByMap.size > 0
  const maxRowCount = entries.filter((e) => Math.abs(e.rowPayoff - maxRowPayoff) <= 1e-9).length

  const classified: ClassifiedPsne[] = entries.map((entry, idx) => {
    const dominatedByPsne = dominatedByMap.get(idx)
    const isBestForRow = Math.abs(entry.rowPayoff - maxRowPayoff) <= 1e-9 && maxRowCount < entries.length
    let tier: PsneTier
    if (dominatedByPsne) {
      tier = 'inferior'
    } else if (hasInferior) {
      tier = 'best'
    } else {
      tier = 'primary'
    }
    return {
      ...entry,
      tier,
      isBestForRow,
      dominatedByPsne,
    }
  })

  // Sort: best -> primary -> inferior, then highest row payoff, then combined payoff
  const tierOrder: Record<PsneTier, number> = { best: 0, primary: 1, inferior: 2 }
  classified.sort((a, b) => {
    if (tierOrder[a.tier] !== tierOrder[b.tier]) {
      return tierOrder[a.tier] - tierOrder[b.tier]
    }
    if (b.rowPayoff !== a.rowPayoff) {
      return b.rowPayoff - a.rowPayoff
    }
    return b.rowPayoff + b.colPayoff - (a.rowPayoff + a.colPayoff)
  })

  return classified
}
