import { describe, expect, it } from 'vitest'
import type { AiConfig, GameModel, RedTeamMessage, SolverResult } from '../../types/strategy.ts'
import {
  DEFAULT_AI_CONFIG,
  SAMPLE_INTAKE_PROMPTS,
  generateGameModelFromIntake,
  generateIntakeQuestions,
  simulateRedTeamPushback,
} from '../aiStrategist.ts'
import {
  ALL_SCENARIOS,
  CLASSIC_TEMPLATES,
  DEFAULT_SCENARIO_ID,
  EXECUTIVE_SCENARIOS,
  cloneGameModel,
  createDefaultGameModel,
  getScenarioById,
} from '../mockScenarios.ts'

const MOCK_AI_CONFIG: AiConfig = {
  mode: 'mock',
  provider: 'openai',
  apiKey: '',
  modelName: 'gpt-4o-mini',
}

function assertValidGameModel(model: GameModel): void {
  expect(model.id.trim().length).toBeGreaterThan(0)
  expect(model.title.trim().length).toBeGreaterThan(0)
  expect(model.summary.trim().length).toBeGreaterThan(0)
  expect(model.rowStrategies.length).toBeGreaterThanOrEqual(2)
  expect(model.colStrategies.length).toBeGreaterThanOrEqual(2)

  // Rectangular payoff matrix with finite numbers
  expect(model.payoffs).toHaveLength(model.rowStrategies.length)
  for (const row of model.payoffs) {
    expect(row).toHaveLength(model.colStrategies.length)
    for (const cell of row) {
      expect(Number.isFinite(cell.rowPayoff)).toBe(true)
      expect(Number.isFinite(cell.colPayoff)).toBe(true)
      if (cell.rowRange) {
        expect(cell.rowRange.min).toBeLessThanOrEqual(cell.rowRange.expected)
        expect(cell.rowRange.expected).toBeLessThanOrEqual(cell.rowRange.max)
      }
      if (cell.colRange) {
        expect(cell.colRange.min).toBeLessThanOrEqual(cell.colRange.expected)
        expect(cell.colRange.expected).toBeLessThanOrEqual(cell.colRange.max)
      }
    }
  }

  // Non-empty executive context, sliders, and levers
  expect(model.vetoPlayers.length).toBeGreaterThan(0)
  expect(model.incentives.length).toBeGreaterThan(0)
  expect(model.credibilityNotes.length).toBeGreaterThan(0)
  expect(model.levers.length).toBeGreaterThan(0)
  expect(model.sliders.length).toBeGreaterThan(0)

  for (const slider of model.sliders) {
    expect(slider.max).toBeGreaterThan(slider.min)
    expect(slider.step).toBeGreaterThan(0)
    expect(slider.defaultValue).toBeGreaterThanOrEqual(slider.min)
    expect(slider.defaultValue).toBeLessThanOrEqual(slider.max)
    expect(slider.impacts.length).toBeGreaterThan(0)
    for (const impact of slider.impacts) {
      if (impact.rowIndex !== undefined) {
        expect(impact.rowIndex).toBeGreaterThanOrEqual(0)
        expect(impact.rowIndex).toBeLessThan(model.rowStrategies.length)
      }
      if (impact.colIndex !== undefined) {
        expect(impact.colIndex).toBeGreaterThanOrEqual(0)
        expect(impact.colIndex).toBeLessThan(model.colStrategies.length)
      }
      expect(
        impact.rowDeltaPerUnit !== undefined || impact.colDeltaPerUnit !== undefined,
      ).toBe(true)
    }
  }
}

