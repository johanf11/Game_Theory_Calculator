import type {
  CellCoordinate,
  DominanceEliminationStep,
  GameArchetype,
  GameModel,
  MatrixGame,
  MinimaxChoice,
  MixedStrategyEquilibrium,
  PayoffCell,
  RobustnessResult,
  SensitivitySlider,
  SensitivityTippingPoint,
  StructuralFlag,
  TimeHorizon,
} from '../types/strategy'
import { isParetoDominatedBy } from './pareto'
import { findPureEquilibria, isConstantColPayoffGame } from './psne'

const SENSITIVITY_SAMPLE_COUNT = 9

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100
  return rounded === 0 ? 0 : rounded
}

function formatNumber(value: number): string {
  return String(round2(value))
}

function formatPercent(prob: number): string {
  const pct = round2(prob * 100)
  return `${pct}%`
}

function hasSliders(game: MatrixGame): game is MatrixGame & { sliders: SensitivitySlider[] } {
  return (
    'sliders' in game &&
    Array.isArray((game as { sliders?: unknown }).sliders) &&
    (game as { sliders: unknown[] }).sliders.length > 0
  )
}

function getArchetype(game: MatrixGame): GameArchetype | undefined {
  if ('archetype' in game && typeof (game as { archetype?: unknown }).archetype === 'string') {
    return (game as { archetype: GameArchetype }).archetype
  }
  return undefined
}

function getTimeHorizon(game: MatrixGame): TimeHorizon | undefined {
  if ('timeHorizon' in game && typeof (game as { timeHorizon?: unknown }).timeHorizon === 'string') {
    return (game as { timeHorizon: TimeHorizon }).timeHorizon
  }
  return undefined
}

function isInCoordinates(coord: CellCoordinate, list: readonly CellCoordinate[]): boolean {
  return list.some((item) => item.row === coord.row && item.col === coord.col)
}

function formatCellPair(game: MatrixGame, coord: CellCoordinate): string {
  const rowLabel = game.rowStrategies[coord.row]?.label ?? `Row ${coord.row + 1}`
  const colLabel = game.colStrategies[coord.col]?.label ?? `Col ${coord.col + 1}`
  return `(${rowLabel}, ${colLabel})`
}

function formatEquilibriumSet(game: MatrixGame, psne: readonly CellCoordinate[]): string {
  if (psne.length === 0) {
    return 'No Pure Equilibrium'
  }
  return psne.map((coord) => formatCellPair(game, coord)).join(' | ')
}

/**
 * Applies slider sensitivity overrides to a game's payoff matrix without mutating the original game.
 * When `game` has no `sliders` array or no overrides produce a change, returns `game` unchanged.
 */
export function applySliderOverrides<T extends MatrixGame>(
  game: T,
  sliderOverrides?: Record<string, number>,
): T {
  if (!sliderOverrides || !hasSliders(game)) {
    return game
  }

  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length
  if (numRows === 0 || numCols === 0) {
    return game
  }

  const activeDeltas: Array<{ slider: SensitivitySlider; delta: number }> = []
  for (const slider of game.sliders) {
    const overrideValue = sliderOverrides[slider.id]
    if (typeof overrideValue !== 'number' || !Number.isFinite(overrideValue)) {
      continue
    }
    const delta = overrideValue - slider.defaultValue
    if (delta !== 0) {
      activeDeltas.push({ slider, delta })
    }
  }

  if (activeDeltas.length === 0) {
    return game
  }

  // Accumulate raw deltas per cell first to avoid intermediate rounding drift across multiple sliders
  const rowDeltas: number[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => 0),
  )
  const colDeltas: number[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => 0),
  )

  for (const { slider, delta } of activeDeltas) {
    for (const impact of slider.impacts) {
      const rowStep = (impact.rowDeltaPerUnit ?? 0) * delta
      const colStep = (impact.colDeltaPerUnit ?? 0) * delta
      if (rowStep === 0 && colStep === 0) {
        continue
      }

      const startRow = impact.rowIndex !== undefined ? impact.rowIndex : 0
      const endRow = impact.rowIndex !== undefined ? impact.rowIndex : numRows - 1
      const startCol = impact.colIndex !== undefined ? impact.colIndex : 0
      const endCol = impact.colIndex !== undefined ? impact.colIndex : numCols - 1

      for (let r = startRow; r <= endRow; r++) {
        if (r < 0 || r >= numRows) continue
        for (let c = startCol; c <= endCol; c++) {
          if (c < 0 || c >= numCols) continue
          rowDeltas[r][c] += rowStep
          colDeltas[r][c] += colStep
        }
      }
    }
  }

  const clonedPayoffs: PayoffCell[][] = game.payoffs.map((rowCells, r) =>
    rowCells.map((cell, c) => {
      const rDelta = rowDeltas[r]?.[c] ?? 0
      const cDelta = colDeltas[r]?.[c] ?? 0

      const nextCell: PayoffCell = {
        ...cell,
        rowPayoff: rDelta !== 0 ? round2(cell.rowPayoff + rDelta) : cell.rowPayoff,
        colPayoff: cDelta !== 0 ? round2(cell.colPayoff + cDelta) : cell.colPayoff,
      }

      if (cell.rowRange) {
        nextCell.rowRange =
          rDelta !== 0
            ? {
                ...cell.rowRange,
                min: round2(cell.rowRange.min + rDelta),
                expected: round2(cell.rowRange.expected + rDelta),
                max: round2(cell.rowRange.max + rDelta),
              }
            : { ...cell.rowRange }
      }

      if (cell.colRange) {
        nextCell.colRange =
          cDelta !== 0
            ? {
                ...cell.colRange,
                min: round2(cell.colRange.min + cDelta),
                expected: round2(cell.colRange.expected + cDelta),
                max: round2(cell.colRange.max + cDelta),
              }
            : { ...cell.colRange }
      }

      return nextCell
    }),
  )

  return {
    ...game,
    payoffs: clonedPayoffs,
  }
}

