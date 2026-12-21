import type { CellCoordinate, MatrixGame, PlayerId } from '../types/strategy.ts'
import { findPureEquilibria } from './psne.ts'

const EPSILON = 1e-9

export interface PrunedBranch {
  firstMoveIndex: number
  secondMoveIndex: number
}

export interface ExtensiveFormOptions {
  firstMover?: PlayerId
  prunedBranches?: readonly PrunedBranch[]
}

export interface SecondMoverBranch {
  firstMoveIndex: number
  secondMoveIndex: number
  secondMoveLabel: string
  cell: CellCoordinate
  rowPayoff: number
  colPayoff: number
  firstMoverPayoff: number
  secondMoverPayoff: number
  isPruned: boolean
  isSubgameOptimal: boolean
  isOnSpePath: boolean
  isNonCredibleThreat: boolean
}

export interface SubgameNode {
  firstMoveIndex: number
  firstMoveLabel: string
  branches: SecondMoverBranch[]
  optimalSecondIndices: number[]
  hasTie: boolean
  inducedFirstPayoff: number
  inducedSecondPayoff: number
  isSpeFirstMove: boolean
  hasEffectiveCommitment: boolean
}

export interface SpeOutcome {
  firstMoveIndex: number
  secondMoveIndex: number
  firstMoveLabel: string
  secondMoveLabel: string
  cell: CellCoordinate
  rowPayoff: number
  colPayoff: number
  firstMoverPayoff: number
  secondMoverPayoff: number
  pathLabel: string
}

export interface NonCredibleThreat {
  id: string
  firstMoveIndex: number
  firstMoveLabel: string
  threatenedSecondIndex: number
  threatenedSecondLabel: string
  rationalSecondIndex: number
  rationalSecondLabel: string
  threatenedSecondPayoff: number
  rationalSecondPayoff: number
  deterredFirstPayoff: number
  explanation: string
  /** Pruning this rational response branch ("burning the boats") makes the threat credible */
  burnBoatsBranch: PrunedBranch
}

export type MoveOrderVerdict =
  | 'first-mover-advantage'
  | 'second-mover-advantage'
  | 'asymmetric-order-effect'
  | 'order-neutral'

export interface MoveOrderComparison {
  verdict: MoveOrderVerdict
  rowFirstPayoff: { row: number; col: number; pathLabel: string } | null
  colFirstPayoff: { row: number; col: number; pathLabel: string } | null
  rowDeltaMovingFirst: number
  colDeltaMovingFirst: number
  summary: string
}

export interface CommitmentShift {
  flippedEquilibrium: boolean
  baselinePathLabel: string
  currentPathLabel: string
  firstPayoffDelta: number
  secondPayoffDelta: number
  summary: string
}

export interface ExtensiveFormResult {
  firstMover: PlayerId
  secondMover: PlayerId
  firstMoverName: string
  secondMoverName: string
  subgames: SubgameNode[]
  speOutcomes: SpeOutcome[]
  nonCredibleThreats: NonCredibleThreat[]
  moveOrderComparison: MoveOrderComparison
  commitmentShift: CommitmentShift | null
  inductionSteps: string[]
}

function formatNum(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(2)))
}

