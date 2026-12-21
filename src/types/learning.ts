import type { GameModel } from './strategy.ts'

export type LearningCategory =
  | 'dominance'
  | 'nash'
  | 'mixed'
  | 'evolutionary'
  | 'sequential'
  | 'repeated'
  | 'asymmetric-info'

export type FactorId =
  | 'dominant-strategy'
  | 'timing-sequential'
  | 'repeated-horizon'
  | 'credible-commitment'
  | 'asymmetric-info'

export interface FactorOption {
  id: FactorId
  label: string
  shortLabel: string
  prompt: string
}

export const STRATEGIC_FACTORS: readonly FactorOption[] = [
  {
    id: 'dominant-strategy',
    label: 'Dominant Strategy Present',
    shortLabel: 'Dominance',
    prompt: 'Does at least one player have a strictly or weakly dominant move regardless of what others do?',
  },
  {
    id: 'timing-sequential',
    label: 'Sequential Move / Timing Matters',
    shortLabel: 'Sequential',
    prompt: 'Do players move in sequence so looking forward and reasoning backward changes the outcome?',
  },
  {
    id: 'repeated-horizon',
    label: 'Repeated Game / Shadow of the Future',
    shortLabel: 'Repeated',
    prompt: 'Does ongoing interaction allow reputation, reciprocity, or punishment to sustain cooperation?',
  },
  {
    id: 'credible-commitment',
    label: 'Credible Threat / Commitment Problem',
    shortLabel: 'Commitment',
    prompt: 'Do empty threats fail unless a player binds themselves via contracts, hostages, or burning bridges?',
  },
  {
    id: 'asymmetric-info',
    label: 'Information Asymmetry / Signaling',
    shortLabel: 'Asymmetric Info',
    prompt: 'Does one side hold private information that creates adverse selection, signaling, or winner’s curse?',
  },
] as const

export interface LearningCategoryMeta {
  id: LearningCategory
  label: string
  shortLabel: string
  lectures: string
}

export const LEARNING_CATEGORIES: readonly LearningCategoryMeta[] = [
  { id: 'dominance', label: 'Foundations & Dominance', shortLabel: 'Dominance', lectures: 'Lectures 1–3' },
  { id: 'nash', label: 'Best Responses & Nash', shortLabel: 'Nash & Coord', lectures: 'Lectures 4–8' },
  { id: 'mixed', label: 'Mixed Strategies', shortLabel: 'Mixed', lectures: 'Lectures 9–10' },
  { id: 'evolutionary', label: 'Evolutionary Stability', shortLabel: 'Evolutionary', lectures: 'Lectures 11–12' },
  { id: 'sequential', label: 'Sequential & Commitment', shortLabel: 'Sequential', lectures: 'Lectures 13–20' },
  { id: 'repeated', label: 'Repeated Games', shortLabel: 'Repeated', lectures: 'Lectures 21–22' },
  { id: 'asymmetric-info', label: 'Asymmetric Information', shortLabel: 'Asymmetric Info', lectures: 'Lectures 23–24' },
] as const

export const YALE_DRILL_COUNT = 24

export interface LearningChoice {
  id: string
  label: string
  description: string
}

export interface YaleGameDrill {
  id: string
  lectureRef: string
  category: LearningCategory
  categoryLabel: string
  /** Canonical game title (revealed during debrief) */
  title: string
  /** Plain-English briefing headline (shown before reveal to avoid priming) */
  blindTitle: string
  /** Plain-English scenario setup & constraints without academic jargon */
  prompt: string
  choices: LearningChoice[]
  /** Canonical subset of STRATEGIC_FACTORS active in this game */
  factorChecklist: FactorId[]
  /** Concise per-factor explanation for side-by-side debrief */
  factorExplanations: Record<FactorId, string>
  idealAnswer: {
    choiceId: string
    summary: string
    proof: string
  }
  solutionConcept: string
  keyLesson: string
  commonTrap: string
  executiveAnalogy: string
  /** Playable strategic-form GameModel loaded on 1-click "Send to War Room" */
  warRoomModel: GameModel
}

export interface DrillAttempt {
  drillId: string
  selectedChoiceId: string
  selectedFactors: FactorId[]
  choiceCorrect: boolean
  /** Fraction 0..1 of all 5 factor flags classified accurately */
  factorAccuracy: number
  completedAt: string
}
