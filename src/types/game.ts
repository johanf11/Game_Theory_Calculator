export type PlayerId = 'row' | 'col'

export interface Player {
  id: PlayerId
  name: string
}

export interface Strategy {
  id: string
  label: string
}

export interface PayoffCell {
  rowPayoff: number
  colPayoff: number
}

export interface MatrixGame {
  title?: string
  rowPlayer: Player
  colPlayer: Player
  rowStrategies: Strategy[]
  colStrategies: Strategy[]
  /** Payoff matrix indexed as payoffs[rowIndex][colIndex] */
  payoffs: PayoffCell[][]
}

export interface CellCoordinate {
  row: number
  col: number
}

export type DominanceKind = 'strict' | 'weak'

export interface DominanceEliminationStep {
  player: PlayerId
  eliminatedIndex: number
  dominatedByIndex: number
  kind: DominanceKind
  rationale: string
}

export interface MixedStrategyEquilibrium {
  /** Probability row player assigns to row strategy 0 (1 - rowProb to row strategy 1) */
  rowProb: number
  /** Probability column player assigns to col strategy 0 (1 - colProb to col strategy 1) */
  colProb: number
  expectedRowPayoff: number
  expectedColPayoff: number
  indifferenceSteps: string[]
}

export interface SolverResult {
  pureEquilibria: CellCoordinate[]
  rowBestResponses: boolean[][]
  colBestResponses: boolean[][]
  dominanceSteps: DominanceEliminationStep[]
  mixedEquilibrium: MixedStrategyEquilibrium | null
  paretoOptimal: CellCoordinate[]
}