function solveCore(
  game: MatrixGame,
  firstMover: PlayerId,
  prunedBranches: readonly PrunedBranch[],
): {
  firstMoverName: string
  secondMoverName: string
  subgames: SubgameNode[]
  speOutcomes: SpeOutcome[]
} {
  const secondMover: PlayerId = firstMover === 'row' ? 'col' : 'row'
  const firstStrategies = firstMover === 'row' ? game.rowStrategies : game.colStrategies
  const secondStrategies = firstMover === 'row' ? game.colStrategies : game.rowStrategies
  const firstMoverName =
    (firstMover === 'row' ? game.rowPlayer.name : game.colPlayer.name).trim() ||
    (firstMover === 'row' ? 'Row Player' : 'Column Player')
  const secondMoverName =
    (secondMover === 'row' ? game.rowPlayer.name : game.colPlayer.name).trim() ||
    (secondMover === 'row' ? 'Row Player' : 'Column Player')

  const prunedSet = new Set(
    prunedBranches.map((b) => `${b.firstMoveIndex}:${b.secondMoveIndex}`),
  )

  // Stage 2: evaluate every subgame from the second mover's perspective
  const subgames: SubgameNode[] = firstStrategies.map((firstStrat, firstIdx) => {
    const rawBranches = secondStrategies.map((secondStrat, secondIdx) => {
      const row = firstMover === 'row' ? firstIdx : secondIdx
      const col = firstMover === 'row' ? secondIdx : firstIdx
      const cell = game.payoffs[row]?.[col] ?? { rowPayoff: 0, colPayoff: 0 }
      const firstMoverPayoff = firstMover === 'row' ? cell.rowPayoff : cell.colPayoff
      const secondMoverPayoff = firstMover === 'row' ? cell.colPayoff : cell.rowPayoff

      return {
        firstMoveIndex: firstIdx,
        secondMoveIndex: secondIdx,
        secondMoveLabel: secondStrat.label || `Move ${secondIdx + 1}`,
        cell: { row, col },
        rowPayoff: cell.rowPayoff,
        colPayoff: cell.colPayoff,
        firstMoverPayoff,
        secondMoverPayoff,
        isPruned: prunedSet.has(`${firstIdx}:${secondIdx}`),
        isSubgameOptimal: false,
        isOnSpePath: false,
        isNonCredibleThreat: false,
      }
    })

    // Safety guard: if all branches were marked pruned, keep them available
    let available = rawBranches.filter((b) => !b.isPruned)
    if (available.length === 0) {
      for (const b of rawBranches) {
        b.isPruned = false
      }
      available = rawBranches
    }

    let maxSecond = -Infinity
    for (const b of available) {
      if (b.secondMoverPayoff > maxSecond) {
        maxSecond = b.secondMoverPayoff
      }
    }

    const optimalSecondIndices: number[] = []
    for (const b of available) {
      if (b.secondMoverPayoff >= maxSecond - EPSILON) {
        b.isSubgameOptimal = true
        optimalSecondIndices.push(b.secondMoveIndex)
      }
    }

    // Did pruning actually remove an option strictly better for the second mover?
    let hasEffectiveCommitment = false
    for (const b of rawBranches) {
      if (b.isPruned && b.secondMoverPayoff > maxSecond + EPSILON) {
        hasEffectiveCommitment = true
      }
    }

    // Induced payoff for Stage 1 rollback (optimistic tie-break if second mover is indifferent)
    let inducedFirstPayoff = -Infinity
    let inducedSecondPayoff = maxSecond
    for (const optIdx of optimalSecondIndices) {
      const candidate = rawBranches[optIdx]
      if (candidate.firstMoverPayoff > inducedFirstPayoff) {
        inducedFirstPayoff = candidate.firstMoverPayoff
        inducedSecondPayoff = candidate.secondMoverPayoff
      }
    }

    return {
      firstMoveIndex: firstIdx,
      firstMoveLabel: firstStrat.label || `Move ${firstIdx + 1}`,
      branches: rawBranches,
      optimalSecondIndices,
      hasTie: optimalSecondIndices.length > 1,
      inducedFirstPayoff,
      inducedSecondPayoff,
      isSpeFirstMove: false,
      hasEffectiveCommitment,
    }
  })

  // Stage 1: first mover chooses subgame(s) maximizing inducedFirstPayoff
  let maxFirstPayoff = -Infinity
  for (const sg of subgames) {
    if (sg.inducedFirstPayoff > maxFirstPayoff) {
      maxFirstPayoff = sg.inducedFirstPayoff
    }
  }

  const speOutcomes: SpeOutcome[] = []
  for (const sg of subgames) {
    if (sg.inducedFirstPayoff >= maxFirstPayoff - EPSILON) {
      sg.isSpeFirstMove = true
      for (const optIdx of sg.optimalSecondIndices) {
        const branch = sg.branches[optIdx]
        if (branch.firstMoverPayoff >= maxFirstPayoff - EPSILON) {
          branch.isOnSpePath = true
          speOutcomes.push({
            firstMoveIndex: sg.firstMoveIndex,
            secondMoveIndex: branch.secondMoveIndex,
            firstMoveLabel: sg.firstMoveLabel,
            secondMoveLabel: branch.secondMoveLabel,
            cell: branch.cell,
            rowPayoff: branch.rowPayoff,
            colPayoff: branch.colPayoff,
            firstMoverPayoff: branch.firstMoverPayoff,
            secondMoverPayoff: branch.secondMoverPayoff,
            pathLabel: `${sg.firstMoveLabel} → ${branch.secondMoveLabel}`,
          })
        }
      }
    }
  }

  return {
    firstMoverName,
    secondMoverName,
    subgames,
    speOutcomes,
  }
}