/**
 * Computes security / maximin (minimax downside-protection) strategies for both players.
 * Each player identifies the strategy whose worst-case payoff across opponent moves is highest.
 */
export function computeMinimax(game: MatrixGame): {
  rowMinimax: MinimaxChoice | null
  colMinimax: MinimaxChoice | null
} {
  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  if (numRows === 0 || numCols === 0) {
    return { rowMinimax: null, colMinimax: null }
  }

  let rowMinimax: MinimaxChoice | null = null
  let bestRowAvg = -Infinity

  for (let r = 0; r < numRows; r++) {
    let minPayoff = Infinity
    let worstCol = -1
    let sum = 0
    let count = 0

    for (let c = 0; c < numCols; c++) {
      const payoff = game.payoffs[r]?.[c]?.rowPayoff
      if (typeof payoff !== 'number' || !Number.isFinite(payoff)) continue
      sum += payoff
      count++
      if (payoff < minPayoff) {
        minPayoff = payoff
        worstCol = c
      }
    }

    if (worstCol === -1 || count === 0) continue
    const avg = sum / count

    if (
      rowMinimax === null ||
      minPayoff > rowMinimax.guaranteedPayoff ||
      (minPayoff === rowMinimax.guaranteedPayoff && avg > bestRowAvg)
    ) {
      rowMinimax = {
        strategyIndex: r,
        strategyLabel: game.rowStrategies[r]?.label ?? `Row ${r + 1}`,
        guaranteedPayoff: minPayoff,
        worstCaseCell: { row: r, col: worstCol },
      }
      bestRowAvg = avg
    }
  }

  let colMinimax: MinimaxChoice | null = null
  let bestColAvg = -Infinity

  for (let c = 0; c < numCols; c++) {
    let minPayoff = Infinity
    let worstRow = -1
    let sum = 0
    let count = 0

    for (let r = 0; r < numRows; r++) {
      const payoff = game.payoffs[r]?.[c]?.colPayoff
      if (typeof payoff !== 'number' || !Number.isFinite(payoff)) continue
      sum += payoff
      count++
      if (payoff < minPayoff) {
        minPayoff = payoff
        worstRow = r
      }
    }

    if (worstRow === -1 || count === 0) continue
    const avg = sum / count

    if (
      colMinimax === null ||
      minPayoff > colMinimax.guaranteedPayoff ||
      (minPayoff === colMinimax.guaranteedPayoff && avg > bestColAvg)
    ) {
      colMinimax = {
        strategyIndex: c,
        strategyLabel: game.colStrategies[c]?.label ?? `Column ${c + 1}`,
        guaranteedPayoff: minPayoff,
        worstCaseCell: { row: worstRow, col: c },
      }
      bestColAvg = avg
    }
  }

  return { rowMinimax, colMinimax }
}

/**
 * Detects structural game-theoretic traps and strategic tensions in the analyzed game.
 */