describe('mockScenarios catalog and cloning', () => {
  it('provides 3 executive scenarios and 6 classic templates with valid structures', () => {
    expect(EXECUTIVE_SCENARIOS.map((s) => s.id)).toEqual([
      'vendor-lock-in',
      'ma-war',
      'geopolitical-ceasefire',
    ])
    expect(CLASSIC_TEMPLATES.map((s) => s.id)).toEqual([
      'prisoners-dilemma',
      'chicken',
      'stag-hunt',
      'battle-of-sexes',
      'matching-pennies',
      'pascals-wager',
    ])
    expect(ALL_SCENARIOS).toHaveLength(9)
    expect(DEFAULT_SCENARIO_ID).toBe('vendor-lock-in')

    for (const scenario of EXECUTIVE_SCENARIOS) {
      expect(scenario.isClassicTemplate).toBe(false)
      expect(scenario.sliders).toHaveLength(3)
      expect(scenario.levers).toHaveLength(4)
      assertValidGameModel(scenario)
    }

    for (const template of CLASSIC_TEMPLATES) {
      expect(template.isClassicTemplate).toBe(true)
      expect(template.sliders.length).toBeGreaterThanOrEqual(1)
      expect(template.levers.length).toBeGreaterThanOrEqual(2)
      assertValidGameModel(template)
    }
  })

  it('deep-clones GameModels without mutating original templates', () => {
    const original = EXECUTIVE_SCENARIOS[0]
    const cloned = cloneGameModel(original)

    cloned.title = 'Mutated Title'
    cloned.rowPlayer.name = 'Mutated Buyer'
    cloned.payoffs[0][0].rowPayoff = 999
    if (cloned.payoffs[0][0].rowRange) {
      cloned.payoffs[0][0].rowRange.min = -999
    }
    cloned.sliders[0].impacts[0].colDeltaPerUnit = 99
    cloned.levers[0].title = 'Mutated Lever'
    cloned.vetoPlayers[0].name = 'Mutated Veto'
    cloned.credibilityNotes.push('Extra note')

    expect(original.title).toBe('Exclusive Supply Deal: Vendor Lock-In Crisis')
    expect(original.rowPlayer.name).toBe('Your Company (Buyer)')
    expect(original.payoffs[0][0].rowPayoff).toBe(-35)
    expect(original.payoffs[0][0].rowRange?.min).toBe(-52)
    expect(original.sliders[0].impacts[0].colDeltaPerUnit).toBe(2.2)
    expect(original.levers[0].title).not.toBe('Mutated Lever')
    expect(original.vetoPlayers[0].name).not.toBe('Mutated Veto')
    expect(original.credibilityNotes).not.toContain('Extra note')

    const fetched = getScenarioById('vendor-lock-in')
    expect(fetched).toBeDefined()
    expect(fetched).not.toBe(original)
    expect(createDefaultGameModel().id).toBe(DEFAULT_SCENARIO_ID)
    expect(getScenarioById('non-existent')).toBeUndefined()
  })

  it('models geopolitical ceasefire slider so higher verification breaks mutual attrition trap', () => {
    const geo = getScenarioById('geopolitical-ceasefire')
    expect(geo).toBeDefined()
    if (!geo) return

    // At baseline, Adversary strictly prefers Rearm & Defect (c1) against Verified Phased Ceasefire (r0)
    expect(geo.payoffs[0][1].colPayoff).toBeGreaterThan(geo.payoffs[0][0].colPayoff)

    // Apply Third-Party Verification slider at 85% (delta = +60 from default 25%)
    const slider = geo.sliders.find((s) => s.id === 'verification-enforcement-credibility')
    expect(slider).toBeDefined()
    if (!slider) return

    const delta = 85 - slider.defaultValue
    const adjusted = geo.payoffs.map((row) => row.map((cell) => ({ ...cell })))
    for (const impact of slider.impacts) {
      const r = impact.rowIndex ?? 0
      const c = impact.colIndex ?? 0
      adjusted[r][c].rowPayoff += (impact.rowDeltaPerUnit ?? 0) * delta
      adjusted[r][c].colPayoff += (impact.colDeltaPerUnit ?? 0) * delta
    }

    // With strong verification, (Verified Phased Ceasefire, Honor Phased Milestones) becomes mutually best response
    expect(adjusted[0][0].colPayoff).toBeGreaterThan(adjusted[0][1].colPayoff)
    expect(adjusted[0][0].rowPayoff).toBeGreaterThan(adjusted[1][0].rowPayoff)
  })
})

