import type {
  DominanceEliminationStep,
  DominanceKind,
  MatrixGame,
  PlayerId,
} from '../types/game'

export interface DominanceOptions {
  /** Whether to also eliminate weakly dominated strategies after strict dominance is exhausted. Defaults to true. */
  includeWeak?: boolean
}

/**
 * Determines whether payoff vector `dominator` strictly or weakly dominates `candidate`.
 * Returns `'strict'`, `'weak'`, or `null` if no dominance relationship holds.
 */
export function getDominanceRelation(
  dominator: readonly number[],
  candidate: readonly number[],
): DominanceKind | null {
  if (dominator.length === 0 || dominator.length !== candidate.length) {
    return null
  }

  let allStrictlyBetter = true
  let hasStrictlyBetter = false

  for (let i = 0; i < dominator.length; i++) {
    const domVal = dominator[i]
    const candVal = candidate[i]
    if (!Number.isFinite(domVal) || !Number.isFinite(candVal)) {
      return null
    }
    if (domVal < candVal) {
      return null
    }
    if (domVal > candVal) {
      hasStrictlyBetter = true
    } else {
      allStrictlyBetter = false
    }
  }

  if (allStrictlyBetter) {
    return 'strict'
  }
  if (hasStrictlyBetter) {
    return 'weak'
  }
  return null
}

function buildRationale(
  game: MatrixGame,
  player: PlayerId,
  eliminatedIndex: number,
  dominatedByIndex: number,
  kind: DominanceKind,
  activeOpponentIndices: readonly number[],
): string {
  const isRow = player === 'row'
  const playerName = isRow ? game.rowPlayer.name : game.colPlayer.name
  const oppPlayerName = isRow ? game.colPlayer.name : game.rowPlayer.name
  const ownStrategies = isRow ? game.rowStrategies : game.colStrategies
  const oppStrategies = isRow ? game.colStrategies : game.rowStrategies

  const domLabel = ownStrategies[dominatedByIndex]?.label ?? `Strategy ${dominatedByIndex + 1}`
  const elimLabel = ownStrategies[eliminatedIndex]?.label ?? `Strategy ${eliminatedIndex + 1}`
  const adverb = kind === 'strict' ? 'strictly' : 'weakly'

  const scope =
    activeOpponentIndices.length === oppStrategies.length
      ? `all ${oppPlayerName} strategies`
      : `remaining ${oppPlayerName} strategies`

  const comparisons = activeOpponentIndices.map((oppIdx) => {
    const oppLabel = oppStrategies[oppIdx]?.label ?? `Strategy ${oppIdx + 1}`
    const domPayoff = isRow
      ? game.payoffs[dominatedByIndex][oppIdx].rowPayoff
      : game.payoffs[oppIdx][dominatedByIndex].colPayoff
    const elimPayoff = isRow
      ? game.payoffs[eliminatedIndex][oppIdx].rowPayoff
      : game.payoffs[oppIdx][eliminatedIndex].colPayoff
    const op = domPayoff > elimPayoff ? '>' : '='
    return `vs ${oppLabel}: ${domPayoff} ${op} ${elimPayoff}`
  })

  return `${playerName}'s "${domLabel}" ${adverb} dominates "${elimLabel}" against ${scope} (${comparisons.join('; ')}).`
}

interface CandidateElimination {
  player: PlayerId
  eliminatedIndex: number
  dominatedByIndex: number
  kind: DominanceKind
}

function findNextElimination(
  game: MatrixGame,
  activeRows: readonly number[],
  activeCols: readonly number[],
  targetKind: DominanceKind,
): CandidateElimination | null {
  // Check row player strategies (never eliminate the last remaining strategy)
  if (activeRows.length > 1 && activeCols.length > 0) {
    for (const elimRow of activeRows) {
      const candPayoffs = activeCols.map((col) => game.payoffs[elimRow][col].rowPayoff)
      for (const domRow of activeRows) {
        if (domRow === elimRow) continue
        const domPayoffs = activeCols.map((col) => game.payoffs[domRow][col].rowPayoff)
        const relation = getDominanceRelation(domPayoffs, candPayoffs)
        if (relation === targetKind) {
          return {
            player: 'row',
            eliminatedIndex: elimRow,
            dominatedByIndex: domRow,
            kind: targetKind,
          }
        }
      }
    }
  }

  // Check column player strategies (never eliminate the last remaining strategy)
  if (activeCols.length > 1 && activeRows.length > 0) {
    for (const elimCol of activeCols) {
      const candPayoffs = activeRows.map((row) => game.payoffs[row][elimCol].colPayoff)
      for (const domCol of activeCols) {
        if (domCol === elimCol) continue
        const domPayoffs = activeRows.map((row) => game.payoffs[row][domCol].colPayoff)
        const relation = getDominanceRelation(domPayoffs, candPayoffs)
        if (relation === targetKind) {
          return {
            player: 'col',
            eliminatedIndex: elimCol,
            dominatedByIndex: domCol,
            kind: targetKind,
          }
        }
      }
    }
  }

  return null
}

/**
 * Performs iterated elimination of dominated strategies (prioritizing strict dominance
 * in every round before considering weak dominance).
 *
 * Strategy indices in returned steps always refer to original indices in
 * `game.rowStrategies` and `game.colStrategies`. Never eliminates the last remaining
 * strategy of either player.
 */
export function findDominanceSteps(
  game: MatrixGame,
  options: DominanceOptions = {},
): DominanceEliminationStep[] {
  const { includeWeak = true } = options
  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  if (numRows === 0 || numCols === 0) {
    return []
  }

  let activeRows = Array.from({ length: numRows }, (_, i) => i)
  let activeCols = Array.from({ length: numCols }, (_, i) => i)
  const steps: DominanceEliminationStep[] = []

  while (activeRows.length > 1 || activeCols.length > 1) {
    // Always prioritize strict dominance across both players before falling back to weak dominance
    const nextStep =
      findNextElimination(game, activeRows, activeCols, 'strict') ??
      (includeWeak ? findNextElimination(game, activeRows, activeCols, 'weak') : null)

    if (!nextStep) {
      break
    }

    const activeOpponents = nextStep.player === 'row' ? activeCols : activeRows
    const rationale = buildRationale(
      game,
      nextStep.player,
      nextStep.eliminatedIndex,
      nextStep.dominatedByIndex,
      nextStep.kind,
      activeOpponents,
    )

    steps.push({
      player: nextStep.player,
      eliminatedIndex: nextStep.eliminatedIndex,
      dominatedByIndex: nextStep.dominatedByIndex,
      kind: nextStep.kind,
      rationale,
    })

    if (nextStep.player === 'row') {
      activeRows = activeRows.filter((idx) => idx !== nextStep.eliminatedIndex)
    } else {
      activeCols = activeCols.filter((idx) => idx !== nextStep.eliminatedIndex)
    }
  }

  return steps
}