export function detectStructuralFlags(
  game: MatrixGame,
  psne: CellCoordinate[],
  dominanceSteps: DominanceEliminationStep[],
  paretoOptimal: CellCoordinate[],
): StructuralFlag[] {
  const flags: StructuralFlag[] = []
  const numRows = game.rowStrategies.length
  const numCols = game.colStrategies.length

  const hasParetoInferiorPsne = psne.some((eq) => !isInCoordinates(eq, paretoOptimal))
  const allPsneParetoInferior =
    psne.length > 0 && psne.every((eq) => !isInCoordinates(eq, paretoOptimal))

  // 1. Prisoner's Dilemma Trap
  if (allPsneParetoInferior) {
    const eqSummary = formatEquilibriumSet(game, psne)
    const hasStrictDominance = dominanceSteps.some((step) => step.kind === 'strict')
    const dominanceNote = hasStrictDominance
      ? ' Strictly dominated cooperation leaves both sides unable to trust unilateral restraint.'
      : ' Individual best responses pull both players away from mutually superior outcomes.'

    flags.push({
      kind: 'prisoners-dilemma-trap',
      severity: 'critical',
      title: "Prisoner's Dilemma Trap",
      explanation: `Rational self-interest locks players into the Pareto-inferior equilibrium ${eqSummary}.${dominanceNote}`,
      suggestedMechanism:
        'Convert the one-shot incentive into a self-enforcing agreement using verifiable milestones, reputation/repeated-play linkage, or a binding penalty for defection.',
    })
  }

  // 2. No Pure Equilibrium / Instability
  if (psne.length === 0) {
    flags.push({
      kind: 'no-pure-equilibrium',
      severity: 'warning',
      title: 'No Pure Equilibrium / Strategic Instability',
      explanation:
        'No single deterministic strategy pair is mutually stable: for every cell, at least one player can strictly improve by deviating once the counterpart’s move is anticipated.',
      suggestedMechanism:
        'Avoid predictable pure play—use strategic randomization (mixed equilibrium), information control, or reshape payoffs to anchor a stable commitment.',
    })
  }

  // 3. Multiple Equilibria / Brinkmanship
  if (psne.length > 1) {
    const eqList = psne.map((coord) => formatCellPair(game, coord)).join(', ')
    flags.push({
      kind: 'multiple-equilibria-brinkmanship',
      severity: 'warning',
      title: 'Multiple Equilibria & Brinkmanship Risk',
      explanation: `There are ${psne.length} competing pure equilibria (${eqList}). Outcome selection hinges on credibility, timing, and whether either side blinks first or miscoordinates.`,
      suggestedMechanism:
        'Use credible first-mover commitment, costly signaling, or clear focal-point framing to coordinate expectations onto your preferred equilibrium without triggering mutual collision.',
    })
  }

  // 4. Commitment Problem
  const archetype = getArchetype(game)
  const timeHorizon = getTimeHorizon(game)
  if (archetype === 'commitment-problem' || (timeHorizon === 'one-shot' && hasParetoInferiorPsne)) {
    flags.push({
      kind: 'commitment-problem',
      severity: 'critical',
      title: 'Commitment Problem',
      explanation:
        archetype === 'commitment-problem'
          ? 'This interaction is structured as a commitment problem: promises made before action are not self-enforcing once the counterpart commits.'
          : 'Because the time horizon is one-shot and the pure equilibrium is Pareto-inferior, verbal assurances cannot credibly prevent post-agreement opportunism.',
      suggestedMechanism:
        'Introduce an escrow mechanism, sequenced reversible milestones, performance bonds, or a neutral third-party guarantor to make cooperation verifiable and enforceable.',
    })
  }

  // 5. Pareto Improvement Gap
  if (psne.length > 0 && numRows > 0 && numCols > 0) {
    const superiorCoords: CellCoordinate[] = []
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const candidateCell = game.payoffs[r]?.[c]
        if (!candidateCell) continue
        const dominatesSomePsne = psne.some((eq) => {
          if (eq.row === r && eq.col === c) return false
          const eqCell = game.payoffs[eq.row]?.[eq.col]
          return eqCell ? isParetoDominatedBy(eqCell, candidateCell) : false
        })
        if (dominatesSomePsne) {
          superiorCoords.push({ row: r, col: c })
        }
      }
    }

    if (superiorCoords.length > 0) {
      const betterDescriptions = superiorCoords.map((coord) => {
        const cell = game.payoffs[coord.row][coord.col]
        return `${formatCellPair(game, coord)} (${formatNumber(cell.rowPayoff)}, ${formatNumber(cell.colPayoff)})`
      })
      flags.push({
        kind: 'pareto-gap',
        severity: 'info',
        title: 'Pareto Improvement Gap',
        explanation: `Mutually superior outcome${superiorCoords.length > 1 ? 's' : ''} exist beyond equilibrium: ${betterDescriptions.join(', ')}. Both players could achieve strictly better or equal payoffs with at least one strictly better off.`,
        suggestedMechanism:
          'Bridge the gap via conditional concessions, side-payments, or joint value-sharing terms tied to reaching the Pareto-superior cell.',
      })
    }
  }

  return flags
}

