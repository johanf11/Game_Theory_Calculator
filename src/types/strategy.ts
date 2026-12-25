export const MIN_STRATEGIES = 2
export const MAX_STRATEGIES = 5

export type PlayerId = 'row' | 'col'

export type ConfidenceLevel = 'low' | 'medium' | 'high'

export type GameArchetype =
  | 'prisoners-dilemma'
  | 'chicken-brinkmanship'
  | 'stag-hunt'
  | 'battle-of-sexes'
  | 'matching-pennies'
  | 'pascals-wager'
  | 'commitment-problem'
  | 'asymmetric-negotiation'
  | 'custom'

export type TimeHorizon = 'one-shot' | 'repeated'

export interface Player {
  id: PlayerId
  name: string
  role?: string
  batna?: string
}

export interface VetoPlayer {
  id: string
  name: string
  alignedWith: PlayerId | 'external'
  power: string
  redLine: string
}

export interface Incentive {
  id: string
  player: PlayerId
  label: string
  weight: 'primary' | 'secondary'
  nonMonetary?: boolean
  description: string
}

export interface Strategy {
  id: string
  label: string
  summary?: string
}

export interface PayoffRange {
  min: number
  max: number
  expected: number
  confidence: ConfidenceLevel
}

export interface PayoffCell {
  rowPayoff: number
  colPayoff: number
  rowRange?: PayoffRange
  colRange?: PayoffRange
  confidence?: ConfidenceLevel
  note?: string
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

export interface SliderImpact {
  /** Which cells this slider affects; omit row/col to apply across all rows/cols */
  rowIndex?: number
  colIndex?: number
  /** Payoff delta per unit deviation from slider defaultValue */
  rowDeltaPerUnit?: number
  colDeltaPerUnit?: number
}

export interface SensitivitySlider {
  id: string
  label: string
  description: string
  min: number
  max: number
  step: number
  defaultValue: number
  unit?: string
  lowLabel?: string
  highLabel?: string
  impacts: SliderImpact[]
}

export type LeverCategory =
  | 'side-payment'
  | 'conditional-concession'
  | 'phased-milestone'
  | 'third-party-guarantor'
  | 'downside-protection'
  | 'framing'

export interface Lever {
  id: string
  title: string
  category: LeverCategory
  diagnosis: string
  action: string
  expectedImpact: string
  anchorMove?: string
  redLineToAvoid?: string
}

export interface GameModel extends MatrixGame {
  id: string
  title: string
  subtitle: string
  summary: string
  archetype: GameArchetype
  archetypeLabel: string
  timeHorizon: TimeHorizon
  isClassicTemplate?: boolean
  vetoPlayers: VetoPlayer[]
  incentives: Incentive[]
  credibilityNotes: string[]
  sliders: SensitivitySlider[]
  levers: Lever[]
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

export interface MinimaxChoice {
  strategyIndex: number
  strategyLabel: string
  guaranteedPayoff: number
  worstCaseCell: CellCoordinate
}

export type StructuralTrapKind =
  | 'prisoners-dilemma-trap'
  | 'no-pure-equilibrium'
  | 'multiple-equilibria-brinkmanship'
  | 'commitment-problem'
  | 'pareto-gap'

export interface StructuralFlag {
  kind: StructuralTrapKind
  severity: 'info' | 'warning' | 'critical'
  title: string
  explanation: string
  suggestedMechanism: string
}

export interface SensitivityTippingPoint {
  sliderId: string
  sliderLabel: string
  thresholdValue: number
  fromEquilibrium: string
  toEquilibrium: string
}

export interface RobustnessResult {
  rowMinimax: MinimaxChoice | null
  colMinimax: MinimaxChoice | null
  recommendedRowIndex: number | null
  recommendedRowLabel: string | null
  recommendedRationale: string
  expectedRowValueRange: { min: number; expected: number; max: number } | null
  structuralFlags: StructuralFlag[]
  tippingPoints: SensitivityTippingPoint[]
}

export interface SolverResult {
  pureEquilibria: CellCoordinate[]
  rowBestResponses: boolean[][]
  colBestResponses: boolean[][]
  dominanceSteps: DominanceEliminationStep[]
  mixedEquilibrium: MixedStrategyEquilibrium | null
  paretoOptimal: CellCoordinate[]
  robustness?: RobustnessResult
}

export type InterviewDimension =
  | 'veto-players'
  | 'incentives'
  | 'batna'
  | 'credibility'
  | 'time-horizon'

export interface InterviewQuestion {
  id: string
  dimension: InterviewDimension
  dimensionLabel: string
  prompt: string
  placeholder: string
  hint: string
}

export interface RedTeamMessage {
  id: string
  role: 'operator' | 'counterpart'
  content: string
  timestamp: string
  exposedWeaknesses?: string[]
  counterMove?: string
  recommendedCounter?: string
}

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'custom-backend'

export interface AiConfig {
  mode: 'mock' | 'live'
  provider: AiProvider
  apiKey: string
  modelName: string
  apiBaseUrl?: string
}

export interface SavedScenarioRecord {
  id: string
  name: string
  savedAt: string
  updatedAt: string
  model: GameModel
  sliderOverrides: Record<string, number>
  redTeamHistory: RedTeamMessage[]
}