export function solveExtensiveForm(
  game: MatrixGame,
  options: ExtensiveFormOptions = {},
): ExtensiveFormResult {
  const firstMover: PlayerId = options.firstMover ?? 'row'
  const secondMover: PlayerId = firstMover === 'row' ? 'col' : 'row'
  const prunedBranches = options.prunedBranches ?? []

  const core = solveCore(game, firstMover, prunedBranches)
  const baselineCore =
    prunedBranches.length > 0 ? solveCore(game, firstMover, []) : core

  const rowFirstCore =
    firstMover === 'row' && prunedBranches.length === 0 ? core : solveCore(game, 'row', [])
  const colFirstCore =
    firstMover === 'col' && prunedBranches.length === 0 ? core : solveCore(game, 'col', [])

  // Detect non-credible threats on current tree
  const nonCredibleThreats: NonCredibleThreat[] = []
  const speFirstPayoff = core.speOutcomes[0]?.firstMoverPayoff ?? -Infinity

  // Also check if any simultaneous PSNE is eliminated by backward induction
  const { pureEquilibria } = findPureEquilibria(game)
  const speCellKeys = new Set(core.speOutcomes.map((o) => `${o.cell.row}:${o.cell.col}`))

  for (const sg of core.subgames) {
    if (sg.optimalSecondIndices.length === 0) continue
    const rationalIdx = sg.optimalSecondIndices[0]
    const rationalBranch = sg.branches[rationalIdx]

    for (const branch of sg.branches) {
      if (branch.isPruned || branch.isSubgameOptimal) continue

      // A threat to play `branch` in subgame `sg` is a classic non-credible threat if:
      // 1) It would strictly hurt the second mover relative to their rational subgame response, AND
      // 2) Carrying it out would deter the first mover (gives first mover less than SPE payoff)
      //    when `sg` is on the SPE path (or is a better move for first mover than another PSNE).
      const hurtsSecond = branch.secondMoverPayoff < rationalBranch.secondMoverPayoff - EPSILON
      const detersFirst = branch.firstMoverPayoff < speFirstPayoff - EPSILON
      const wouldHelpSecondIfDeterred = core.subgames.some(
        (alt) =>
          alt.firstMoveIndex !== sg.firstMoveIndex &&
          alt.inducedSecondPayoff > rationalBranch.secondMoverPayoff + EPSILON &&
          alt.inducedFirstPayoff > branch.firstMoverPayoff + EPSILON,
      )

      if (hurtsSecond && detersFirst && (sg.isSpeFirstMove || wouldHelpSecondIfDeterred)) {
        branch.isNonCredibleThreat = true
        nonCredibleThreats.push({
          id: `nct-${sg.firstMoveIndex}-${branch.secondMoveIndex}`,
          firstMoveIndex: sg.firstMoveIndex,
          firstMoveLabel: sg.firstMoveLabel,
          threatenedSecondIndex: branch.secondMoveIndex,
          threatenedSecondLabel: branch.secondMoveLabel,
          rationalSecondIndex: rationalBranch.secondMoveIndex,
          rationalSecondLabel: rationalBranch.secondMoveLabel,
          threatenedSecondPayoff: branch.secondMoverPayoff,
          rationalSecondPayoff: rationalBranch.secondMoverPayoff,
          deterredFirstPayoff: branch.firstMoverPayoff,
          explanation: `${core.secondMoverName}'s threat to play "${branch.secondMoveLabel}" if ${core.firstMoverName} plays "${sg.firstMoveLabel}" is NOT credible: once "${sg.firstMoveLabel}" occurs, "${rationalBranch.secondMoveLabel}" pays ${core.secondMoverName} ${formatNum(rationalBranch.secondMoverPayoff)} vs. ${formatNum(branch.secondMoverPayoff)} for "${branch.secondMoveLabel}".`,
          burnBoatsBranch: {
            firstMoveIndex: sg.firstMoveIndex,
            secondMoveIndex: rationalBranch.secondMoveIndex,
          },
        })
      }
    }
  }

  // Check if any simultaneous PSNE fails subgame perfection (classic Entry Deterrence note)
  const eliminatedPsnes = pureEquilibria.filter((eq) => !speCellKeys.has(`${eq.row}:${eq.col}`))

  // First-mover vs. second-mover comparison (unpruned baseline)
  const rowFirstPrimary = rowFirstCore.speOutcomes[0] ?? null
  const colFirstPrimary = colFirstCore.speOutcomes[0] ?? null
  const rowDeltaMovingFirst =
    rowFirstPrimary && colFirstPrimary
      ? Math.round((rowFirstPrimary.rowPayoff - colFirstPrimary.rowPayoff) * 100) / 100
      : 0
  const colDeltaMovingFirst =
    rowFirstPrimary && colFirstPrimary
      ? Math.round((colFirstPrimary.colPayoff - rowFirstPrimary.colPayoff) * 100) / 100
      : 0

  let verdict: MoveOrderVerdict = 'order-neutral'
  let comparisonSummary = 'Move order does not change the Subgame Perfect Equilibrium payoffs.'

  if (rowDeltaMovingFirst > EPSILON && colDeltaMovingFirst > EPSILON) {
    verdict = 'first-mover-advantage'
    comparisonSummary = `Strong first-mover advantage: moving first adds +${formatNum(rowDeltaMovingFirst)} for ${game.rowPlayer.name || 'Row'} and +${formatNum(colDeltaMovingFirst)} for ${game.colPlayer.name || 'Column'} (pre-commitment pays).`
  } else if (rowDeltaMovingFirst < -EPSILON && colDeltaMovingFirst < -EPSILON) {
    verdict = 'second-mover-advantage'
    comparisonSummary = `Second-mover advantage: moving first exposes your strategy to exploitation (${formatNum(rowDeltaMovingFirst)} for ${game.rowPlayer.name || 'Row'}, ${formatNum(colDeltaMovingFirst)} for ${game.colPlayer.name || 'Column'}). Wait or randomize.`
  } else if (Math.abs(rowDeltaMovingFirst) > EPSILON || Math.abs(colDeltaMovingFirst) > EPSILON) {
    verdict = 'asymmetric-order-effect'
    comparisonSummary = `Asymmetric timing effect: moving first shifts ${game.rowPlayer.name || 'Row'} by ${rowDeltaMovingFirst >= 0 ? '+' : ''}${formatNum(rowDeltaMovingFirst)} and ${game.colPlayer.name || 'Column'} by ${colDeltaMovingFirst >= 0 ? '+' : ''}${formatNum(colDeltaMovingFirst)}.`
  }

  const moveOrderComparison: MoveOrderComparison = {
    verdict,
    rowFirstPayoff: rowFirstPrimary
      ? {
          row: rowFirstPrimary.rowPayoff,
          col: rowFirstPrimary.colPayoff,
          pathLabel: rowFirstPrimary.pathLabel,
        }
      : null,
    colFirstPayoff: colFirstPrimary
      ? {
          row: colFirstPrimary.rowPayoff,
          col: colFirstPrimary.colPayoff,
          pathLabel: colFirstPrimary.pathLabel,
        }
      : null,
    rowDeltaMovingFirst,
    colDeltaMovingFirst,
    summary: comparisonSummary,
  }

  // Commitment shift detection when user actively pruned branches
  let commitmentShift: CommitmentShift | null = null
  if (prunedBranches.length > 0 && baselineCore.speOutcomes[0] && core.speOutcomes[0]) {
    const baseSpe = baselineCore.speOutcomes[0]
    const currSpe = core.speOutcomes[0]
    const flipped =
      baseSpe.firstMoveIndex !== currSpe.firstMoveIndex ||
      baseSpe.secondMoveIndex !== currSpe.secondMoveIndex
    const firstPayoffDelta =
      Math.round((currSpe.firstMoverPayoff - baseSpe.firstMoverPayoff) * 100) / 100
    const secondPayoffDelta =
      Math.round((currSpe.secondMoverPayoff - baseSpe.secondMoverPayoff) * 100) / 100

    commitmentShift = {
      flippedEquilibrium: flipped,
      baselinePathLabel: baseSpe.pathLabel,
      currentPathLabel: currSpe.pathLabel,
      firstPayoffDelta,
      secondPayoffDelta,
      summary: flipped
        ? `Burning the boats flipped the SPE from "${baseSpe.pathLabel}" to "${currSpe.pathLabel}" (${core.secondMoverName}: ${secondPayoffDelta >= 0 ? '+' : ''}${formatNum(secondPayoffDelta)}, ${core.firstMoverName}: ${firstPayoffDelta >= 0 ? '+' : ''}${formatNum(firstPayoffDelta)}).`
        : `Pruning these branches did not flip the SPE ("${currSpe.pathLabel}" remains optimal).`,
    }
  }

  // Human-readable backward-induction proof steps
  const inductionSteps: string[] = []
  for (const sg of core.subgames) {
    const optLabels = sg.optimalSecondIndices
      .map((idx) => `"${sg.branches[idx].secondMoveLabel}"`)
      .join(' or ')
    const prunedNote = sg.hasEffectiveCommitment ? ' [binding commitment active]' : ''
    inductionSteps.push(
      `Subgame after ${core.firstMoverName} plays "${sg.firstMoveLabel}": ${core.secondMoverName} rationally chooses ${optLabels} (earning ${formatNum(sg.inducedSecondPayoff)}, yielding ${formatNum(sg.inducedFirstPayoff)} for ${core.firstMoverName}).${prunedNote}`,
    )
  }

  if (core.speOutcomes.length > 0) {
    const spePaths = core.speOutcomes
      .map((o) => `"${o.pathLabel}" (${formatNum(o.rowPayoff)}, ${formatNum(o.colPayoff)})`)
      .join(' or ')
    inductionSteps.push(
      `Stage 1 rollback: Anticipating ${core.secondMoverName}'s rational responses, ${core.firstMoverName} achieves maximum payoff ${formatNum(core.speOutcomes[0].firstMoverPayoff)} via Subgame Perfect Equilibrium ${spePaths}.`,
    )
  }

  if (eliminatedPsnes.length > 0 && prunedBranches.length === 0) {
    const elimStr = eliminatedPsnes
      .map((eq) => {
        const rL = game.rowStrategies[eq.row]?.label ?? `Row ${eq.row + 1}`
        const cL = game.colStrategies[eq.col]?.label ?? `Col ${eq.col + 1}`
        return `(${rL}, ${cL})`
      })
      .join(', ')
    inductionSteps.push(
      `Credibility filter: Simultaneous Nash equilibrium ${elimStr} fails backward induction because it depends on a non-credible off-equilibrium threat.`,
    )
  }

  return {
    firstMover,
    secondMover,
    firstMoverName: core.firstMoverName,
    secondMoverName: core.secondMoverName,
    subgames: core.subgames,
    speOutcomes: core.speOutcomes,
    nonCredibleThreats,
    moveOrderComparison,
    commitmentShift,
    inductionSteps,
  }
}