/**
 * Sweeps each sensitivity slider across 9 evenly spaced points from `min` to `max`
 * (holding other sliders at `currentOverrides`) and records tipping points where the PSNE set changes.
 */
export function runSensitivitySweep(
  model: GameModel,
  currentOverrides?: Record<string, number>,
): SensitivityTippingPoint[] {
  if (!model.sliders || model.sliders.length === 0) {
    return []
  }

  const tippingPoints: SensitivityTippingPoint[] = []

  for (const slider of model.sliders) {
    if (
      !Number.isFinite(slider.min) ||
      !Number.isFinite(slider.max) ||
      slider.max <= slider.min
    ) {
      continue
    }

    let previousLabel: string | null = null

    for (let i = 0; i < SENSITIVITY_SAMPLE_COUNT; i++) {
      const sampleValue = round2(
        slider.min + ((slider.max - slider.min) * i) / (SENSITIVITY_SAMPLE_COUNT - 1),
      )
      const overrides: Record<string, number> = {
        ...(currentOverrides ?? {}),
        [slider.id]: sampleValue,
      }

      const shiftedGame = applySliderOverrides(model, overrides)
      const { pureEquilibria } = findPureEquilibria(shiftedGame)
      const currentLabel = formatEquilibriumSet(shiftedGame, pureEquilibria)

      if (previousLabel !== null && currentLabel !== previousLabel) {
        tippingPoints.push({
          sliderId: slider.id,
          sliderLabel: slider.label,
          thresholdValue: sampleValue,
          fromEquilibrium: previousLabel,
          toEquilibrium: currentLabel,
        })
      }

      previousLabel = currentLabel
    }
  }

  return tippingPoints
}

function getRowDominanceSummary(
  rowIndex: number,
  numRows: number,
  dominanceSteps: readonly DominanceEliminationStep[],
): 'strict' | 'weak' | null {
  if (numRows <= 1) return null
  const rowElims = dominanceSteps.filter((step) => step.player === 'row')
  if (rowElims.length === 0) return null

  const eliminatedRows = new Set(rowElims.map((step) => step.eliminatedIndex))
  if (eliminatedRows.has(rowIndex)) return null

  const dominatedByThisRow = rowElims.filter((step) => step.dominatedByIndex === rowIndex)
  if (dominatedByThisRow.length === 0) return null

  // If all other rows were eliminated, report strict if all eliminations were strict, else weak
  if (eliminatedRows.size === numRows - 1) {
    return rowElims.every((step) => step.kind === 'strict') ? 'strict' : 'weak'
  }

  return dominatedByThisRow.some((step) => step.kind === 'strict') ? 'strict' : 'weak'
}

function computeExpectedRowValueRange(
  game: MatrixGame,
  recommendedRowIndex: number | null,
  psne: readonly CellCoordinate[],
  mixedEquilibrium: MixedStrategyEquilibrium | null,
): { min: number; expected: number; max: number } | null {
  if (recommendedRowIndex === null) {
    return null
  }
  const rowCells = game.payoffs[recommendedRowIndex]
  if (!rowCells || rowCells.length === 0) {
    return null
  }

  let minVal = Infinity
  let maxVal = -Infinity
  let expectedSum = 0
  let validCount = 0

  for (const cell of rowCells) {
    if (!cell || !Number.isFinite(cell.rowPayoff)) continue
    const cellMin = cell.rowRange ? cell.rowRange.min : cell.rowPayoff
    const cellMax = cell.rowRange ? cell.rowRange.max : cell.rowPayoff
    const cellExpected = cell.rowRange ? cell.rowRange.expected : cell.rowPayoff

    if (cellMin < minVal) minVal = cellMin
    if (cellMax > maxVal) maxVal = cellMax
    expectedSum += cellExpected
    validCount++
  }

  if (validCount === 0 || !Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    return null
  }

  let expected: number
  if (psne.length === 1 && psne[0].row === recommendedRowIndex) {
    const eqCell = rowCells[psne[0].col]
    expected = eqCell
      ? eqCell.rowRange
        ? eqCell.rowRange.expected
        : eqCell.rowPayoff
      : expectedSum / validCount
  } else if (mixedEquilibrium !== null && psne.length !== 1) {
    expected = mixedEquilibrium.expectedRowPayoff
  } else {
    const matchingPsnes = psne.filter((eq) => eq.row === recommendedRowIndex)
    if (matchingPsnes.length > 0) {
      const psneSum = matchingPsnes.reduce((acc, eq) => {
        const cell = rowCells[eq.col]
        if (!cell) return acc
        return acc + (cell.rowRange ? cell.rowRange.expected : cell.rowPayoff)
      }, 0)
      expected = psneSum / matchingPsnes.length
    } else {
      expected = expectedSum / validCount
    }
  }

  return {
    min: round2(minVal),
    expected: round2(expected),
    max: round2(maxVal),
  }
}

