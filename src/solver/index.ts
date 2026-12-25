import type { GameModel, MatrixGame, SolverResult } from '../types/strategy'
import { findDominanceSteps } from './dominance'
import { computeMixedEquilibrium } from './msne'
import { findParetoOptimal } from './pareto'
import { findPureEquilibria } from './psne'
import { applySliderOverrides, computeRobustness } from './robustness'

export {
  classifyPureEquilibria,
  computeBestResponses,
  findPureEquilibria,
  isConstantColPayoffGame,
  type ClassifiedPsne,
  type PsneResult,
  type PsneTier,
} from './psne'
export {
  findDominanceSteps,
  getDominanceRelation,
  type DominanceOptions,
} from './dominance'
export { computeMixedEquilibrium } from './msne'
export { findParetoOptimal, isParetoDominatedBy } from './pareto'
export {
  solveExtensiveForm,
  type CommitmentShift,
  type ExtensiveFormOptions,
  type ExtensiveFormResult,
  type MoveOrderComparison,
  type MoveOrderVerdict,
  type NonCredibleThreat,
  type PrunedBranch,
  type SecondMoverBranch,
  type SpeOutcome,
  type SubgameNode,
} from './extensiveForm'
export {
  applySliderOverrides,
  computeMinimax,
  computeRobustness,
  detectStructuralFlags,
  runSensitivitySweep,
} from './robustness'

/**
 * Runs the complete normal-form game analysis pipeline:
 * - Slider sensitivity overrides (when solving a `GameModel` with `sliderOverrides`)
 * - Best responses & Pure Strategy Nash Equilibria (PSNE)
 * - Strict & weak dominance + iterated elimination steps
 * - 2x2 Mixed Strategy Nash Equilibrium (MSNE) with indifference equations
 * - Pareto-optimal outcome analysis
 * - Robustness diagnostics (minimax, structural traps, sensitivity tipping points, recommendation)
 */
export function solveGame(
  game: MatrixGame | GameModel,
  sliderOverrides?: Record<string, number>,
): SolverResult {
  const effectiveGame = applySliderOverrides(game, sliderOverrides)
  const { pureEquilibria, rowBestResponses, colBestResponses } = findPureEquilibria(effectiveGame)
  const dominanceSteps = findDominanceSteps(effectiveGame)
  const mixedEquilibrium = computeMixedEquilibrium(effectiveGame)
  const paretoOptimal = findParetoOptimal(effectiveGame)
  const robustness = computeRobustness(
    effectiveGame,
    pureEquilibria,
    dominanceSteps,
    mixedEquilibrium,
    paretoOptimal,
    sliderOverrides,
    game,
  )

  return {
    pureEquilibria,
    rowBestResponses,
    colBestResponses,
    dominanceSteps,
    mixedEquilibrium,
    paretoOptimal,
    robustness,
  }
}