describe('aiStrategist mock services', () => {
  it('exposes starter intake prompts and default AI config', () => {
    expect(SAMPLE_INTAKE_PROMPTS).toHaveLength(3)
    expect(DEFAULT_AI_CONFIG.provider).toMatch(/^(openai|anthropic|gemini)$/)
    expect(DEFAULT_AI_CONFIG.mode).toMatch(/^(mock|live)$/)
  })

  it('generates all 5 required PRD dimensions and adapts to scenario domain', async () => {
    const vendorQuestions = await generateIntakeQuestions(
      'Our sole-source supplier wants a 35% price hike before our factory shuts down.',
      MOCK_AI_CONFIG,
    )
    const maQuestions = await generateIntakeQuestions(
      'We are launching a hostile tender offer while an activist hedge fund pressures the target board.',
      MOCK_AI_CONFIG,
    )
    const geoQuestions = await generateIntakeQuestions(
      'Negotiating a phased ceasefire treaty with neutral verification monitors and sanctions relief.',
      MOCK_AI_CONFIG,
    )

    const expectedDimensions = [
      'veto-players',
      'incentives',
      'batna',
      'credibility',
      'time-horizon',
    ]

    expect(vendorQuestions.map((q) => q.dimension)).toEqual(expectedDimensions)
    expect(maQuestions.map((q) => q.dimension)).toEqual(expectedDimensions)
    expect(geoQuestions.map((q) => q.dimension)).toEqual(expectedDimensions)

    // Verify domain adaptation across prompts
    expect(vendorQuestions[0].prompt.toLowerCase()).toContain('supply')
    expect(maQuestions[0].prompt.toLowerCase()).toContain('antitrust')
    expect(geoQuestions[0].prompt.toLowerCase()).toContain('guarantor')
  })

  it('synthesizes a tailored GameModel from user intake answers including veto players, BATNA, and horizon', async () => {
    const rawScenario =
      'Renegotiating a strategic cloud infrastructure contract with a dominant provider ahead of Q4 launch.'
    const questions = await generateIntakeQuestions(rawScenario, MOCK_AI_CONFIG)

    const repeatedModel = await generateGameModelFromIntake(
      rawScenario,
      questions,
      {
        [questions[0].id]: 'Our Chief Information Security Officer, Board Audit Committee',
        [questions[1].id]: 'We need zero downtime; they want flagship enterprise case study optics',
        [questions[2].id]:
          'Multi-cloud migration takes 12 weeks ($1.5M) vs. their need to hit Q4 enterprise ARR quota',
        [questions[3].id]: 'Funded multi-cloud proof-of-concept already running in staging',
        [questions[4].id]: 'Repeated multi-year relationship with annual capacity renewals',
      },
      MOCK_AI_CONFIG,
    )

    assertValidGameModel(repeatedModel)
    expect(repeatedModel.isClassicTemplate).toBe(false)
    expect(repeatedModel.timeHorizon).toBe('repeated')
    expect(
      repeatedModel.vetoPlayers.some((v) => v.name.includes('Chief Information Security Officer')),
    ).toBe(true)
    expect(repeatedModel.rowPlayer.batna).toContain('Multi-cloud migration')
    expect(repeatedModel.colPlayer.batna).toContain('Q4 enterprise ARR quota')
    expect(
      repeatedModel.credibilityNotes.some((n) => n.includes('Funded multi-cloud proof-of-concept')),
    ).toBe(true)

    const oneShotModel = await generateGameModelFromIntake(
      'Final one-time divestiture of a legacy business unit to a private equity buyer.',
      questions,
      {
        'veto-players': 'Antitrust regulator',
        'incentives': 'Clean closing certainty and cash proceeds',
        batna: 'Keep operating internally for steady cash flow',
        credibility: 'Signed competing LOI from strategic buyer',
        'time-horizon': 'Strictly one-shot final exit with no future dealings',
      },
      MOCK_AI_CONFIG,
    )

    assertValidGameModel(oneShotModel)
    expect(oneShotModel.timeHorizon).toBe('one-shot')
  })

  it('simulates sharp counterpart Red-Team pushback grounded in model and solver results', async () => {
    const model = createDefaultGameModel()
    const solverResult: SolverResult = {
      pureEquilibria: [
        { row: 0, col: 1 },
        { row: 2, col: 0 },
      ],
      rowBestResponses: [
        [false, true],
        [false, false],
        [true, false],
      ],
      colBestResponses: [
        [false, true],
        [false, true],
        [true, false],
      ],
      dominanceSteps: [],
      mixedEquilibrium: null,
      paretoOptimal: [
        { row: 0, col: 1 },
        { row: 1, col: 1 },
        { row: 2, col: 0 },
      ],
      robustness: {
        rowMinimax: {
          strategyIndex: 2,
          strategyLabel: 'Concede Full 3-Year Exclusivity',
          guaranteedPayoff: -10,
          worstCaseCell: { row: 2, col: 0 },
        },
        colMinimax: {
          strategyIndex: 1,
          strategyLabel: 'Accept Indexed Multi-Year Terms',
          guaranteedPayoff: 16,
          worstCaseCell: { row: 0, col: 1 },
        },
        recommendedRowIndex: 1,
        recommendedRowLabel: 'Sign Short-Term Bridge + Escrow',
        recommendedRationale: 'Balances upside with downside protection.',
        expectedRowValueRange: { min: -22, expected: 18, max: 24 },
        structuralFlags: [],
        tippingPoints: [],
      },
    }

    const history: RedTeamMessage[] = []

    const ultimatumReply = await simulateRedTeamPushback(
      'This is our final offer: drop the hike by Friday or we walk away immediately.',
      model,
      solverResult,
      history,
      MOCK_AI_CONFIG,
    )

    expect(ultimatumReply.role).toBe('counterpart')
    expect(ultimatumReply.content).toContain(model.colPlayer.name)
    expect(ultimatumReply.exposedWeaknesses?.length).toBeGreaterThanOrEqual(2)
    expect(ultimatumReply.counterMove?.trim().length).toBeGreaterThan(10)
    expect(ultimatumReply.recommendedCounter?.trim().length).toBeGreaterThan(10)

    const structuredReply = await simulateRedTeamPushback(
      'We propose a 6-month indexed bridge with milestone escrow and a 70% baseline volume floor.',
      model,
      solverResult,
      [
        {
          id: 'op-1',
          role: 'operator',
          content: 'Initial offer',
          timestamp: new Date().toISOString(),
        },
        ultimatumReply,
      ],
      MOCK_AI_CONFIG,
    )

    expect(structuredReply.role).toBe('counterpart')
    expect(structuredReply.content).not.toBe(ultimatumReply.content)
    expect(structuredReply.exposedWeaknesses?.length).toBeGreaterThanOrEqual(2)
    expect(structuredReply.counterMove).toBeTruthy()
    expect(structuredReply.recommendedCounter).toBeTruthy()
  })
})