/**
 * Computes full robustness diagnostics: minimax downside protection, structural flags,
 * sensitivity tipping points, recommended strategy & rationale, and expected value range.
 *
 * `baseGame` (optional) supplies the unshifted source game when `game` already has
 * `sliderOverrides` applied, preventing double-application during sensitivity sweeps.
 */
export function computeRobustness(
  game: MatrixGame,
  psne: CellCoordinate[],
  dominanceSteps: DominanceEliminationStep[],
  mixedEquilibrium: MixedStrategyEquilibrium | null,
  paretoOptimal: CellCoordinate[],
  sliderOverrides?: Record<string, number>,
  baseGame?: MatrixGame,
): RobustnessResult {
  const { rowMinimax, colMinimax } = computeMinimax(game)
  const structuralFlags = detectStructuralFlags(game, psne, dominanceSteps, paretoOptimal)

  const sweepSource = baseGame ?? game
  const tippingPoints = hasSliders(sweepSource)
    ? runSensitivitySweep(sweepSource as GameModel, sliderOverrides)
    : []

  const numRows = game.rowStrategies.length
  let recommendedRowIndex: number | null = null
  let recommendedRowLabel: string | null = null
  let recommendedRationale = 'No available row strategies to recommend.'

  if (psne.length === 1) {
    const eq = psne[0]
    recommendedRowIndex = eq.row
    recommendedRowLabel = game.rowStrategies[eq.row]?.label ?? `Row ${eq.row + 1}`
    const eqCell = game.payoffs[eq.row]?.[eq.col]
    const domKind = getRowDominanceSummary(eq.row, numRows, dominanceSteps)
    const isParetoOpt = isInCoordinates(eq, paretoOptimal)

    const notes: string[] = [
      `"${recommendedRowLabel}" is the unique Pure Strategy Nash Equilibrium move at ${formatCellPair(game, eq)} (expected payoff ${eqCell ? formatNumber(eqCell.rowPayoff) : 'N/A'}).`,
    ]
    if (domKind === 'strict') {
      notes.push('It is also a strictly dominant strategy.')
    } else if (domKind === 'weak') {
      notes.push('It is also a weakly dominant strategy.')
    }
    if (!isParetoOpt) {
      notes.push(
        'Warning: this equilibrium is Pareto-inferior—reshape the game via commitment or side-payments if cooperation is achievable.',
      )
    }
    if (rowMinimax && rowMinimax.strategyIndex === eq.row) {
      notes.push(
        `It also provides maximum minimax downside protection (floor: ${formatNumber(rowMinimax.guaranteedPayoff)}).`,
      )
    }
    recommendedRationale = notes.join(' ')
  } else if (mixedEquilibrium !== null && numRows === 2) {
    const r0Prob = mixedEquilibrium.rowProb
    const r1Prob = 1 - r0Prob
    recommendedRowIndex = r0Prob >= 0.5 ? 0 : 1
    recommendedRowLabel =
      game.rowStrategies[recommendedRowIndex]?.label ?? `Row ${recommendedRowIndex + 1}`

    const r0Label = game.rowStrategies[0]?.label ?? 'Row 1'
    const r1Label = game.rowStrategies[1]?.label ?? 'Row 2'

    const hedgeNote = rowMinimax
      ? ` For conservative downside protection, minimax favors "${rowMinimax.strategyLabel}" (guaranteed floor: ${formatNumber(rowMinimax.guaranteedPayoff)}).`
      : ''

    recommendedRationale = `Mixed-strategy equilibrium weights "${r0Label}" at ${formatPercent(r0Prob)} (p = ${formatNumber(r0Prob)}) and "${r1Label}" at ${formatPercent(r1Prob)}, yielding an expected payoff of ${formatNumber(mixedEquilibrium.expectedRowPayoff)}. Lean toward "${recommendedRowLabel}" or randomize at these weights to keep ${game.colPlayer.name} indifferent.${hedgeNote}`
  } else if (psne.length > 1) {
    let bestEq = psne[0]
    let bestPayoff = game.payoffs[bestEq.row]?.[bestEq.col]?.rowPayoff ?? -Infinity

    for (let i = 1; i < psne.length; i++) {
      const candidate = psne[i]
      const candidatePayoff = game.payoffs[candidate.row]?.[candidate.col]?.rowPayoff ?? -Infinity
      const candidateIsMinimax = rowMinimax !== null && candidate.row === rowMinimax.strategyIndex
      const bestIsMinimax = rowMinimax !== null && bestEq.row === rowMinimax.strategyIndex

      if (
        candidatePayoff > bestPayoff ||
        (candidatePayoff === bestPayoff && candidateIsMinimax && !bestIsMinimax)
      ) {
        bestEq = candidate
        bestPayoff = candidatePayoff
      }
    }

    recommendedRowIndex = bestEq.row
    recommendedRowLabel = game.rowStrategies[bestEq.row]?.label ?? `Row ${bestEq.row + 1}`
    const domKind = getRowDominanceSummary(bestEq.row, numRows, dominanceSteps)

    const isNatureGame = isConstantColPayoffGame(game)
    const notes: string[] = [
      `"${recommendedRowLabel}" achieves the highest equilibrium payoff (${formatNumber(bestPayoff)}) across ${psne.length} pure equilibria at ${formatCellPair(game, bestEq)}.`,
    ]
    if (domKind === 'strict') {
      notes.push('It is strictly dominant.')
    } else if (domKind === 'weak') {
      notes.push('It is weakly dominant.')
    }
    if (isNatureGame) {
      if (rowMinimax && rowMinimax.strategyIndex === bestEq.row) {
        notes.push(
          `Because ${game.colPlayer.name} is non-strategic (constant payoffs), every column's best row is technically a PSNE—focus on this highest-payoff equilibrium and its minimax downside-protection floor (${formatNumber(rowMinimax.guaranteedPayoff)}).`,
        )
      } else if (rowMinimax) {
        notes.push(
          `Because ${game.colPlayer.name} is non-strategic (constant payoffs), prioritize this highest-payoff equilibrium or hedge with "${rowMinimax.strategyLabel}" (minimax floor: ${formatNumber(rowMinimax.guaranteedPayoff)}).`,
        )
      }
    } else if (rowMinimax && rowMinimax.strategyIndex === bestEq.row) {
      notes.push(
        `It also matches the minimax downside-protection floor (${formatNumber(rowMinimax.guaranteedPayoff)}). Coordinate expectations clearly to avoid miscoordination or brinkmanship across multiple equilibria.`,
      )
    } else if (rowMinimax) {
      notes.push(
        `Watch for coordination or brinkmanship risk; "${rowMinimax.strategyLabel}" offers the safer minimax floor (${formatNumber(rowMinimax.guaranteedPayoff)}).`,
      )
    } else {
      notes.push(
        'Watch for coordination or brinkmanship risk across the multiple pure equilibria.',
      )
    }
    recommendedRationale = notes.join(' ')
  } else if (rowMinimax !== null) {
    recommendedRowIndex = rowMinimax.strategyIndex
    recommendedRowLabel = rowMinimax.strategyLabel
    recommendedRationale = `No pure or 2x2 mixed equilibrium was found; fallback minimax recommends "${rowMinimax.strategyLabel}" to maximize worst-case downside protection (guaranteed payoff: ${formatNumber(rowMinimax.guaranteedPayoff)}).`
  }

  const expectedRowValueRange = computeExpectedRowValueRange(
    game,
    recommendedRowIndex,
    psne,
    mixedEquilibrium,
  )

  return {
    rowMinimax,
    colMinimax,
    recommendedRowIndex,
    recommendedRowLabel,
    recommendedRationale,
    expectedRowValueRange,
    structuralFlags,
    tippingPoints,
  }
}
