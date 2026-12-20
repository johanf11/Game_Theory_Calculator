import type { FactorId, YaleGameDrill } from '../types/learning.ts'
import type { ConfidenceLevel, PayoffCell } from '../types/strategy.ts'

function makeCell(
  rowPayoff: number,
  colPayoff: number,
  note: string,
  confidence: ConfidenceLevel = 'high',
  spread = 2,
): PayoffCell {
  return {
    rowPayoff,
    colPayoff,
    rowRange: {
      min: rowPayoff - spread,
      max: rowPayoff + spread,
      expected: rowPayoff,
      confidence,
    },
    colRange: {
      min: colPayoff - spread,
      max: colPayoff + spread,
      expected: colPayoff,
      confidence,
    },
    confidence,
    note,
  }
}

export const YALE_GAME_LIBRARY: readonly YaleGameDrill[] = [
  // =========================================================================
  // 1. FOUNDATIONS & DOMINANCE (Lectures 1–3)
  // =========================================================================
  {
    id: 'yale-prisoners-dilemma',
    lectureRef: 'Lectures 1–2',
    category: 'dominance',
    categoryLabel: 'Foundations & Dominance',
    title: "Prisoner's Dilemma (Grade Game)",
    blindTitle: 'The Two-Student Term Paper',
    prompt:
      'You and an anonymous classmate submit one sealed card each: "Alpha" (cooperate) or "Beta" (grab an individual edge). If both pick Alpha, both earn a B+ (3 each). If you pick Beta while they pick Alpha, you earn an A (5) and they drop to a C (0). If both pick Beta, both sink to a B- (1 each). You will never be paired again—which card do you submit?',
    choices: [
      {
        id: 'a',
        label: 'Submit Alpha and trust mutual goodwill',
        description: 'Aim for the mutually superior B+ outcome hoping your partner resists the temptation to grab an A.',
      },
      {
        id: 'b',
        label: 'Submit Beta regardless of what your partner does',
        description: 'Beta delivers a higher grade whether your partner chooses Alpha (A > B+) or Beta (B- > C).',
      },
      {
        id: 'c',
        label: 'Flip a coin between Alpha and Beta',
        description: 'Randomize so your classmate cannot predict your submission.',
      },
    ],
    factorChecklist: ['dominant-strategy'],
    factorExplanations: {
      'dominant-strategy':
        'Applies: Beta strictly dominates Alpha for both players (5 > 3 against Alpha; 1 > 0 against Beta), uniquely dictating rational play.',
      'timing-sequential':
        'Does not apply: Both submissions are simultaneous and sealed, so neither player can react to the other.',
      'repeated-horizon':
        'Does not apply: This is a strictly one-shot anonymous pairing with no future rounds for reciprocity or punishment.',
      'credible-commitment':
        'Does not apply in the baseline rules: No binding contract or penalty mechanism exists to alter payoffs unless you redesign the game.',
      'asymmetric-info':
        'Does not apply: Payoffs and rules are completely symmetric and common knowledge to both players.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Submitting Beta is a strictly dominant strategy, trapping both rational players in the inferior (B-, B-) equilibrium.',
      proof:
        'Check both contingencies: if your partner submits Alpha, Beta gives 5 vs. Alpha’s 3 (5 > 3). If your partner submits Beta, Beta gives 1 vs. Alpha’s 0 (1 > 0). Because Beta beats Alpha in every possible world, rational self-interest eliminates Alpha and forces (Beta, Beta) = (1, 1) even though (Alpha, Alpha) = (3, 3) is strictly better for both.',
    },
    solutionConcept: 'Strict Dominance & Pareto-Inefficient Nash Equilibrium',
    keyLesson:
      'Individual rationality does not automatically produce collective efficiency—never assume good intentions will override a strictly dominant incentive to defect.',
    commonTrap:
      'Confusing what is best for the group (Alpha, Alpha) with what is incentive-compatible for each individual in a one-shot game.',
    executiveAnalogy:
      'Two competing ad platforms or airlines slashing prices simultaneously: every CEO knows industry profits would rise if both held firm, yet each unilaterally profits by undercutting.',
    warRoomModel: {
      id: 'yale-prisoners-dilemma',
      title: "Prisoner's Dilemma (Grade Game)",
      subtitle: 'Yale ECON 159 · Lectures 1–2 · Strict Dominance vs. Collective Welfare',
      summary:
        'Ben Polak’s canonical Grade Game illustrating how strictly dominant individual incentives lock two rational players into a Pareto-inferior equilibrium.',
      archetype: 'prisoners-dilemma',
      archetypeLabel: "Prisoner's Dilemma",
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Student A (You)',
        role: 'Grade-Maximizing Participant',
        batna: 'Submit Beta to guarantee at least B- (1) and avoid the C (0) sucker payoff.',
      },
      colPlayer: {
        id: 'col',
        name: 'Student B (Partner)',
        role: 'Anonymous Counterpart',
        batna: 'Submit Beta to protect downside against unilateral defection.',
      },
      rowStrategies: [
        { id: 'r-alpha', label: 'Submit Alpha (Cooperate)', summary: 'Preserve mutual B+ if partner also cooperates.' },
        { id: 'r-beta', label: 'Submit Beta (Defect)', summary: 'Strictly dominant individual grade boost.' },
      ],
      colStrategies: [
        { id: 'c-alpha', label: 'Submit Alpha (Cooperate)', summary: 'Preserve mutual B+ if you also cooperate.' },
        { id: 'c-beta', label: 'Submit Beta (Defect)', summary: 'Strictly dominant individual grade boost.' },
      ],
      payoffs: [
        [
          makeCell(3, 3, 'Mutual cooperation: both earn B+ (Pareto-optimal, but unstable).', 'high', 0.5),
          makeCell(0, 5, 'Sucker payoff: you earn C while partner grabs an A.', 'high', 0.5),
        ],
        [
          makeCell(5, 0, 'Temptation payoff: you grab an A while partner drops to C.', 'high', 0.5),
          makeCell(1, 1, 'Unique dominant-strategy Nash equilibrium: both settle for B-.', 'high', 0.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-grading-curve',
          name: 'Course Grading Rules (Mechanism Designer)',
          alignedWith: 'external',
          power: 'Controls whether defection penalties or repeated team pairings exist.',
          redLine: 'Cannot rewrite grades retroactively once sealed cards are turned in.',
        },
      ],
      incentives: [
        {
          id: 'inc-pd-row',
          player: 'row',
          label: 'Individual Grade Gain (+2 Temptation)',
          weight: 'primary',
          description: 'Switching from Alpha to Beta yields +2 if partner cooperates and +1 if partner defects.',
        },
        {
          id: 'inc-pd-col',
          player: 'col',
          label: 'Downside Protection Against Sucker Outcome',
          weight: 'primary',
          description: 'Submitting Beta eliminates any risk of receiving the C (0) payoff.',
        },
      ],
      credibilityNotes: [
        'Pre-play verbal promises to play Alpha are non-binding cheap talk in a one-shot game.',
        'Cooperation requires changing the payoffs (penalties/escrow) or extending the horizon (repeated play).',
      ],
      sliders: [
        {
          id: 'defection-penalty',
          label: 'Defection Penalty / Honor-Code Tax',
          description: 'Reduces any player’s payoff from choosing Beta via contractual clawbacks or escrow forfeiture.',
          min: 0,
          max: 4,
          step: 0.5,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'No penalty (0)',
          highLabel: 'Strict clawback (4)',
          impacts: [
            { rowIndex: 1, rowDeltaPerUnit: -1 },
            { colIndex: 1, colDeltaPerUnit: -1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-pd-escrow',
          title: 'Post Mutual Performance Bonds',
          category: 'third-party-guarantor',
          diagnosis: 'Defection yields a +2 gain over cooperation whenever unilateral cheating goes unpunished.',
          action: 'Place a 2.5-point bond into escrow forfeited automatically upon choosing Beta.',
          expectedImpact: 'Eliminates Beta’s dominance and turns (Alpha, Alpha) into the unique Nash equilibrium.',
          anchorMove: 'Propose symmetric clawbacks before either party commits.',
          redLineToAvoid: 'Never rely on an unbonded handshake when the opponent has a strictly dominant defection move.',
        },
        {
          id: 'lever-pd-repeat',
          title: 'Convert One-Shot Deal into Phased Milestones',
          category: 'phased-milestone',
          diagnosis: 'A single simultaneous exchange eliminates any shadow of the future.',
          action: 'Split the project into verifiable weekly deliverables so cheating triggers immediate retaliation.',
          expectedImpact: 'Unlocks reciprocal cooperation without needing external court enforcement.',
        },
      ],
    },
  },

  {
    id: 'yale-guess-two-thirds',
    lectureRef: 'Lectures 2–3',
    category: 'dominance',
    categoryLabel: 'Foundations & Dominance',
    title: 'Guess 2/3 of the Average',
    blindTitle: 'The Room-Wide Pricing Forecast',
    prompt:
      'Every analyst in a large room secretly submits an integer from 1 to 100. The prize goes to whoever comes closest to 2/3 of the average of everyone’s numbers. Assuming every analyst is completely rational—and knows that everyone else is equally rational—what single number survives full strategic elimination?',
    choices: [
      {
        id: 'a',
        label: 'Pick 33 (two-thirds of a random 50 average)',
        description: 'Assume the crowd picks uniformly around 50 and undercut them by one-third.',
      },
      {
        id: 'b',
        label: 'Pick 67 (the top rational boundary)',
        description: 'Stay near the upper limit of what two-thirds of the maximum average could ever be.',
      },
      {
        id: 'c',
        label: 'Pick 1 (the bottom of the scale)',
        description: 'Eliminate dominated ranges step by step until only the lowest allowed integer survives.',
      },
    ],
    factorChecklist: ['dominant-strategy'],
    factorExplanations: {
      'dominant-strategy':
        'Applies: Numbers above 67 are strictly dominated; once deleted, numbers above 44 are dominated, iteratively collapsing all the way to 1 (IESDS).',
      'timing-sequential':
        'Does not apply: Everyone submits their number simultaneously in a sealed round.',
      'repeated-horizon':
        'Does not apply: The theoretical equilibrium is derived in a one-shot game (though repeated rounds accelerate human convergence toward 1).',
      'credible-commitment':
        'Does not apply: No single player can force the crowd’s average via commitment in a large simultaneous room.',
      'asymmetric-info':
        'Does not apply: The rules and bounds (1–100) are common knowledge; the nuance is common knowledge of rationality.',
    },
    idealAnswer: {
      choiceId: 'c',
      summary: 'Iterated Elimination of Strictly Dominated Strategies (IESDS) eliminates every number above 1 under common knowledge of rationality.',
      proof:
        'Even if everyone else guessed 100, 2/3 of the average cannot exceed 66.7, so any guess from 68 to 100 is strictly dominated by 67. Knowing everyone eliminates 68–100, the average cannot exceed 67, making guesses above 44.7 strictly dominated. Repeating this logic infinitely shrinks the upper bound (67 → 45 → 30 → 20 → ... → 1), leaving 1 as the unique Nash equilibrium.',
    },
    solutionConcept: 'Iterated Elimination of Strictly Dominated Strategies (IESDS)',
    keyLesson:
      'Rationality is only half the battle—winning requires accurately judging how many layers deep your counterparties actually reason (common knowledge vs. level-k behavior).',
    commonTrap:
      'Playing the theoretical equilibrium (1) in a room of first-time human players! In Ben Polak’s live Yale classroom, first-round winners usually guess ~22–33 because real crowds stop after 1–2 steps of reasoning.',
    executiveAnalogy:
      'Keynesian financial bubbles and competitive RFP bidding: pricing an asset requires anticipating the market’s average expectation of what the market expects, not just intrinsic value.',
    warRoomModel: {
      id: 'yale-guess-two-thirds',
      title: 'Guess 2/3 of the Average',
      subtitle: 'Yale ECON 159 · Lectures 2–3 · 3-Tier IESDS Strategic Reduction',
      summary:
        'A 3-tier normal-form abstraction of the p-Beauty Contest where High bids are strictly dominated in Round 1 and Mid bids are strictly dominated in Round 2, leaving Low as the unique IESDS survivor.',
      archetype: 'custom',
      archetypeLabel: 'Iterated Strict Dominance (IESDS)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Your Desk',
        role: 'Quantitative Strategist',
        batna: 'Bid Low (1–33) to remain immune against fully rational counterparties.',
      },
      colPlayer: {
        id: 'col',
        name: 'Market Field',
        role: 'Competing Analysts',
        batna: 'Eliminate dominated high tiers in successive reasoning steps.',
      },
      rowStrategies: [
        { id: 'r-high', label: 'Bid High (68–100)', summary: 'Strictly dominated regardless of crowd average.' },
        { id: 'r-mid', label: 'Bid Mid (34–67)', summary: 'Beats naive crowds, but loses once High is eliminated.' },
        { id: 'r-low', label: 'Bid Low (1–33)', summary: 'Unique survivor of iterated strict dominance.' },
      ],
      colStrategies: [
        { id: 'c-high', label: 'Field Bids High (68–100)', summary: 'Naive unanchored crowd.' },
        { id: 'c-mid', label: 'Field Bids Mid (34–67)', summary: 'Level-1 rational crowd.' },
        { id: 'c-low', label: 'Field Bids Low (1–33)', summary: 'Full-equilibrium rational crowd.' },
      ],
      payoffs: [
        [
          makeCell(1, 1, 'Both overbid above 67—strictly beaten by dropping to Mid.', 'high', 1),
          makeCell(0, 6, 'Your High bid misses badly while Field’s Mid bid lands near 2/3.', 'high', 1),
          makeCell(-2, 4, 'Severe overshoot against a disciplined Low field.', 'high', 1),
        ],
        [
          makeCell(6, 0, 'Sweet spot against naive crowds: Mid hits ~2/3 of a High field.', 'medium', 1.5),
          makeCell(4, 4, 'Level-1 tie: both underbid High, but Low now undercuts both.', 'high', 1),
          makeCell(2, 8, 'Out-reasoned: Field goes one layer deeper and wins the pot.', 'high', 1),
        ],
        [
          makeCell(4, -2, 'Over-thought a naive crowd: still beats High, but Mid would have won.', 'medium', 1.5),
          makeCell(8, 2, 'Optimal depth: Low hits 2/3 of a Mid-tier crowd.', 'high', 1),
          makeCell(7, 7, 'Unique IESDS & Nash equilibrium: fully rational convergence.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-level-k',
          name: 'Bounded-Rationality Crowd Participants',
          alignedWith: 'external',
          power: 'If enough participants stop at Level-1 reasoning, the real winning target stays above equilibrium.',
          redLine: 'Do not assume infinite-depth rationality without verifying counterparty sophistication.',
        },
      ],
      incentives: [
        {
          id: 'inc-23-row',
          player: 'row',
          label: 'Precision Proximity to 2/3 Average',
          weight: 'primary',
          description: 'Being too clever (guessing 1 against novices) forfeits the prize just like guessing too high.',
        },
        {
          id: 'inc-23-col',
          player: 'col',
          label: 'Peer Elimination Pressure',
          weight: 'primary',
          description: 'Each round of public education pushes the field’s average steadily downward.',
        },
      ],
      credibilityNotes: [
        'Round 1 of IESDS strictly eliminates High (Mid beats High in every column).',
        'Round 2 of IESDS strictly eliminates Mid (Low beats Mid once High is gone).',
      ],
      sliders: [
        {
          id: 'naive-crowd-share',
          label: 'Level-1 Crowd Bonus (Bounded Rationality)',
          description: 'Simulates real-world rooms where naive participants inflate the average, rewarding Mid over Low.',
          min: 0,
          max: 8,
          step: 1,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Pure Rationality (0)',
          highLabel: 'First-Time Crowd (+8)',
          impacts: [
            { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 1, colDeltaPerUnit: 1 },
            { rowIndex: 1, colIndex: 2, rowDeltaPerUnit: 1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-23-calibrate',
          title: 'Calibrate Reasoning Depth to Counterparty Sophistication',
          category: 'framing',
          diagnosis: 'Assuming infinite IESDS depth backfires when opponents reason only 1–2 steps ahead.',
          action: 'Audit counterparty experience (first-time vs. veteran desks) before choosing Level-2 vs. full equilibrium.',
          expectedImpact: 'Captures winning accuracy in live markets while avoiding naive dominated moves.',
        },
        {
          id: 'lever-23-prune',
          title: 'Eliminate Strictly Dominated Options First',
          category: 'downside-protection',
          diagnosis: 'Stressful multi-party forecasts tempt teams into unanchored extreme bids.',
          action: 'Hard-cap bids below the first-order dominance frontier (67) as an inviolable risk guardrail.',
          expectedImpact: 'Guarantees you never play a strictly dominated move regardless of crowd behavior.',
        },
      ],
    },
  },

  {
    id: 'yale-hotelling-median-voter',
    lectureRef: 'Lecture 3',
    category: 'dominance',
    categoryLabel: 'Foundations & Dominance',
    title: 'Hotelling Voting Game / Median-Voter Theorem',
    blindTitle: 'Two Candidates on a One-Street Town',
    prompt:
      'Two political candidates simultaneously announce a single policy position from 1 (far left) to 10 (far right). Voters are spread evenly along the street, every voter votes for the closer candidate (splitting ties 50/50), and both candidates care only about maximizing their vote share. Where should you plant your platform?',
    choices: [
      {
        id: 'a',
        label: 'Plant firmly at the exact center (the median voter)',
        description: 'Moving to the middle captures the widest slice of voters regardless of where the rival camps.',
      },
      {
        id: 'b',
        label: 'Stake out position 3 to energize one half of the street',
        description: 'Differentiate clearly from your rival so voters have a sharp ideological contrast.',
      },
      {
        id: 'c',
        label: 'Pick position 1 or 10 to lock down the edge',
        description: 'Guarantee you are never flanked from behind on your chosen wing.',
      },
    ],
    factorChecklist: ['dominant-strategy'],
    factorExplanations: {
      'dominant-strategy':
        'Applies: Extreme positions are weakly dominated by stepping inward; iterated weak dominance pushes both candidates directly to the median.',
      'timing-sequential':
        'Does not apply: Both candidates announce platforms simultaneously (and in 2-player spatial competition, the median remains unbeatable even sequentially).',
      'repeated-horizon':
        'Does not apply: This is a single-election vote-maximization game.',
      'credible-commitment':
        'Does not apply in the baseline: Candidates are assumed able to locate anywhere along the spectrum without third-party primaries.',
      'asymmetric-info':
        'Does not apply: Voter distribution along the street is completely known to both candidates.',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'Both candidates converge to the median voter—the unique equilibrium after eliminating weakly dominated extreme positions.',
      proof:
        'Any position away from the median leaves more than 50% of voters on the far side, allowing an opponent to step just inside you and capture a strict majority. Stepping inward weakly dominates staying at the edges; eliminating edges repeatedly leaves only the median (50/50 split) as the unique Nash equilibrium.',
    },
    solutionConcept: 'Weak Dominance & Median-Voter Convergence (Hotelling’s Law)',
    keyLesson:
      'In head-to-head two-party contests with uniform customers, minimum differentiation beats sharp differentiation—which is why competing gas stations, pharmacies, and centrist platforms cluster side-by-side.',
    commonTrap:
      'Assuming competing brands or candidates naturally spread out to serve everyone efficiently; spreading out is socially optimal (lower travel/ideological distance), but individually unstable.',
    executiveAnalogy:
      'Two competing big-box retailers or streaming bundles converging on nearly identical mid-market feature sets until a third entrant or base-turnout constraint breaks the center.',
    warRoomModel: {
      id: 'yale-hotelling-median-voter',
      title: 'Hotelling Voting Game / Median-Voter Theorem',
      subtitle: 'Yale ECON 159 · Lecture 3 · Spatial Convergence & Weak Dominance',
      summary:
        'Two-candidate spatial competition across Left, Center (Median), and Right platforms showing how moving to the median strictly dominates staking out either flank.',
      archetype: 'custom',
      archetypeLabel: 'Spatial Dominance (Hotelling)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Candidate A (You)',
        role: 'Vote-Maximizing Campaign',
        batna: 'Locate at the median to guarantee at least 50% of the electorate.',
      },
      colPlayer: {
        id: 'col',
        name: 'Candidate B (Rival)',
        role: 'Competing Campaign',
        batna: 'Locate at the median to prevent being flanked out of a majority.',
      },
      rowStrategies: [
        { id: 'r-left', label: 'Platform Left (Pos 2)', summary: 'Cedes center-right majority if rival moves inward.' },
        { id: 'r-center', label: 'Platform Center (Median)', summary: 'Captures strict majority against any non-median rival.' },
        { id: 'r-right', label: 'Platform Right (Pos 8)', summary: 'Cedes center-left majority if rival moves inward.' },
      ],
      colStrategies: [
        { id: 'c-left', label: 'Platform Left (Pos 2)', summary: 'Cedes center-right majority.' },
        { id: 'c-center', label: 'Platform Center (Median)', summary: 'Matches median for 50/50 split.' },
        { id: 'c-right', label: 'Platform Right (Pos 8)', summary: 'Cedes center-left majority.' },
      ],
      payoffs: [
        [
          makeCell(50, 50, 'Tied on the left flank—vulnerable to either rival stepping right.', 'high', 2),
          makeCell(35, 65, 'Flanked: Center rival captures all centrists and right voters (65%).', 'high', 2),
          makeCell(50, 50, 'Socially ideal spread, but individually unstable.', 'high', 2),
        ],
        [
          makeCell(65, 35, 'Landslide win: Median captures center and right wings.', 'high', 2),
          makeCell(50, 50, 'Unique Median-Voter Nash equilibrium: both cluster at the center.', 'high', 2),
          makeCell(65, 35, 'Landslide win: Median captures center and left wings.', 'high', 2),
        ],
        [
          makeCell(50, 50, 'Socially ideal spread, but either side wins by moving inward.', 'high', 2),
          makeCell(35, 65, 'Flanked: Center rival captures all centrists and left voters (65%).', 'high', 2),
          makeCell(50, 50, 'Tied on the right flank—vulnerable to stepping inward.', 'high', 2),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-primary-base',
          name: 'Partisan Primary Voters / Third-Party Entrant',
          alignedWith: 'external',
          power: 'Can punish centrists via abstention or flank entry, breaking pure median convergence.',
          redLine: 'Abandoning core voters triggers turnout collapse if base alienation is high.',
        },
      ],
      incentives: [
        {
          id: 'inc-hot-row',
          player: 'row',
          label: 'Majority Vote Share (>50%)',
          weight: 'primary',
          description: 'Winning requires capturing the median voter whenever turnout is universal.',
        },
        {
          id: 'inc-hot-col',
          player: 'col',
          label: 'Flank Protection',
          weight: 'primary',
          description: 'Any unilateral move away from the median hands a 65% landslide to the opponent.',
        },
      ],
      credibilityNotes: [
        'Center strictly dominates both Left and Right in this 3-point spatial discretization.',
        'Use the Base Alienation slider to observe when ideological abstention breaks the Median-Voter Theorem.',
      ],
      sliders: [
        {
          id: 'base-abstention',
          label: 'Core Base Turnout Penalty for Centrism',
          description: 'Simulates alienated wing voters staying home if a candidate moves to the exact center.',
          min: 0,
          max: 25,
          step: 5,
          defaultValue: 0,
          unit: '%',
          lowLabel: 'Universal Turnout (0%)',
          highLabel: 'Heavy Base Abstention (25%)',
          impacts: [
            { rowIndex: 1, rowDeltaPerUnit: -1 },
            { colIndex: 1, colDeltaPerUnit: -1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-hot-median',
          title: 'Anchor Product Positioning on the Swing Segment',
          category: 'framing',
          diagnosis: 'Over-indexing on vocal niche edges hands the broad market majority to a centrist competitor.',
          action: 'Map customer distribution first and lock down the median buyer’s core requirements.',
          expectedImpact: 'Secures majority share and forces rivals into lower-volume flanks.',
        },
        {
          id: 'lever-hot-differentiate',
          title: 'Introduce a Second Value Dimension to Escape Commodity Clustering',
          category: 'conditional-concession',
          diagnosis: '1-dimensional Hotelling competition squeezes margins as rivals look identical at the center.',
          action: 'Add an orthogonal dimension (service SLA, ecosystem integration) to soften head-on substitution.',
          expectedImpact: 'Restores pricing power without surrendering the median customer.',
        },
      ],
    },
  },

  // =========================================================================
  // 2. BEST RESPONSES, COORDINATION & NASH EQUILIBRIUM (Lectures 4–8)
  // =========================================================================
  {
    id: 'yale-battle-of-sexes',
    lectureRef: 'Lecture 4',
    category: 'nash',
    categoryLabel: 'Best Responses & Nash',
    title: 'Battle of the Sexes',
    blindTitle: 'Two Standards, One Launch Date',
    prompt:
      'Two hardware partners must simultaneously pick either Protocol A or Protocol B for an industry launch. If they mismatch, the ecosystem collapses (0 each). Both gain strongly from matching, but Partner 1 prefers Protocol A (3 vs. 2) while Partner 2 prefers Protocol B (3 vs. 2). Neither has a dominant strategy—what is the core strategic reality?',
    choices: [
      {
        id: 'a',
        label: 'Always pick your favorite protocol—it is strictly dominant',
        description: 'Insist on your preferred format because your counterpart will inevitably cave.',
      },
      {
        id: 'b',
        label: 'There are two stable coordinated outcomes; winning requires credible pre-commitment or a shared focal point',
        description: 'Both (A, A) and (B, B) are Nash equilibria, so matching your rival’s move—or credibly locking in yours first—is what matters.',
      },
      {
        id: 'c',
        label: 'Mismatching is the unique equilibrium because interests conflict',
        description: 'Because preferences differ, no mutual agreement can remain stable.',
      },
    ],
    factorChecklist: ['credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Neither player has a dominant strategy—your best response is A if they pick A, and B if they pick B.',
      'timing-sequential':
        'Does not apply in the baseline: Both choose simultaneously (though turning it sequential via a first-mover announcement dramatically shifts leverage).',
      'repeated-horizon':
        'Does not apply: Single launch event; repeated launches would allow alternating protocols.',
      'credible-commitment':
        'Applies: With two competing Nash equilibria (A, A) and (B, B), credible commitment (sunk tooling, public pre-announcement) breaks symmetry in your favor.',
      'asymmetric-info':
        'Does not apply: Both partners know each other’s preferred standard and mismatch cost.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Battle of the Sexes has two pure Nash equilibria—(A, A) and (B, B)—plus a risky mixed equilibrium; coordination beats stubbornness, and credible commitment selects your preferred equilibrium.',
      proof:
        'Check best responses: against Protocol A, Partner 2 gets 2 from A vs. 0 from B, so (A, A) is a Nash equilibrium. Against Protocol B, Partner 1 gets 2 from B vs. 0 from A, so (B, B) is also a Nash equilibrium. In a symmetric mixed equilibrium (p = 3/5 on favorite), both players suffer a 48% probability of costly (0, 0) mismatch.',
    },
    solutionConcept: 'Multiple Pure Nash Equilibria & Coordination with Distributional Conflict',
    keyLesson:
      'When both parties want to agree more than they want their favorite terms, equilibrium selection—through focal points, norms, or credible first moves—determines who captures the surplus.',
    commonTrap:
      'Treating a coordination game like a zero-sum tug-of-war: if both sides dig in without coordinating, both crash into (0, 0) incompatibility.',
    executiveAnalogy:
      'Blu-ray vs. HD-DVD, EV charging plugs (NACS vs. CCS), or scheduling an M&A closing date: incompatible standards destroy market value for everyone.',
    warRoomModel: {
      id: 'yale-battle-of-sexes',
      title: 'Battle of the Sexes',
      subtitle: 'Yale ECON 159 · Lecture 4 · Coordination with Asymmetric Preferences',
      summary:
        'Classic coordination game with two pure Nash equilibria and one inefficient mixed equilibrium, illustrating why focal points and pre-commitment decide standard wars.',
      archetype: 'battle-of-sexes',
      archetypeLabel: 'Battle of the Sexes',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Partner 1 (You)',
        role: 'Hardware OEM Championing Protocol A',
        batna: 'Accept Protocol B (2) rather than trigger ecosystem fragmentation (0).',
      },
      colPlayer: {
        id: 'col',
        name: 'Partner 2 (Counterpart)',
        role: 'Ecosystem Rival Championing Protocol B',
        batna: 'Accept Protocol A (2) rather than suffer incompatible hardware launch (0).',
      },
      rowStrategies: [
        { id: 'r-a', label: 'Build Protocol A', summary: 'Preferred standard if counterpart coordinates.' },
        { id: 'r-b', label: 'Build Protocol B', summary: 'Concede standard preference to ensure compatibility.' },
      ],
      colStrategies: [
        { id: 'c-a', label: 'Build Protocol A', summary: 'Concede to Partner 1’s standard for compatibility.' },
        { id: 'c-b', label: 'Build Protocol B', summary: 'Preferred standard if Partner 1 coordinates.' },
      ],
      payoffs: [
        [
          makeCell(3, 2, 'Pure Nash equilibrium #1: unified ecosystem on Partner 1’s preferred standard.', 'high', 0.5),
          makeCell(0, 0, 'Format war collision: incompatible devices stall adoption.', 'high', 0.5),
        ],
        [
          makeCell(0, 0, 'Reverse mismatch: both conceded simultaneously and missed each other!', 'high', 0.5),
          makeCell(2, 3, 'Pure Nash equilibrium #2: unified ecosystem on Partner 2’s preferred standard.', 'high', 0.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-app-devs',
          name: 'Third-Party Developers & Retailers',
          alignedWith: 'external',
          power: 'Refuse to invest inventory if hardware standards fragment into a format war.',
          redLine: 'Demand a single interoperable spec before launch quarter.',
        },
      ],
      incentives: [
        {
          id: 'inc-bos-row',
          player: 'row',
          label: 'Compatibility Survival (+2) + Home-Spec Edge (+1)',
          weight: 'primary',
          description: 'Coordinating matters twice as much as winning the specific protocol.',
        },
        {
          id: 'inc-bos-col',
          player: 'col',
          label: 'Compatibility Survival (+2) + Home-Spec Edge (+1)',
          weight: 'primary',
          description: 'Strongly prefers matching on either standard over a 0-payoff format war.',
        },
      ],
      credibilityNotes: [
        'Neither player has a dominant strategy; cheap talk helps only if both agree on a single focal point.',
        'Irreversible factory tooling for Protocol A converts the game to sequential move and selects (A, A).',
      ],
      sliders: [
        {
          id: 'protocol-a-rebate',
          label: 'Royalty Rebate to Partner 2 on Protocol A',
          description: 'Offers Partner 2 licensing concessions if both standardize on Protocol A.',
          min: 0,
          max: 2,
          step: 0.5,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'No rebate (0)',
          highLabel: 'Generous license (+2)',
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -0.25, colDeltaPerUnit: 1 }],
        },
      ],
      levers: [
        {
          id: 'lever-bos-commit',
          title: 'Pre-Commit Publicly via Anchor Customer Sign-Off',
          category: 'framing',
          diagnosis: 'Simultaneous ambiguity invites a destructive mixed-strategy collision.',
          action: 'Lock in a major distributor on Protocol A publicly before Partner 2 freezes hardware.',
          expectedImpact: 'Makes Protocol A the unmistakable focal equilibrium without price war.',
        },
        {
          id: 'lever-bos-sidepay',
          title: 'Offer Royalty Sharing to Sweeten Your Standard',
          category: 'side-payment',
          diagnosis: 'Partner 2 resists Protocol A solely because of the 1-point distributional gap.',
          action: 'Grant royalty-free cross-licensing on Protocol A to equalize Partner 2’s payoff.',
          expectedImpact: 'Eliminates distributional friction and secures fast adoption on Protocol A.',
        },
      ],
    },
  },

  {
    id: 'yale-bank-run',
    lectureRef: 'Lectures 5–6',
    category: 'nash',
    categoryLabel: 'Best Responses & Nash',
    title: 'Investor Coordination / Bank Run Game',
    blindTitle: 'Two Depositors at an Illiquid Vault',
    prompt:
      'You and another depositor each hold $100 in a sound bank whose long-term loans return $120 each if both wait until maturity. If you withdraw early while the other waits, you get $100 and forced asset sales leave the patient depositor with only $60. If both rush to withdraw early, fire-sale liquidation yields $75 each. What explains why healthy banks still suffer runs?',
    choices: [
      {
        id: 'a',
        label: 'Waiting is strictly dominant because $120 beats every other payoff',
        description: 'Rational depositors will always stay invested because the bank is fundamentally solvent.',
      },
      {
        id: 'b',
        label: 'Both (Wait, Wait) and (Run, Run) are self-fulfilling equilibria—panic becomes rational if you expect the other to run',
        description: 'If the other depositor withdraws, withdrawing yields $75 vs. $60 for waiting, making fear self-validating.',
      },
      {
        id: 'c',
        label: 'Running is strictly dominant regardless of what the other depositor does',
        description: 'Liquidity today always outweighs waiting for maturity.',
      },
    ],
    factorChecklist: ['credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Waiting is best if the other waits (120 > 100), but running is best if the other runs (75 > 60).',
      'timing-sequential':
        'Does not apply in the simultaneous withdrawal model: Both decide simultaneously without knowing if the other is already in line.',
      'repeated-horizon':
        'Does not apply: Once a bank is liquidated in a run, the relationship terminates immediately.',
      'credible-commitment':
        'Applies: Eliminating the bad (Run, Run) equilibrium requires an external credible commitment—like FDIC deposit insurance or a lender of last resort—that removes the downside of waiting.',
      'asymmetric-info':
        'Does not apply in the pure Diamond-Dybvig coordination core: Even when BOTH depositors know the bank is 100% solvent, panic alone creates a rational run equilibrium.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'The Bank Run game is a Stag Hunt with two pure Nash equilibria: Pareto-efficient (Wait, Wait) and panic-driven (Run, Run).',
      proof:
        'If the other depositor waits, Wait yields 120 > Run’s 100, making (Wait, Wait) a Nash equilibrium. If the other depositor runs, Run yields 75 > Wait’s 60, making (Run, Run) an equally valid Nash equilibrium! The payoff-dominant outcome requires mutual trust; if fear pushes the perceived run probability above 42.9% (15/35), running becomes strictly optimal.',
    },
    solutionConcept: 'Coordination Failure / Stag Hunt & Self-Fulfilling Equilibria',
    keyLesson:
      'Solvency does not guarantee survival when strategic complementarity is present—beliefs about what others will do can manufacture a crisis out of thin air.',
    commonTrap:
      'Assuming a crisis can only happen if fundamentals are broken; in coordination games, a rumor about other investors’ panic is enough to make running individually rational.',
    executiveAnalogy:
      'Silicon Valley Bank (2023), sovereign debt rollovers, or startup layoffs causing top engineers to quit simultaneously because each fears everyone else is updating their résumé.',
    warRoomModel: {
      id: 'yale-bank-run',
      title: 'Investor Coordination / Bank Run Game',
      subtitle: 'Yale ECON 159 · Lectures 5–6 · Diamond-Dybvig Stag Hunt',
      summary:
        'Models how two depositors at a fundamentally solvent bank face two pure Nash equilibria—patient prosperity (120, 120) and destructive panic (75, 75).',
      archetype: 'stag-hunt',
      archetypeLabel: 'Stag Hunt / Coordination Run',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Depositor A (You)',
        role: 'Institutional Treasury Account',
        batna: 'Pull funds immediately to secure $75–$100 if peer panic seems likely.',
      },
      colPlayer: {
        id: 'col',
        name: 'Depositor B (Peer)',
        role: 'Co-Depositor',
        batna: 'Pull funds immediately if worried about being left holding illiquid assets.',
      },
      rowStrategies: [
        { id: 'r-wait', label: 'Wait to Maturity', summary: 'Earns $120 if peer waits, drops to $60 if peer runs.' },
        { id: 'r-run', label: 'Withdraw Early (Run)', summary: 'Risk-dominant safe floor ($75–$100), triggers fire sale.' },
      ],
      colStrategies: [
        { id: 'c-wait', label: 'Wait to Maturity', summary: 'Earns $120 if you wait, drops to $60 if you run.' },
        { id: 'c-run', label: 'Withdraw Early (Run)', summary: 'Protects downside against your withdrawal.' },
      ],
      payoffs: [
        [
          makeCell(120, 120, 'Payoff-dominant Nash equilibrium: bank matures loans cleanly.', 'high', 5),
          makeCell(60, 100, 'Left holding the bag: peer gets full cash while fire sale hits you.', 'high', 5),
        ],
        [
          makeCell(100, 60, 'First to the exit: you escape intact while peer absorbs liquidation loss.', 'high', 5),
          makeCell(75, 75, 'Self-fulfilling Bank Run Nash equilibrium: panic destroys $90 in joint value.', 'high', 5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-central-bank',
          name: 'Deposit Insurer / Central Bank Backstop',
          alignedWith: 'external',
          power: 'Can guarantee patient depositors at least $100, destroying the panic equilibrium without ever paying out.',
          redLine: 'Guarantee must be legally ironclad before panic begins.',
        },
      ],
      incentives: [
        {
          id: 'inc-br-row',
          player: 'row',
          label: 'Maturity Yield (+20) vs. Sucker Loss (-15)',
          weight: 'primary',
          description: 'Staying put pays off only when confidence in co-depositors stays above 57%.',
        },
        {
          id: 'inc-br-col',
          player: 'col',
          label: 'Principal Preservation Under Uncertainty',
          weight: 'primary',
          description: 'Fear of being second in line drives preemptive withdrawals.',
        },
      ],
      credibilityNotes: [
        'Drag the Deposit Insurance slider above $16 to watch the bad (Run, Run) equilibrium vanish completely!',
        'Paradoxically, credible deposit insurance costs the guarantor $0 in equilibrium because nobody runs.',
      ],
      sliders: [
        {
          id: 'deposit-insurance',
          label: 'FDIC / Backstop Protection for Patient Depositors',
          description: 'Tops up the patient depositor’s payoff if a peer runs, eliminating the fear of being left behind.',
          min: 0,
          max: 40,
          step: 5,
          defaultValue: 0,
          unit: '$',
          lowLabel: 'Uninsured ($0)',
          highLabel: 'Full Backstop (+$40)',
          impacts: [
            { rowIndex: 0, colIndex: 1, rowDeltaPerUnit: 1 },
            { rowIndex: 1, colIndex: 0, colDeltaPerUnit: 1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-br-backstop',
          title: 'Establish a Credible Third-Party Backstop',
          category: 'third-party-guarantor',
          diagnosis: 'Depositors run only because Wait ($60) loses to Run ($75) when others panic.',
          action: 'Secure an unconditional liquidity facility guaranteeing patient creditors >$75.',
          expectedImpact: 'Makes Waiting strictly dominant, eliminating the panic equilibrium at zero equilibrium cost.',
        },
        {
          id: 'lever-br-gates',
          title: 'Deploy Notice Windows or Lock-Up Tranches',
          category: 'downside-protection',
          diagnosis: 'First-come-first-served liquidity rewards being first out the door.',
          action: 'Replace instant full redemptions with pro-rata redemption queues or tiered lock-ups.',
          expectedImpact: 'Removes the first-mover advantage of panicking early.',
        },
      ],
    },
  },

  {
    id: 'yale-partnership-effort',
    lectureRef: 'Lecture 6',
    category: 'nash',
    categoryLabel: 'Best Responses & Nash',
    title: 'Partnership Effort Game',
    blindTitle: 'Co-Founders Splitting Joint Revenue',
    prompt:
      'Two 50/50 co-founders simultaneously choose how hard to work (Low, Medium, or High). Effort is synergistic—your work makes your partner’s work more productive—but each founder bears 100% of their own exhaustion cost while capturing only 50% of the extra revenue they generate. Even when both founders want the company to thrive, what happens in equilibrium?',
    choices: [
      {
        id: 'a',
        label: 'Both rationally choose High effort because synergy guarantees maximum revenue',
        description: 'Because effort is complementary, mutual maximum effort is self-enforcing.',
      },
      {
        id: 'b',
        label: 'Equilibrium systematically under-supplies effort relative to the joint optimum',
        description: 'Each partner ignores the 50% revenue spillover they create for the other, stopping short of High effort.',
      },
      {
        id: 'c',
        label: 'One partner works High while the other works Low',
        description: 'Free-riding always produces an asymmetric split.',
      },
    ],
    factorChecklist: ['credible-commitment', 'repeated-horizon'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply for Low vs. Medium: Because efforts are strategic complements, your best response rises with your partner’s effort—yet High is still under-supplied.',
      'timing-sequential':
        'Does not apply in the baseline: Both partners choose effort levels simultaneously.',
      'repeated-horizon':
        'Applies as the practical remedy: Ongoing multi-year collaboration lets partners sustain High effort via reciprocal norms and review cycles.',
      'credible-commitment':
        'Applies: Overcoming the 50% revenue-sharing externality requires performance vesting, milestone bonuses, or an external residual claimant.',
      'asymmetric-info':
        'Does not apply in the baseline: Effort payoffs and costs are known; the distortion comes purely from shared revenue vs. private cost.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Because each partner bears 100% of marginal effort cost but keeps only 50% of marginal revenue, every Nash equilibrium falls strictly below the Pareto-optimal High effort level.',
      proof:
        'In Polak’s partnership payoff u_i = 6(e_1 + e_2) + 2e_1e_2 - 3e_i^2 for e ∈ {1, 2, 3}: against High (3), working Medium (2) yields 30 vs. High’s 27, so (High, High) = (27, 27) unravels! Both Nash equilibria—(Low, Low) = (11, 11) and (Medium, Medium) = (20, 20)—leave substantial surplus on the table.',
    },
    solutionConcept: 'Positive Externalities, Strategic Complementarity & Free-Riding in Teams',
    keyLesson:
      'Equal revenue splits without individual accountability systematically under-motivate teams—even among well-intentioned peers with complementary skills.',
    commonTrap:
      'Assuming a 50/50 equity split aligns incentives completely; mathematically, splitting marginal output 50/50 cuts each founder’s marginal incentive to exert costly effort in half.',
    executiveAnalogy:
      'Joint ventures, law/consulting partnerships, and cross-functional product teams where shared credit leads everyone to stop at "good enough" unless KPIs or bonus pools bridge the gap.',
    warRoomModel: {
      id: 'yale-partnership-effort',
      title: 'Partnership Effort Game',
      subtitle: 'Yale ECON 159 · Lecture 6 · Strategic Complementarity & Under-Provision',
      summary:
        'Two 50/50 partners choose Low, Medium, or High effort under payoff u = 6(e1+e2) + 2e1e2 - 3e^2: strategic complementarity produces two under-effort Nash equilibria while Pareto-optimal (High, High) unravels.',
      archetype: 'stag-hunt',
      archetypeLabel: 'Partnership Effort / Moral Hazard in Teams',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Co-Founder A (You)',
        role: '50% Equity Partner',
        batna: 'Match partner’s effort up to Medium; never unilaterally absorb High burnout cost.',
      },
      colPlayer: {
        id: 'col',
        name: 'Co-Founder B (Partner)',
        role: '50% Equity Partner',
        batna: 'Scale effort down whenever marginal personal cost exceeds 50% of joint revenue gain.',
      },
      rowStrategies: [
        { id: 'r-low', label: 'Low Effort (e=1)', summary: 'Minimal burnout; best response if partner coasts.' },
        { id: 'r-med', label: 'Medium Effort (e=2)', summary: 'Private optimum against Medium or High partner.' },
        { id: 'r-high', label: 'High Effort (e=3)', summary: 'Socially optimal, but privately over-costly without bonus.' },
      ],
      colStrategies: [
        { id: 'c-low', label: 'Low Effort (e=1)', summary: 'Minimal personal cost.' },
        { id: 'c-med', label: 'Medium Effort (e=2)', summary: 'Balanced private optimum.' },
        { id: 'c-high', label: 'High Effort (e=3)', summary: 'Maximum joint output, vulnerable to free-riding.' },
      ],
      payoffs: [
        [
          makeCell(11, 11, 'Low-effort Nash equilibrium: mutual coasting traps team at 11 each.', 'high', 1),
          makeCell(19, 10, 'Free-riding: you coast on partner’s Medium effort.', 'high', 1),
          makeCell(27, 3, 'Severe asymmetry: partner burns out while you capture free spillover.', 'high', 1),
        ],
        [
          makeCell(10, 19, 'Unreciprocated work: your extra effort barely covers cost while partner coasts.', 'high', 1),
          makeCell(20, 20, 'Medium-effort Nash equilibrium: stable, yet far below (27, 27) potential.', 'high', 1),
          makeCell(30, 15, 'Temptation to shade down: Medium beats High (30 > 27) even when partner gives 100%.', 'high', 1),
        ],
        [
          makeCell(3, 27, 'Burnout trap: carrying a coasting partner destroys your net utility.', 'high', 1),
          makeCell(15, 30, 'Partner free-rides on your High push.', 'high', 1),
          makeCell(27, 27, 'Pareto-optimal frontier—unstable because either partner gains +3 by dropping to Medium.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-board-pool',
          name: 'Board / Third-Party Bonus Pool',
          alignedWith: 'external',
          power: 'Can fund budget-breaking performance kickers that pay out only when joint output hits High.',
          redLine: 'Pure internal 50/50 redistribution cannot fix marginal under-provision without a threshold kicker.',
        },
      ],
      incentives: [
        {
          id: 'inc-pe-row',
          player: 'row',
          label: '50% Revenue Share vs. 100% Personal Effort Cost',
          weight: 'primary',
          description: 'Marginal private cost of moving from Medium to High exceeds half the joint revenue gain.',
        },
        {
          id: 'inc-pe-col',
          player: 'col',
          label: 'Strategic Complementarity (2·e1·e2)',
          weight: 'secondary',
          description: 'Partner’s productivity climbs when you invest more, creating both Low and Medium equilibria.',
        },
      ],
      credibilityNotes: [
        'Neither Low nor Medium dominates the other—effort levels are strategic complements.',
        'Drag the Milestone Bonus slider to +4 to see (High, High) lock in as a Nash equilibrium.',
      ],
      sliders: [
        {
          id: 'high-effort-kicker',
          label: 'Milestone Performance Kicker for High Effort',
          description: 'Adds targeted equity vesting / bonus value when a partner hits verifiable High-output milestones.',
          min: 0,
          max: 8,
          step: 1,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Pure 50/50 Split (0)',
          highLabel: 'Milestone Kicker (+8)',
          impacts: [
            { rowIndex: 2, rowDeltaPerUnit: 1 },
            { colIndex: 2, colDeltaPerUnit: 1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-pe-vesting',
          title: 'Tie Equity Vesting to Verifiable Output Milestones',
          category: 'phased-milestone',
          diagnosis: 'Static 50/50 ownership rewards dropping from High to Medium effort (+3 personal gain).',
          action: 'Allocate a 15% performance tranche unlocked strictly upon joint High-output KPIs.',
          expectedImpact: 'Internalizes the positive spillover and turns (High, High) into a stable equilibrium.',
        },
        {
          id: 'lever-pe-clawback',
          title: 'Use a Budget-Breaker (Holmström Team Contract)',
          category: 'third-party-guarantor',
          diagnosis: 'Partners hesitate to punish each other directly.',
          action: 'Route a shared bonus escrow through the board that forfeits to charity/investors if joint target misses.',
          expectedImpact: 'Creates a sharp cliff that makes unilateral shirking unprofitable.',
        },
      ],
    },
  },

  {
    id: 'yale-cournot-bertrand',
    lectureRef: 'Lectures 7–8',
    category: 'nash',
    categoryLabel: 'Best Responses & Nash',
    title: 'Cournot & Bertrand Competition',
    blindTitle: 'Duopoly Quantity vs. Price War',
    prompt:
      'Two identical firms supply a commodity with market demand P = 14 - Q and marginal cost $2. Under capacity-constrained quantity competition (where factories commit output first), both firms earn healthy positive profits. Under unconstrained price competition (where either firm can instantly supply the whole market), prices collapse all the way to $2 (zero economic profit). Why does changing the strategic variable from quantity to price wipe out industry profits?',
    choices: [
      {
        id: 'a',
        label: 'Quantity choices are strategic substitutes that soften rivalry, whereas undercutting price by a penny steals 100% of demand',
        description: 'Limited capacity stops a rival from flooding the whole market, preserving positive margins; pure price competition triggers a race to marginal cost.',
      },
      {
        id: 'b',
        label: 'Price competition yields higher profits because firms can coordinate on the monopoly price',
        description: 'Setting prices directly makes tacit collusion trivial in a one-shot market.',
      },
      {
        id: 'c',
        label: 'Both models always produce the exact same equilibrium profit',
        description: 'Because market demand and marginal cost are identical, profits cannot depend on whether firms set quantity or price.',
      },
    ],
    factorChecklist: ['credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: In Cournot, your optimal output falls as your rival produces more (strategic substitutes); in Bertrand, undercutting is best only above marginal cost.',
      'timing-sequential':
        'Does not apply in the simultaneous benchmark: Both Cournot and Bertrand assume simultaneous moves (sequential quantity becomes Stackelberg).',
      'repeated-horizon':
        'Does not apply in the one-shot benchmark: Repeating Bertrand infinitely can sustain monopoly pricing via Folk Theorem triggers.',
      'credible-commitment':
        'Applies: Pre-committing finite production capacity (Kreps-Scheinkman) acts as a commitment device that prevents Bertrand price wars and restores Cournot profitability.',
      'asymmetric-info':
        'Does not apply: Demand and marginal costs are symmetric and commonly known.',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'Cournot quantity competition yields positive duopoly profits (q* = 4 each, profit = 16 each), whereas unconstrained Bertrand price competition unravels instantaneously to P = MC = 2 (profit = 0).',
      proof:
        'In Cournot with P = 14 - q1 - q2 and MC = 2, Firm 1 maximizes (12 - q1 - q2)q1, yielding best response q1 = (12 - q2)/2. Solving symmetrically gives q1* = q2* = 4, P = 6, profit = 16 each (still below monopoly collusion q = 3 each paying 18). In Bertrand without capacity constraints, any price P > 2 is beaten by P - ε stealing 100% of customers, leaving P = 2 as the unique Nash equilibrium.',
    },
    solutionConcept: 'Cournot Quantity Equilibrium vs. Bertrand Paradox',
    keyLesson:
      'Never compete purely on price with homogeneous goods and spare capacity—constrain capacity, differentiate the product, or build switching costs to escape the Bertrand zero-profit trap.',
    commonTrap:
      'Assuming two competitors are few enough to guarantee comfortable margins; without capacity limits or differentiation, just TWO firms are enough to replicate cutthroat perfect competition.',
    executiveAnalogy:
      'Airlines vs. semiconductors: fab capacity commitments (Cournot) protect chip margins during tight cycles, whereas unbundled commodity SaaS or airfares with empty seats spiral into Bertrand price wars.',
    warRoomModel: {
      id: 'yale-cournot-bertrand',
      title: 'Cournot & Bertrand Competition',
      subtitle: 'Yale ECON 159 · Lectures 7–8 · Exact P = 14 - Q, MC = 2 Duopoly',
      summary:
        'Discrete Cournot duopoly comparing Restrict (q=3), Cournot Equilibrium (q=4), and Market-Flood/Bertrand (q=6) showing positive Cournot margins (16, 16) vs. Bertrand wipeout (0, 0).',
      archetype: 'custom',
      archetypeLabel: 'Cournot Duopoly vs. Bertrand Flood',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Firm 1 (You)',
        role: 'Duopoly Producer (MC = $2)',
        batna: 'Produce Cournot equilibrium q=4 to earn $16 profit.',
      },
      colPlayer: {
        id: 'col',
        name: 'Firm 2 (Rival)',
        role: 'Symmetric Producer (MC = $2)',
        batna: 'Produce Cournot equilibrium q=4 to defend market share.',
      },
      rowStrategies: [
        { id: 'r-q3', label: 'Restrict Output (q=3, Collusive)', summary: 'Joint monopoly split; vulnerable to rival expanding to q=4.' },
        { id: 'r-q4', label: 'Cournot Equilibrium (q=4)', summary: 'Best response to q=3 and q=4; earns $16 in equilibrium.' },
        { id: 'r-q6', label: 'Flood / Bertrand Output (q=6)', summary: 'Drives price down to marginal cost if rival matches.' },
      ],
      colStrategies: [
        { id: 'c-q3', label: 'Restrict Output (q=3, Collusive)', summary: 'Half of monopoly output.' },
        { id: 'c-q4', label: 'Cournot Equilibrium (q=4)', summary: 'Symmetric Cournot Nash quantity.' },
        { id: 'c-q6', label: 'Flood / Bertrand Output (q=6)', summary: 'Aggressive capacity dump.' },
      ],
      payoffs: [
        [
          makeCell(18, 18, 'Cartel optimum: P=$8, both earn $18, but either gains $2 by expanding to q=4.', 'high', 1),
          makeCell(15, 20, 'Rival cheats on restriction: captures $20 while your profit drops to $15.', 'high', 1),
          makeCell(9, 18, 'Accommodating a flood: restricting to q=3 beats fighting at q=4 (9 > 8).', 'high', 1),
        ],
        [
          makeCell(20, 15, 'Expanding against a restrained rival boosts your profit from $18 to $20.', 'high', 1),
          makeCell(16, 16, 'Unique Cournot Nash equilibrium: P=$6, positive profit ($16 each).', 'high', 1),
          makeCell(8, 12, 'Margin compression under rival’s aggressive volume push.', 'high', 1),
        ],
        [
          makeCell(18, 9, 'Aggressive flood captures volume while rival restrains.', 'high', 1),
          makeCell(12, 8, 'Overproduction depresses price to $4, hurting you relative to q=4 (12 < 16).', 'high', 1),
          makeCell(0, 0, 'Bertrand price-war floor: P=MC=$2, zero economic profit for both.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-antitrust',
          name: 'Antitrust Regulators',
          alignedWith: 'external',
          power: 'Prohibits explicit cartel contracts fixing output at (q=3, q=3).',
          redLine: 'Direct price-fixing or market-allocation agreements trigger criminal penalties.',
        },
      ],
      incentives: [
        {
          id: 'inc-cb-row',
          player: 'row',
          label: 'Volume Expansion vs. Price Erosion',
          weight: 'primary',
          description: 'Each extra unit adds margin on itself but depresses price across all existing units.',
        },
        {
          id: 'inc-cb-col',
          player: 'col',
          label: 'Strategic Substitutability',
          weight: 'primary',
          description: 'Higher rival output lowers market price, making your optimal output smaller.',
        },
      ],
      credibilityNotes: [
        'No dominant strategy exists: against q=6, restricting to q=3 (9) beats q=4 (8).',
        'Use the Demand Boom slider to see how surging demand shifts equilibrium toward larger capacity.',
      ],
      sliders: [
        {
          id: 'demand-shift',
          label: 'Market Demand Intercept Shift (ΔP)',
          description: 'Raises or lowers industry willingness-to-pay across every unit sold (Δprofit = q · ΔP).',
          min: -2,
          max: 4,
          step: 1,
          defaultValue: 0,
          unit: '$',
          lowLabel: 'Recession (-$2)',
          highLabel: 'Demand Boom (+$4)',
          impacts: [
            { rowIndex: 0, rowDeltaPerUnit: 3 },
            { rowIndex: 1, rowDeltaPerUnit: 4 },
            { rowIndex: 2, rowDeltaPerUnit: 6 },
            { colIndex: 0, colDeltaPerUnit: 3 },
            { colIndex: 1, colDeltaPerUnit: 4 },
            { colIndex: 2, colDeltaPerUnit: 6 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-cb-capacity',
          title: 'Anchor Discipline with Transparent Capacity Ceilings',
          category: 'framing',
          diagnosis: 'Excess idle capacity invites Bertrand price wars during soft quarters.',
          action: 'Build disciplined, modular capacity rather than speculative overbuild.',
          expectedImpact: 'Keeps competition in the profitable Cournot regime rather than P = MC.',
        },
        {
          id: 'lever-cb-differentiate',
          title: 'Break Bertrand Symmetry via Product Differentiation',
          category: 'conditional-concession',
          diagnosis: 'Undifferentiated products make a 1-cent undercut capture 100% of demand.',
          action: 'Bundle proprietary workflows, SLAs, or integration switching costs.',
          expectedImpact: 'Turns steep Bertrand undercutting into smooth differentiated pricing.',
        },
      ],
    },
  },

  {
    id: 'yale-schelling-focal',
    lectureRef: 'Lecture 5',
    category: 'nash',
    categoryLabel: 'Best Responses & Nash',
    title: 'Schelling Two-City Location Game',
    blindTitle: 'Meeting in New York Without a Phone',
    prompt:
      'You and a stranger each win $10,000 if you meet at the exact same spot in New York City today, and $0 if you miss each other. You have no phone, no pre-arranged plan, and cannot communicate. Mathematically, matching at any random bench is just as much a Nash equilibrium as matching at Grand Central Terminal—how should you choose?',
    choices: [
      {
        id: 'a',
        label: 'Pick a random spot uniformly because all matched locations are mathematically identical',
        description: 'Since pure math cannot distinguish one equilibrium from another, randomize across all landmarks.',
      },
      {
        id: 'b',
        label: 'Head to the most culturally salient landmark (e.g., Grand Central Terminal at noon)',
        description: 'Select the unique focal point that stands out to both minds independently when communication is impossible.',
      },
      {
        id: 'c',
        label: 'Pick the quietest spot so you are easy to spot if your partner arrives',
        description: 'Avoid crowded terminals in favor of an obscure park bench.',
      },
    ],
    factorChecklist: ['credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: No location is dominant—every spot pays $10k if matched and $0 if missed.',
      'timing-sequential':
        'Does not apply: Both players commit to their meeting location simultaneously without observing the other.',
      'repeated-horizon':
        'Does not apply: One-shot coordination test with no trial runs.',
      'credible-commitment':
        'Applies conceptually via focal anchors: When explicit contracts are absent, shared cultural salience acts as a silent pre-commitment mechanism that resolves equilibrium selection.',
      'asymmetric-info':
        'Does not apply: Both share the same public map and payout; the challenge is coordinating expectations across multiple identical equilibria.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Select the Schelling focal point (Grand Central Terminal at noon)—cultural salience solves the equilibrium-selection problem that pure payoff matrices leave indeterminate.',
      proof:
        'In a pure coordination game, every diagonal cell (L_i, L_i) is a strict Nash equilibrium with identical payoffs (10, 10). Randomizing across N locations succeeds with probability only 1/N. Thomas Schelling showed that real strategists achieve >60% coordination by converging on a unique, conspicuous, precedent-backed focal point.',
    },
    solutionConcept: 'Schelling Focal Points & Equilibrium Selection',
    keyLesson:
      'Formal math often identifies multiple equilibria; real-world leadership wins by creating or spotting the focal point everyone naturally expects everyone else to follow.',
    commonTrap:
      'Over-optimizing a "clever" niche choice (like an obscure bench) that nobody else can independently guess—coordination rewards conspicuousness, not cleverness.',
    executiveAnalogy:
      'Splitting negotiation differences 50/50, setting crisp round price anchors ($100M), or adopting industry-standard legal templates (SAFE notes) to converge rapidly without endless haggling.',
    warRoomModel: {
      id: 'yale-schelling-focal',
      title: 'Schelling Two-City Location Game',
      subtitle: 'Yale ECON 159 · Lecture 5 · Pure Coordination & Focal Salience',
      summary:
        'Three-location pure coordination matrix demonstrating why mathematically identical Nash equilibria require Schelling focal salience to achieve real-world convergence.',
      archetype: 'custom',
      archetypeLabel: 'Pure Coordination (Schelling Focal Point)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Traveler A (You)',
        role: 'Silent Coordinator',
        batna: 'Pick the single most culturally conspicuous landmark (Grand Central).',
      },
      colPlayer: {
        id: 'col',
        name: 'Traveler B (Stranger)',
        role: 'Silent Coordinator',
        batna: 'Ask "Where would a stranger expect me to expect them to go?"',
      },
      rowStrategies: [
        { id: 'r-gct', label: 'Grand Central (Focal)', summary: 'Classic iconic transit hub—highest cultural salience.' },
        { id: 'r-park', label: 'Central Park Bench', summary: 'Pleasant, but thousands of indistinguishable benches.' },
        { id: 'r-bridge', label: 'Brooklyn Bridge', summary: 'Famous, but long and ambiguous where to stand.' },
      ],
      colStrategies: [
        { id: 'c-gct', label: 'Grand Central (Focal)', summary: 'Iconic focal convergence point.' },
        { id: 'c-park', label: 'Central Park Bench', summary: 'Ambiguous secondary option.' },
        { id: 'c-bridge', label: 'Brooklyn Bridge', summary: 'Secondary landmark.' },
      ],
      payoffs: [
        [
          makeCell(10, 10, 'Focal Nash equilibrium: both converge at the iconic clock in Grand Central.', 'high', 0.5),
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
        ],
        [
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
          makeCell(10, 10, 'Mathematically identical Nash equilibrium, but low real-world salience.', 'medium', 1),
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
        ],
        [
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
          makeCell(0, 0, 'Missed connection: $0 prize.', 'high', 0.5),
          makeCell(10, 10, 'Mathematically identical Nash equilibrium, lacks a single exact meeting spot.', 'medium', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-shared-context',
          name: 'Shared Cultural Context / Precedent',
          alignedWith: 'external',
          power: 'Determines which mathematically symmetric equilibrium humans actually pick.',
          redLine: 'Cross-cultural negotiations can fail when each side holds a different focal norm.',
        },
      ],
      incentives: [
        {
          id: 'inc-sf-row',
          player: 'row',
          label: '100% Pure Alignment on Matching',
          weight: 'primary',
          description: 'Zero conflict of interest—only the risk of mis-coordination.',
        },
        {
          id: 'inc-sf-col',
          player: 'col',
          label: 'Higher-Order Expectation Matching',
          weight: 'primary',
          description: 'Must predict what the counterpart predicts you will pick.',
        },
      ],
      credibilityNotes: [
        'All three diagonal cells are strict Nash equilibria with identical baseline payoffs (10, 10).',
        'Adjust the Focal Salience Edge slider to represent shared precedent or landmark prominence breaking the mathematical tie.',
      ],
      sliders: [
        {
          id: 'focal-salience',
          label: 'Cultural Salience & Transit Convenience Bonus',
          description: 'Captures the real-world reliability advantage of a single conspicuous meeting point like Grand Central.',
          min: 0,
          max: 5,
          step: 1,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Pure Math Symmetry (0)',
          highLabel: 'Strong Focal Anchor (+5)',
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1, colDeltaPerUnit: 1 }],
        },
      ],
      levers: [
        {
          id: 'lever-sf-anchor',
          title: 'Define the Focal Standard Before Bargaining Begins',
          category: 'framing',
          diagnosis: 'Multiple symmetric equilibria invite costly drift and mis-coordination.',
          action: 'Publish a crisp, standard-form term sheet or milestone calendar that becomes the default reference point.',
          expectedImpact: 'Channels both teams onto a single equilibrium without friction.',
        },
        {
          id: 'lever-sf-audit-norms',
          title: 'Verify Shared Focal Norms Across Cultures',
          category: 'conditional-concession',
          diagnosis: 'What feels obvious to your team may not be salient to an overseas counterparty.',
          action: 'Explicitly confirm conventions (closing mechanics, split benchmarks) before relying on silent alignment.',
          expectedImpact: 'Eliminates avoidable zero-payoff misunderstandings.',
        },
      ],
    },
  },

  // =========================================================================
  // 3. MIXED STRATEGIES & RANDOMIZATION (Lectures 9–10)
  // =========================================================================
  {
    id: 'yale-penalty-shot',
    lectureRef: 'Lecture 9',
    category: 'mixed',
    categoryLabel: 'Mixed Strategies',
    title: 'The Penalty-Shot Game (Soccer)',
    blindTitle: 'Goalkeeper vs. Striker at the 90th Minute',
    prompt:
      'In a sudden-death penalty kick, a right-footed striker chooses Left (strong side) or Right, while the goalkeeper simultaneously dives Left or Right. If the keeper guesses wrong on Left, the striker scores 90% of the time (vs. 80% on Right); if guessed right, Left scores 50% (vs. 20% on Right). What determines the striker’s exact optimal mix between Left and Right?',
    choices: [
      {
        id: 'a',
        label: 'Always shoot Left because it has higher scoring odds in both cases',
        description: 'Commit 100% to your stronger side so you maximize raw power.',
      },
      {
        id: 'b',
        label: 'Randomize specifically to make the goalkeeper indifferent between diving Left and Right',
        description: 'Your equilibrium mix is dictated by the goalkeeper’s payoffs—not your own—so the keeper cannot exploit any bias.',
      },
      {
        id: 'c',
        label: 'Shoot 50% Left and 50% Right regardless of how strong your Left kick is',
        description: 'Pure 50/50 coin flips are always optimal in every zero-sum game.',
      },
    ],
    factorChecklist: ['timing-sequential'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Neither side has a dominant move—if you always kick Left, the keeper dives Left (50%), making Right (80%) better.',
      'timing-sequential':
        'Applies negatively (simultaneity is vital): Moving first or telegraphing body language destroys your payoff immediately, which is why kicks and dives occur simultaneously.',
      'repeated-horizon':
        'Does not apply in the single-kick equilibrium (though career tape lets keepers verify whether a striker’s empirical frequencies match equilibrium).',
      'credible-commitment':
        'Does not apply: Committing publicly to one side is disastrous in a strictly competitive game—you want maximum unpredictability.',
      'asymmetric-info':
        'Does not apply: Both players know the striker’s exact Left/Right scoring percentages from scouting reports.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Mix 60% Left / 40% Right so the goalkeeper earns the exact same save rate diving either way—and beware Polak’s paradox that your probabilities are governed by your opponent’s payoffs.',
      proof:
        'Keeper save rates are (50, 10) vs. Left and (20, 80) vs. Right. To make the keeper indifferent: 50p + 20(1-p) = 10p + 80(1-p) ⇒ 100p = 60 ⇒ p = 60% Left! Meanwhile, the keeper dives Left q = 70% of the time so the striker’s expected goal rate equals 62% on BOTH sides. Crucially, if the striker improves Left-vs-Dive-Right from 90% to 95%, the striker actually kicks Left LESS often (57%) while the keeper dives Left MORE often!',
    },
    solutionConcept: 'Asymmetric 2×2 Mixed Strategy Nash Equilibrium (Indifference Principle)',
    keyLesson:
      'In strictly competitive games with no pure equilibrium, randomize to neutralize your rival’s best response—and remember that strengthening one option often causes your opponent to adjust their defense rather than letting you overuse it.',
    commonTrap:
      'Thinking you should overuse your strongest option or default to naive 50/50 randomization; both leave free expected value for an observant opponent to exploit.',
    executiveAnalogy:
      'Tax audits, cybersecurity honeypots, and competitive bid tactics: if regulators only audit one bracket, violators migrate instantly to the unwatched side.',
    warRoomModel: {
      id: 'yale-penalty-shot',
      title: 'The Penalty-Shot Game (Soccer)',
      subtitle: 'Yale ECON 159 · Lecture 9 · Constant-Sum Asymmetric Mixing',
      summary:
        'Asymmetric penalty-kick matrix (goal % vs. save %) with no pure Nash equilibrium and exact MSNE at 60% Left (Striker) vs. 70% Left (Goalkeeper).',
      archetype: 'matching-pennies',
      archetypeLabel: 'Asymmetric Zero-Sum Mixing',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Striker (You)',
        role: 'Penalty Kicker (Goal %)',
        batna: 'Mix 60% Left / 40% Right to lock in a 62% guaranteed expected goal rate.',
      },
      colPlayer: {
        id: 'col',
        name: 'Goalkeeper (Rival)',
        role: 'Shot Stopper (Save %)',
        batna: 'Mix 70% Left / 30% Right to hold striker to 62% regardless of kick side.',
      },
      rowStrategies: [
        { id: 'r-left', label: 'Kick Left (Natural Side)', summary: 'Higher raw scoring power (90% open, 50% guessed).' },
        { id: 'r-right', label: 'Kick Right (Weak Side)', summary: '80% when open, but only 20% if keeper guesses Right.' },
      ],
      colStrategies: [
        { id: 'c-left', label: 'Dive Left', summary: 'Defends striker’s stronger natural side.' },
        { id: 'c-right', label: 'Dive Right', summary: 'Stops weak-side kicks 80% of the time.' },
      ],
      payoffs: [
        [
          makeCell(50, 50, 'Keeper reads the natural side—50/50 coin flip on the shot.', 'high', 3),
          makeCell(90, 10, 'Keeper dives wrong way: near-automatic goal on natural side.', 'high', 3),
        ],
        [
          makeCell(80, 20, 'Keeper dives Left; striker slots into open Right corner (80%).', 'high', 3),
          makeCell(20, 80, 'Keeper reads weak-side kick and makes an easy save (80%).', 'high', 3),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-scouting',
          name: 'Video Scouting & Analytics Staff',
          alignedWith: 'external',
          power: 'Tracks historical kick frequencies and instantly exposes predictable bias.',
          redLine: 'Any non-equilibrium pattern gets ruthlessly exploited in high-stakes matches.',
        },
      ],
      incentives: [
        {
          id: 'inc-ps-row',
          player: 'row',
          label: 'Maximize Scoring Probability',
          weight: 'primary',
          description: 'Every +1% gain for striker is a -1% loss for goalkeeper (constant-sum).',
        },
        {
          id: 'inc-ps-col',
          player: 'col',
          label: 'Neutralize Natural-Side Threat',
          weight: 'primary',
          description: 'Must lean heavily Left (70%) to keep striker from spamming the strong corner.',
        },
      ],
      credibilityNotes: [
        'No pure Nash equilibrium exists; the unique MSNE is p=60% Left (Striker) and q=70% Left (Keeper), expected goal rate = 62%.',
        'Move the Natural-Side Accuracy slider to see Polak’s counter-intuitive comparative statics in action.',
      ],
      sliders: [
        {
          id: 'natural-side-boost',
          label: 'Striker’s Open Left-Corner Mastery (+%)',
          description: 'Boosts (Kick Left, Dive Right) scoring rate from 90% toward 100%—watch how equilibrium probabilities shift!',
          min: 0,
          max: 10,
          step: 2,
          defaultValue: 0,
          unit: '%',
          lowLabel: 'Baseline (90%)',
          highLabel: 'Unstoppable (100%)',
          impacts: [{ rowIndex: 0, colIndex: 1, rowDeltaPerUnit: 1, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-ps-randomize',
          title: 'Use a Pre-Committed Randomization Device',
          category: 'downside-protection',
          diagnosis: 'Human intuition creates exploitable streaks when trying to "act random."',
          action: 'Tie strategic selection to an objective, unobservable randomizer calibrated to opponent indifference.',
          expectedImpact: 'Guarantees the exact minimax expected value (62%) even against a perfect scout.',
        },
        {
          id: 'lever-ps-weakside',
          title: 'Upgrade Your Weak Side to Shift the Keeper’s Defense',
          category: 'framing',
          diagnosis: 'Improving your already-strong side pushes the keeper to guard it even harder.',
          action: 'Invest training into raising weak-side conversion (20% → 40%) to force the keeper back toward the middle.',
          expectedImpact: 'Raises overall equilibrium win rate across BOTH corners.',
        },
      ],
    },
  },

  {
    id: 'yale-tennis-serve',
    lectureRef: 'Lecture 10',
    category: 'mixed',
    categoryLabel: 'Mixed Strategies',
    title: 'Tennis Serve (Serena & Venus Williams)',
    blindTitle: 'Championship Serve Placement',
    prompt:
      'In a Grand Slam final, a server chooses Forehand (wide) or Backhand (down the T) while the returner simultaneously anticipates one side. Match data from Wimbledon finals shows champions win almost the exact same percentage of points on Forehand serves as on Backhand serves—even when one wing is stronger. Why do the two win rates equalize, and what mistake do humans still make across consecutive points?',
    choices: [
      {
        id: 'a',
        label: 'Win rates equalize because equilibrium mixing makes the server indifferent; humans still fail by switching sides too often instead of truly randomizing',
        description: 'Returners adjust their positioning until both wings yield identical win rates, while human "gambler’s fallacy" creates serial negative autocorrelation.',
      },
      {
        id: 'b',
        label: 'Win rates equalize because both wings have identical physical difficulty',
        description: 'Pro players have zero asymmetry between forehand and backhand returns.',
      },
      {
        id: 'c',
        label: 'Servers should alternate Forehand-Backhand-Forehand to stay unpredictable',
        description: 'Strict alternation keeps the returner guessing on every point.',
      },
    ],
    factorChecklist: ['timing-sequential', 'repeated-horizon'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Serving exclusively to either wing lets the returner camp on that side and crush the return.',
      'timing-sequential':
        'Applies (simultaneity constraint): Any ball-toss tell converts the point into a sequential game where the returner dominates.',
      'repeated-horizon':
        'Applies: Across dozens of repeated service points, equilibrium requires independent draws (no serial patterns)—Walker & Wooders found pros get frequencies right but switch slightly too often.',
      'credible-commitment':
        'Does not apply: Pre-committing to a serve direction hands free points to the returner.',
      'asymmetric-info':
        'Does not apply: Both sisters know each other’s forehand and backhand strengths intimately.',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'In mixed equilibrium, win rates MUST be equal across both serve directions—yet even elite pros fall into slight negative autocorrelation (switching sides too frequently).',
      proof:
        'Walker & Wooders (2001), highlighted in Polak Lecture 10, tested Wimbledon finals: if Forehand serves yielded a higher win rate than Backhand, the server would serve Forehand 100%, contradicting mixing. Thus in MSNE, E[Win | Forehand] = E[Win | Backhand] (here 68.33% each when Returner guesses 33.3% Forehand and Server mixes 44.4% Forehand). However, pros switched sides slightly too often across consecutive points—violating true i.i.d. independence.',
    },
    solutionConcept: 'Empirical Mixed Strategy Testing (Indifference + Serial Independence)',
    keyLesson:
      'True strategic unpredictability requires TWO conditions: matching optimal overall frequencies AND keeping consecutive moves statistically independent so opponents cannot trade on your streaks.',
    commonTrap:
      'Confusing "alternating" with "randomizing": switching sides right after serving Forehand twice feels balanced to humans, but is a textbook pattern an observant opponent can anticipate.',
    executiveAnalogy:
      'Algorithmic trade execution, promotional discount calendars, and surprise store inspections: predictable alternating schedules let counterparties front-run your next move.',
    warRoomModel: {
      id: 'yale-tennis-serve',
      title: 'Tennis Serve (Serena & Venus Williams)',
      subtitle: 'Yale ECON 159 · Lecture 10 · Empirical MSNE & Serial Independence',
      summary:
        'Constant-sum serve-vs-return game where MSNE equalizes Server win rate at 68.33% across both Forehand (44.4% mix) and Backhand (55.6% mix).',
      archetype: 'matching-pennies',
      archetypeLabel: 'Empirical Mixed Strategy (Tennis)',
      timeHorizon: 'repeated',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Server (You)',
        role: 'Championship Server (Point Win %)',
        batna: 'Mix 44.4% Forehand / 55.6% Backhand independently on every point.',
      },
      colPlayer: {
        id: 'col',
        name: 'Returner (Rival)',
        role: 'Championship Returner (Point Win %)',
        batna: 'Lean 66.7% Backhand / 33.3% Forehand to neutralize backhand vulnerability.',
      },
      rowStrategies: [
        { id: 'r-fh', label: 'Serve to Forehand', summary: 'Stronger return wing if guessed (35%), 85% if open.' },
        { id: 'r-bh', label: 'Serve to Backhand', summary: 'Higher floor if guessed (55%), 95% ace/winner if open.' },
      ],
      colStrategies: [
        { id: 'c-fh', label: 'Anticipate Forehand', summary: 'Punishes forehand serve (65% returner win).' },
        { id: 'c-bh', label: 'Anticipate Backhand', summary: 'Protects weaker backhand wing (45% returner win).' },
      ],
      payoffs: [
        [
          makeCell(35, 65, 'Returner sits on Forehand and rips a return winner (65%).', 'high', 3),
          makeCell(85, 15, 'Returner leans Backhand; wide Forehand serve wins 85%.', 'high', 3),
        ],
        [
          makeCell(95, 5, 'Returner cheats Forehand; Backhand serve is nearly unreturnable (95%).', 'high', 3),
          makeCell(55, 45, 'Returner covers Backhand, holding server to 55%.', 'high', 3),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-coach-stats',
          name: 'Match-Charting Analyst',
          alignedWith: 'external',
          power: 'Detects both frequency imbalances and serial alternation tells between sets.',
          redLine: 'Even a 10% predictable tilt on break points swings a championship match.',
        },
      ],
      incentives: [
        {
          id: 'inc-ts-row',
          player: 'row',
          label: 'Equalized Expected Win Rate Across Wings',
          weight: 'primary',
          description: 'At MSNE, both Forehand and Backhand serves yield 68.33% expected win rate.',
        },
        {
          id: 'inc-ts-col',
          player: 'col',
          label: 'Guarding the Exploitable Backhand',
          weight: 'primary',
          description: 'Returner must shade 2-to-1 toward Backhand to keep server from exploiting it.',
        },
      ],
      credibilityNotes: [
        'Exact MSNE: Server plays 4/9 (44.4%) Forehand; Returner anticipates 1/3 (33.3%) Forehand; Server wins 68.33% on both wings.',
        'Repeated play requires i.i.d. randomization—avoiding the human urge to switch sides after two identical serves.',
      ],
      sliders: [
        {
          id: 'backhand-return-skill',
          label: 'Returner’s Backhand Upgrade (+% Save)',
          description: 'Improves returner’s win rate when correctly guessing Backhand, shifting the server’s optimal mix.',
          min: -15,
          max: 15,
          step: 5,
          defaultValue: 0,
          unit: '%',
          lowLabel: 'Weaker BH (-15%)',
          highLabel: 'Stronger BH (+15%)',
          impacts: [{ rowIndex: 1, colIndex: 1, rowDeltaPerUnit: -1, colDeltaPerUnit: 1 }],
        },
      ],
      levers: [
        {
          id: 'lever-ts-iid',
          title: 'Eliminate Serial Alternation Tells',
          category: 'downside-protection',
          diagnosis: 'Humans naturally avoid repeating the same move 3 times in a row, letting rivals anticipate a switch.',
          action: 'Use an independent random cue (e.g., clock seconds) rather than memory of prior moves.',
          expectedImpact: 'Closes the serial-correlation leak documented in empirical Wimbledon studies.',
        },
        {
          id: 'lever-ts-disguise',
          title: 'Standardize Ball Toss to Preserve Simultaneity',
          category: 'framing',
          diagnosis: 'A mechanical tell lets the returner move second instead of simultaneously.',
          action: 'Train identical pre-execution mechanics across both options so the opponent must guess.',
          expectedImpact: 'Protects the 68.3% mixed-strategy expected win rate.',
        },
      ],
    },
  },

  {
    id: 'yale-matching-pennies-rps',
    lectureRef: 'Lecture 9',
    category: 'mixed',
    categoryLabel: 'Mixed Strategies',
    title: 'Matching Pennies / Rock-Paper-Scissors',
    blindTitle: 'The Zero-Sum Hide-and-Seek',
    prompt:
      'Two rivals simultaneously reveal either Heads or Tails. You win +$10 if the coins match; your rival wins +$10 if they mismatch. Because every dollar you win comes directly from your rival, there is no mutual cooperation and no safe pure move. How do you guarantee you cannot be systematically exploited?',
    choices: [
      {
        id: 'a',
        label: 'Commit publicly to Heads to intimidate your rival',
        description: 'Project confidence on one side so your rival backs down.',
      },
      {
        id: 'b',
        label: 'Out-guess your rival’s psychology by always picking Tails',
        description: 'Bet on human bias toward Heads and play Tails every time.',
      },
      {
        id: 'c',
        label: 'Randomize 50/50 between Heads and Tails',
        description: 'Make your rival completely indifferent so your expected payoff is guaranteed at $0 regardless of what they do.',
      },
    ],
    factorChecklist: ['timing-sequential'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Best responses cycle endlessly (H → H → T → T → H), leaving no pure equilibrium.',
      'timing-sequential':
        'Applies (strict first-mover disadvantage): Whoever reveals their coin first deterministically loses -$10, making simultaneous secrecy essential.',
      'repeated-horizon':
        'Does not apply in zero-sum conflicts: Unlike Prisoner’s Dilemma, repeating a strictly zero-sum game cannot unlock mutual gains because payoffs always sum to zero.',
      'credible-commitment':
        'Does not apply (anti-commitment): Committing visibly to a pure strategy guarantees defeat in pure conflict.',
      'asymmetric-info':
        'Does not apply: Both players know the exact symmetric payoffs before revealing.',
    },
    idealAnswer: {
      choiceId: 'c',
      summary: '50/50 randomization is the unique Nash equilibrium and the unique minimax strategy, guaranteeing an expected value of $0 even against an omniscient strategist.',
      proof:
        'If you play Heads with any probability p > 0.5, your rival plays Tails and earns 10(2p - 1) > 0 at your expense. Only at p = 0.5 is your rival indifferent (expected payoff = 0 for both H and T), protecting your expected value at 0. The same logic extends to 1/3-1/3-1/3 in Rock-Paper-Scissors.',
    },
    solutionConcept: 'Pure Zero-Sum Conflict & Von Neumann Minimax Theorem',
    keyLesson:
      'In pure zero-sum games, commitment is fatal and secrecy is survival—your minimax mixed strategy simultaneously maximizes your guaranteed floor and neutralizes your opponent’s intelligence.',
    commonTrap:
      'Trying to "out-think" a peer in a zero-sum game without recognizing that any deterministic pattern you use to exploit them opens an equal counter-exploitation against you.',
    executiveAnalogy:
      'Surprise regulatory inspections, security patrol routing, or cyber red-teaming where predictability lets adversaries bypass controls with 100% certainty.',
    warRoomModel: {
      id: 'yale-matching-pennies-rps',
      title: 'Matching Pennies / Rock-Paper-Scissors',
      subtitle: 'Yale ECON 159 · Lecture 9 · Canonical Pure Zero-Sum Conflict',
      summary:
        'Symmetric 2×2 zero-sum game with zero pure equilibria and a unique 50/50 mixed Nash equilibrium (minimax expected payoff = 0).',
      archetype: 'matching-pennies',
      archetypeLabel: 'Matching Pennies (Pure Zero-Sum)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Matcher (You)',
        role: 'Inspector / Seeker',
        batna: 'Flip a fair 50/50 coin to guarantee $0 expected value.',
      },
      colPlayer: {
        id: 'col',
        name: 'Mismatcher (Rival)',
        role: 'Evader / Hider',
        batna: 'Flip a fair 50/50 coin to deny any deterministic edge.',
      },
      rowStrategies: [
        { id: 'r-h', label: 'Play Heads', summary: 'Wins +10 if rival plays Heads; loses -10 if Tails.' },
        { id: 'r-t', label: 'Play Tails', summary: 'Wins +10 if rival plays Tails; loses -10 if Heads.' },
      ],
      colStrategies: [
        { id: 'c-h', label: 'Play Heads', summary: 'Loses -10 on match; wins +10 on mismatch.' },
        { id: 'c-t', label: 'Play Tails', summary: 'Loses -10 on match; wins +10 on mismatch.' },
      ],
      payoffs: [
        [
          makeCell(10, -10, 'Exact match on Heads: Matcher captures +10 from Mismatcher.', 'high', 0),
          makeCell(-10, 10, 'Mismatch: Evader escapes and captures +10.', 'high', 0),
        ],
        [
          makeCell(-10, 10, 'Mismatch: Evader escapes and captures +10.', 'high', 0),
          makeCell(10, -10, 'Exact match on Tails: Matcher captures +10.', 'high', 0),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-referee',
          name: 'Simultaneous Reveal Protocol',
          alignedWith: 'external',
          power: 'Prevents either player from peeking before revealing.',
          redLine: 'Any timing leak converts the game into a deterministic -$10 loss for the first mover.',
        },
      ],
      incentives: [
        {
          id: 'inc-mp-row',
          player: 'row',
          label: 'Pure Zero-Sum Alignment (Row + Col = 0)',
          weight: 'primary',
          description: 'No Pareto-improving deal exists inside the matrix; gains come strictly from matching.',
        },
        {
          id: 'inc-mp-col',
          player: 'col',
          label: 'Unpredictability Survival',
          weight: 'primary',
          description: 'Any bias away from 50/50 hands positive expected value to Matcher.',
        },
      ],
      credibilityNotes: [
        'Every cell is Pareto-optimal because zero-sum payoffs always sum to 0.',
        'Drag the Heads Stake Asymmetry slider to see how making one cell worth more immediately skews the MSNE away from 50/50.',
      ],
      sliders: [
        {
          id: 'heads-stake',
          label: 'Heads-Match Payoff Bonus (+$)',
          description: 'Increases the prize on (Heads, Heads), transforming symmetric Matching Pennies into an asymmetric zero-sum game.',
          min: 0,
          max: 10,
          step: 2,
          defaultValue: 0,
          unit: '$',
          lowLabel: 'Symmetric ($10)',
          highLabel: 'High-Stake Heads ($20)',
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-mp-coin',
          title: 'Enforce Algorithmic Randomization in Security & Audits',
          category: 'downside-protection',
          diagnosis: 'Fixed patrol or audit schedules give evaders a deterministic win.',
          action: 'Assign inspection targets via cryptographically random weighted draws.',
          expectedImpact: 'Locks in the minimax optimal catch rate even if adversaries know your rules.',
        },
        {
          id: 'lever-mp-expand-pie',
          title: 'Reframe Out of Pure Zero-Sum via Side Dimensions',
          category: 'side-payment',
          diagnosis: 'Inside a pure zero-sum box, neither player can gain without hurting the other.',
          action: 'Introduce non-zero-sum variables (compliance safe harbors, risk-sharing) to unlock mutual gains.',
          expectedImpact: 'Converts destructive conflict into a positive-sum negotiation.',
        },
      ],
    },
  },

  // =========================================================================
  // 4. EVOLUTIONARY STABILITY (Lectures 11–12)
  // =========================================================================
  {
    id: 'yale-hawk-dove',
    lectureRef: 'Lecture 11',
    category: 'evolutionary',
    categoryLabel: 'Evolutionary Stability',
    title: 'Hawk-Dove',
    blindTitle: 'Two Rivals Fighting Over One Territory',
    prompt:
      'Members of a large population repeatedly pair up to contest a territory worth V = 4. Each individual is hard-wired as either a Hawk (always fight) or a Dove (yield peacefully). Two Doves split the prize (2 each). A Hawk takes everything (4) from a Dove (0). Two Hawks clash brutally, suffering injury cost C = 6 so each nets (V - C)/2 = -1. Which population makeup is evolutionarily stable against mutant invaders?',
    choices: [
      {
        id: 'a',
        label: '100% Doves—peaceful sharing maximizes total population fitness',
        description: 'Because (2, 2) produces the highest collective fitness, evolution eliminates Hawks.',
      },
      {
        id: 'b',
        label: 'A stable mix of 2/3 Hawks and 1/3 Doves (ratio V/C)',
        description: 'An all-Dove society is invaded by a mutant Hawk, and an all-Hawk society is invaded by a mutant Dove, stabilizing at p* = V/C.',
      },
      {
        id: 'c',
        label: '100% Hawks—aggression always wins head-to-head encounters',
        description: 'Aggressive mutants wipe out peaceful types completely.',
      },
    ],
    factorChecklist: ['credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply when C > V (6 > 4): Playing Dove beats Hawk against a Hawk (0 > -1), while Hawk beats Dove against a Dove (4 > 2).',
      'timing-sequential':
        'Does not apply: Pairings are simultaneous random encounters across the population.',
      'repeated-horizon':
        'Does not apply at the individual level: Evolutionary selection operates across generations of anonymous random pairings without individual memory.',
      'credible-commitment':
        'Applies: Hawk-Dove is the evolutionary twin of Chicken/Brinkmanship—when fighting is costlier than the prize (C > V), neither pure aggression nor pure passivity is evolutionarily stable.',
      'asymmetric-info':
        'Does not apply: Resource value V and injury cost C are common across the population.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'When fighting cost exceeds prize value (C > V), neither pure strategy is an ESS; natural selection stabilizes at the polymorphic mix p* = V/C = 2/3 Hawks and 1/3 Doves.',
      proof:
        'In an all-Dove population (fitness 2), a single mutant Hawk earns 4 > 2 and spreads rapidly. In an all-Hawk population (fitness -1), a single mutant Dove earns 0 > -1 and spreads rapidly! Fitness equalizes only when -1·p + 4(1 - p) = 0·p + 2(1 - p) ⇒ 3p = 2 ⇒ p* = V/C = 2/3. If injury cost drops below prize value (C < V), pure Hawk becomes strictly dominant and the unique ESS.',
    },
    solutionConcept: 'Evolutionarily Stable Strategy (ESS) & Polymorphic Equilibrium',
    keyLesson:
      'Evolutionary fitness rewards relative individual advantage, not group harmony—ecosystems naturally sustain a mix of aggressive and cooperative actors whenever mutual escalation is costlier than the prize.',
    commonTrap:
      'Believing "survival of the fittest" favors either pure altruism (group selection) or pure aggression; when conflict is expensive, excessive aggression self-destructs and invites peaceful competitors back in.',
    executiveAnalogy:
      'Market ecosystems mixing hyper-aggressive disruptors (Hawks) and niche margin-preserving incumbents (Doves): too many price-war startups bleed capital until disciplined incumbents outlast them.',
    warRoomModel: {
      id: 'yale-hawk-dove',
      title: 'Hawk-Dove',
      subtitle: 'Yale ECON 159 · Lecture 11 · Maynard Smith ESS (V=4, C=6)',
      summary:
        'Classic Hawk-Dove evolutionary game with V=4 and C=6: two asymmetric pure Nash equilibria plus a unique symmetric polymorphic ESS at 66.7% Hawk / 33.3% Dove.',
      archetype: 'chicken-brinkmanship',
      archetypeLabel: 'Hawk-Dove / Evolutionary Chicken',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Competitor A (You)',
        role: 'Population Entrant',
        batna: 'Yield (Dove) guarantees 0 floor; Hawk risks -1 injury.',
      },
      colPlayer: {
        id: 'col',
        name: 'Competitor B (Population)',
        role: 'Randomly Matched Rival',
        batna: 'Evolves toward p* = V/C Hawks where both strategies earn equal fitness (4/3).',
      },
      rowStrategies: [
        { id: 'r-hawk', label: 'Play Hawk (Escalate)', summary: 'Takes all (4) vs. Dove, suffers injury (-1) vs. Hawk.' },
        { id: 'r-dove', label: 'Play Dove (Share/Yield)', summary: 'Splits peacefully (2) vs. Dove, retreats unharmed (0) vs. Hawk.' },
      ],
      colStrategies: [
        { id: 'c-hawk', label: 'Play Hawk (Escalate)', summary: 'Aggressive territorial stance.' },
        { id: 'c-dove', label: 'Play Dove (Share/Yield)', summary: 'Peaceful sharing stance.' },
      ],
      payoffs: [
        [
          makeCell(-1, -1, 'Mutual escalation: injury cost (C=6) exceeds prize (V=4), netting -1 each.', 'high', 1),
          makeCell(4, 0, 'Hawk claims full territory (4) while Dove retreats unharmed (0).', 'high', 0.5),
        ],
        [
          makeCell(0, 4, 'Dove yields unharmed (0) while Hawk claims full territory (4).', 'high', 0.5),
          makeCell(2, 2, 'Peaceful division: maximizes group fitness, but invadable by a single Hawk.', 'high', 0.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-population',
          name: 'Mutant Invasion Dynamics',
          alignedWith: 'external',
          power: 'Any population share earning lower fitness than a rare mutant gets displaced over time.',
          redLine: 'Pure Dove collapses immediately if even 1% Hawks enter.',
        },
      ],
      incentives: [
        {
          id: 'inc-hd-row',
          player: 'row',
          label: 'Prize Value (V=4) vs. Escalation Injury (C=6)',
          weight: 'primary',
          description: 'Equilibrium Hawk share scales directly with V/C.',
        },
        {
          id: 'inc-hd-col',
          player: 'col',
          label: 'Frequency-Dependent Fitness',
          weight: 'primary',
          description: 'Being a Hawk is lucrative when Hawks are rare, and destructive when Hawks are common.',
        },
      ],
      credibilityNotes: [
        'Symmetric MSNE / ESS is p* = V/C = 2/3 Hawk, 1/3 Dove (expected fitness = 1.33).',
        'Slide Injury Cost C below 4 to see the regime shift where Hawk becomes strictly dominant and 100% Hawk is the unique ESS!',
      ],
      sliders: [
        {
          id: 'injury-cost-c',
          label: 'Escalation Injury Cost (C)',
          description: 'Adjusts the cost of Hawk-vs-Hawk conflict (each player nets (4 - C)/2). Dropping C < 4 makes Hawk dominant.',
          min: 2,
          max: 10,
          step: 1,
          defaultValue: 6,
          unit: 'pts',
          lowLabel: 'Low Cost (C=2)',
          highLabel: 'Lethal Cost (C=10)',
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -0.5, colDeltaPerUnit: -0.5 }],
        },
      ],
      levers: [
        {
          id: 'lever-hd-bourgeois',
          title: 'Adopt an Asymmetric Property Rule ("Bourgeois" Convention)',
          category: 'framing',
          diagnosis: 'Symmetric Hawk-Dove wastes huge fitness on Hawk-vs-Hawk collisions.',
          action: 'Play Hawk when incumbent/owner and Dove when challenger (respecting clear ownership rights).',
          expectedImpact: 'Eliminates costly battles entirely—Maynard Smith’s Bourgeois strategy is a pure ESS!',
        },
        {
          id: 'lever-hd-raise-c',
          title: 'Raise Mutual Escalation Costs via Public Guardrails',
          category: 'downside-protection',
          diagnosis: 'Low conflict costs push V/C toward 100%, encouraging universal aggression.',
          action: 'Increase transparency around litigation/regulatory penalties for predatory aggression.',
          expectedImpact: 'Shrinks the equilibrium share of Hawks in the industry ecosystem.',
        },
      ],
    },
  },

  {
    id: 'yale-social-conventions',
    lectureRef: 'Lecture 12',
    category: 'evolutionary',
    categoryLabel: 'Evolutionary Stability',
    title: 'Social Conventions',
    blindTitle: 'Which Side of the Road Should Everyone Drive On?',
    prompt:
      'Drivers in a large city randomly approach each other head-on. If both drive Left—or both drive Right—both pass safely (+10 each). If one drives Left and the other drives Right, they collide (-10 each). Mathematically, 50% Left / 50% Right is a valid Nash equilibrium—yet every real country settles into 100% Left or 100% Right. Why does the 50/50 equilibrium vanish in practice?',
    choices: [
      {
        id: 'a',
        label: 'The 50/50 mix is evolutionarily unstable: any tiny nudge past 50% snowballs until 100% lock into one side',
        description: 'Both pure conventions (All-Left and All-Right) are strict Nash equilibria and ESS, whereas 50/50 is a knife-edge tipping point.',
      },
      {
        id: 'b',
        label: 'Driving Right strictly dominates driving Left for biological reasons',
        description: 'Only Right-hand driving is a Nash equilibrium.',
      },
      {
        id: 'c',
        label: '50/50 is NOT a Nash equilibrium, which is why it never occurs',
        description: 'Pure coordination games have no mixed strategy Nash equilibrium.',
      },
    ],
    factorChecklist: ['repeated-horizon', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Left is best against Left (+10 > -10) and Right is best against Right (+10 > -10).',
      'timing-sequential':
        'Does not apply: Oncoming drivers commit to lanes simultaneously at highway speed.',
      'repeated-horizon':
        'Applies at the population level: Repeated generations of random encounters amplify any slight majority into a permanent societal norm.',
      'credible-commitment':
        'Applies: Once a society locks into Left or Right (or QWERTY keyboards, or property rights), the convention becomes self-enforcing—no central police force is needed to make people avoid head-on collisions.',
      'asymmetric-info':
        'Does not apply: Everyone knows the collision payoffs and observes the prevailing majority norm.',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'All-Left and All-Right are both Evolutionarily Stable Strategies (ESS), while the 50/50 mixed Nash equilibrium is dynamically unstable and tips to 100% on the slightest perturbation.',
      proof:
        'At 50/50, both Left and Right earn 0, so it IS a Nash equilibrium. However, if random drift nudges the population to 51% Right and 49% Left, Right earns 0.51(10) + 0.49(-10) = +0.2 while Left earns -0.2. Right-drivers immediately out-compete Left-drivers, pushing the share to 60%, 80%, and 100%—proving that ESS is a strictly stronger refinement than Nash equilibrium!',
    },
    solutionConcept: 'Evolutionary Stability Refinement & Self-Enforcing Social Conventions',
    keyLesson:
      'Not all Nash equilibria survive contact with reality—unstable tipping points collapse into self-enforcing conventions that can persist for centuries even if an alternative standard is equally good (or slightly better).',
    commonTrap:
      'Assuming a superior new technology or corporate process will automatically displace an entrenched convention; overcoming a 100% ESS requires coordinated big-bang switching (like Sweden’s 1967 Dagen H).',
    executiveAnalogy:
      'QWERTY keyboards, Excel financial models, English aviation phrasing, and Slack vs. Email norms: once a majority adopts a convention, unilateral rebels pay a massive compatibility tax.',
    warRoomModel: {
      id: 'yale-social-conventions',
      title: 'Social Conventions',
      subtitle: 'Yale ECON 159 · Lecture 12 · Strict ESS vs. Unstable Mixed Equilibrium',
      summary:
        'Pure symmetric road-side convention game demonstrating why both pure equilibria (Left, Left) and (Right, Right) are rock-solid ESS while the 50/50 MSNE is evolutionarily unstable.',
      archetype: 'custom',
      archetypeLabel: 'Social Convention (Symmetric ESS)',
      timeHorizon: 'repeated',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Driver A (You)',
        role: 'Individual Citizen',
        batna: 'Match whichever side holds >50% adoption in the city.',
      },
      colPlayer: {
        id: 'col',
        name: 'Driver B (Population)',
        role: 'Prevailing Social Norm',
        batna: 'Self-enforces established side through massive collision deterrence.',
      },
      rowStrategies: [
        { id: 'r-left', label: 'Drive Left', summary: 'Safe (+10) in Left-driving society; fatal (-10) in Right-driving society.' },
        { id: 'r-right', label: 'Drive Right', summary: 'Safe (+10) in Right-driving society; fatal (-10) in Left-driving society.' },
      ],
      colStrategies: [
        { id: 'c-left', label: 'Drive Left', summary: 'Left-side convention (UK / Japan).' },
        { id: 'c-right', label: 'Drive Right', summary: 'Right-side convention (US / Europe).' },
      ],
      payoffs: [
        [
          makeCell(10, 10, 'Strict ESS #1: Self-enforcing Left-hand driving convention.', 'high', 0.5),
          makeCell(-10, -10, 'Head-on collision: severe unilateral deviation penalty.', 'high', 0.5),
        ],
        [
          makeCell(-10, -10, 'Head-on collision: severe unilateral deviation penalty.', 'high', 0.5),
          makeCell(10, 10, 'Strict ESS #2: Self-enforcing Right-hand driving convention.', 'high', 0.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-legacy-install',
          name: 'Installed Infrastructure & Habitual Majority',
          alignedWith: 'external',
          power: 'Locks the ecosystem into its existing ESS unless a coordinated migration date is enforced.',
          redLine: 'Gradual piecemeal switching causes catastrophic collision risk.',
        },
      ],
      incentives: [
        {
          id: 'inc-sc-row',
          player: 'row',
          label: 'Zero-Tolerance Collision Avoidance',
          weight: 'primary',
          description: 'Conforming to the majority yields +10; rebelling yields -10.',
        },
        {
          id: 'inc-sc-col',
          player: 'col',
          label: 'Positive Network Externalities',
          weight: 'primary',
          description: 'Every extra adopter raises the payoff of conforming for everyone else.',
        },
      ],
      credibilityNotes: [
        'Both pure equilibria are strict Nash equilibria and therefore Evolutionarily Stable Strategies (ESS).',
        'The 50/50 MSNE is mathematically valid but dynamically unstable—any tiny tilt sends the population to 100%.',
      ],
      sliders: [
        {
          id: 'infrastructure-bias',
          label: 'Signage & Vehicle Design Bias Toward Right',
          description: 'Increases the convenience bonus of Right-hand driving (e.g., cross-border harmonization).',
          min: 0,
          max: 8,
          step: 2,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Neutral (0)',
          highLabel: 'Right-Optimized (+8)',
          impacts: [{ rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 1, colDeltaPerUnit: 1 }],
        },
      ],
      levers: [
        {
          id: 'lever-sc-bigbang',
          title: 'Execute a Synchronized "Dagen H" Cutover',
          category: 'phased-milestone',
          diagnosis: 'Migrating an entrenched ESS gradually fails because early switchers collide with the majority.',
          action: 'Announce a single mandatory cutover timestamp where every stakeholder switches simultaneously.',
          expectedImpact: 'Jumps cleanly from one ESS basin to the superior ESS without transitional crashes.',
        },
        {
          id: 'lever-sc-bridge',
          title: 'Deploy Compatibility Adapters During Transition',
          category: 'downside-protection',
          diagnosis: 'Severe off-diagonal penalties (-10) paralyze early adopters of a better standard.',
          action: 'Provide temporary translation/bridge layers that neutralize mismatch losses during rollout.',
          expectedImpact: 'Lowers the tipping threshold needed to cross 50% adoption.',
        },
      ],
    },
  },

  // =========================================================================
  // 5. SEQUENTIAL GAMES, BACKWARD INDUCTION & COMMITMENT (Lectures 13–20)
  // =========================================================================
  {
    id: 'yale-hungry-lions',
    lectureRef: 'Lecture 13',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Hungry Lions (and the Sheep)',
    blindTitle: 'Five Predators and One Prize',
    prompt:
      'Five hungry lions stand in a strict pecking order (#1 largest to #5 smallest) around one sheep. Every lion prefers eating over staying hungry, and staying hungry over being eaten. The catch: whichever lion eats the sheep immediately falls asleep—allowing the next lion to eat IT (and then fall asleep too). Lion 1 moves first. Should Lion 1 eat the sheep?',
    choices: [
      {
        id: 'a',
        label: 'No—if Lion 1 falls asleep, Lion 2 will immediately eat Lion 1',
        description: 'Taking the prize exposes you to retaliation from the rival right behind you.',
      },
      {
        id: 'b',
        label: 'Yes—eat the sheep immediately, because Lion 2 will be deterred by Lions 3, 4, and 5',
        description: 'Working backward from 1 lion up to 5 proves every odd-numbered lineup lets Lion 1 feast safely.',
      },
      {
        id: 'c',
        label: 'Only if Lion 1 can negotiate a truce with Lion 2 first',
        description: 'Without a binding peace treaty, eating is suicidal.',
      },
    ],
    factorChecklist: ['timing-sequential'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Lion 1’s optimal move flips completely depending on whether the remaining chain has an odd or even number of lions.',
      'timing-sequential':
        'Applies (pure backward induction): Looking forward to the end of the sequential chain and reasoning backward uniquely solves the game.',
      'repeated-horizon':
        'Does not apply: There is only one sheep and one sequential chain of decisions.',
      'credible-commitment':
        'Does not apply as an active lever: Deterrence happens automatically through subgame rationality without needing extra bonds.',
      'asymmetric-info':
        'Does not apply: All five lions know the exact pecking order and preferences (perfect information).',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Lion 1 should eat the sheep! By backward induction, Lion 1 eats whenever the total number of lions is ODD (1, 3, 5, ...) and abstains whenever it is EVEN (2, 4, ...).',
      proof:
        'Solve from the end: (N=1) Lion 1 eats safely. (N=2) Lion 1 does NOT eat because Lion 2 faces N=1 and would eat Lion 1. (N=3) Lion 1 EATS because Lion 2 knows eating Lion 1 leaves a 2-lion subgame where Lion 3 eats Lion 2! (N=4) Lion 1 abstains because Lion 2 faces the safe N=3 subgame. (N=5) Lion 1 EATS safely because Lion 2 faces the deadly N=4 subgame—so Lion 2 stays put!',
    },
    solutionConcept: 'Backward Induction & Subgame Perfect Equilibrium (SPE)',
    keyLesson:
      'Look forward and reason backward—a move that looks dangerous one step ahead can be completely safe once you trace how your rival’s own successor constrains them.',
    commonTrap:
      'Stopping after just one move of lookahead ("Lion 2 will eat me!") instead of rolling back from the terminal node of the game tree.',
    executiveAnalogy:
      'Hostile M&A ("Pac-Man" defense) or multi-stage political nominations: a rival will not attack your vulnerable acquisition if doing so leaves them over-leveraged and exposed to an even larger acquirer behind them.',
    warRoomModel: {
      id: 'yale-hungry-lions',
      title: 'Hungry Lions (and the Sheep)',
      subtitle: 'Yale ECON 159 · Lecture 13 · Strategic-Form Reduction of Odd-N Backward Induction',
      summary:
        'Maps the odd-N (3- or 5-lion) sequential game into normal form for Lion 1 vs. Lion 2 with Lion 3’s credible retaliation folded into payoffs—separating the Subgame Perfect Equilibrium (Eat, Spare) from the non-credible threat (Leave, Eat).',
      archetype: 'commitment-problem',
      archetypeLabel: 'Backward Induction (Sequential)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Lion 1 (First Mover)',
        role: 'Alpha Decision-Maker',
        batna: 'Abstain (0) to stay alive if facing an even-numbered chain; Eat (+10) in odd chains.',
      },
      colPlayer: {
        id: 'col',
        name: 'Lion 2 (Second Mover)',
        role: 'Immediate Challenger',
        batna: 'Spare sleeping Lion 1 (0) to avoid getting eaten by Lion 3 (-10).',
      },
      rowStrategies: [
        { id: 'r-eat', label: 'Eat the Sheep', summary: 'Feasts (+10) if Lion 2 is deterred; fatal (-10) if Lion 2 strikes.' },
        { id: 'r-leave', label: 'Leave Sheep Alone', summary: 'Safe hungry status quo (0).' },
      ],
      colStrategies: [
        { id: 'c-eat-l1', label: 'Attack Sleeping Lion 1', summary: 'Threatens Lion 1, but exposes Lion 2 to Lion 3 in odd chains.' },
        { id: 'c-spare', label: 'Spare Lion 1 (Deterred)', summary: 'Stays alive (0) rather than triggering Lion 3’s strike.' },
      ],
      payoffs: [
        [
          makeCell(-10, -10, 'Mutual destruction: Lion 2 eats Lion 1, falls asleep, and gets eaten by Lion 3.', 'high', 1),
          makeCell(10, 0, 'Unique Subgame Perfect Equilibrium (Odd N): Lion 1 feasts safely; Lion 2 is deterred.', 'high', 1),
        ],
        [
          makeCell(0, 0, 'Non-credible threat Nash equilibrium: Lion 1 backs off needlessly from an empty threat.', 'high', 1),
          makeCell(0, 0, 'Both lions remain hungry while the sheep walks away.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-lion-3',
          name: 'Lions 3–5 (Downstream Subgame Actors)',
          alignedWith: 'external',
          power: 'Their downstream incentives flip Lion 2’s payoff from eating Lion 1 between +10 (even N) and -10 (odd N).',
          redLine: 'Remove one lion from the chain and Lion 1’s optimal move reverses completely.',
        },
      ],
      incentives: [
        {
          id: 'inc-hl-row',
          player: 'row',
          label: 'Survival > Full Stomach > Hunger',
          weight: 'primary',
          description: 'Eating is only smart when downstream subgames guarantee Lion 2 won’t strike.',
        },
        {
          id: 'inc-hl-col',
          player: 'col',
          label: 'Downstream Deterrence Constraint',
          weight: 'primary',
          description: 'Lion 2 cannot credibly punish Lion 1 if doing so triggers its own demise.',
        },
      ],
      credibilityNotes: [
        'Sequential game mapped to strategic form with downstream subgame payoffs folded into (Eat, Attack).',
        'Slide Downstream Deterrence down to 0 (simulating an even-N chain like N=2 or N=4) to watch the SPE flip to Leave!',
      ],
      sliders: [
        {
          id: 'downstream-deterrence',
          label: 'Downstream Lion-3 Deterrence (Odd vs. Even Chain)',
          description: 'At 20 (Odd N=3/5), Lion 3 eats Lion 2 (-10). At 0 (Even N=2/4), Lion 2 eats Lion 1 safely (+10)!',
          min: 0,
          max: 20,
          step: 5,
          defaultValue: 20,
          unit: 'pts',
          lowLabel: 'Even Chain (No Deterrence)',
          highLabel: 'Odd Chain (Full Deterrence)',
          impacts: [{ rowIndex: 0, colIndex: 0, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-hl-map-tree',
          title: 'Map Three Moves Past Your Immediate Counterparty',
          category: 'framing',
          diagnosis: 'Myopic 1-step analysis fears threats that downstream constraints render non-credible.',
          action: 'Model who stands behind your opponent (regulators, rival acquirers, lenders) before conceding.',
          expectedImpact: 'Unlocks bold first-mover gains backed by silent third-party deterrence.',
        },
        {
          id: 'lever-hl-check-parity',
          title: 'Verify Chain Sensitivity Before Committing',
          category: 'downside-protection',
          diagnosis: 'Backward-induction equilibria can flip completely if one downstream player drops out.',
          action: 'Confirm downstream actors are genuinely active and rational before taking an exposed first move.',
          expectedImpact: 'Prevents fatal miscalculations when real-world players deviate from textbook rationality.',
        },
      ],
    },
  },

  {
    id: 'yale-burning-boats',
    lectureRef: 'Lecture 14',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Burning the Boats (Commitment)',
    blindTitle: 'Destroying Your Own Escape Route',
    prompt:
      'An expeditionary force lands on an island held by a defender. If the invader keeps its boats intact, retreating is safer than a bloody battle—so the defender stands firm, forcing the invader to sail home defeated. Before the defender acts, the invader publicly torches its own ships so retreat is impossible. Why can eliminating your own best backup option make you strictly better off?',
    choices: [
      {
        id: 'a',
        label: 'It cannot—in strategic decisions, removing an option can never improve your equilibrium payoff',
        description: 'More flexibility is always weakly better than less flexibility.',
      },
      {
        id: 'b',
        label: 'Publicly destroying retreat makes "Fight to the End" credible, convincing a rational defender to yield instead of fighting a ruinous war',
        description: 'Commitment works when changing your own incentives alters your opponent’s optimal response in your favor.',
      },
      {
        id: 'c',
        label: 'Burning the boats increases your army’s physical firepower during battle',
        description: 'The gain comes purely from fighting harder, regardless of what the defender chooses.',
      },
    ],
    factorChecklist: ['timing-sequential', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply before commitment: Keeping boats makes retreat optimal against a tough defender; burning boats CREATES a dominant Fight move in the subgame.',
      'timing-sequential':
        'Applies: The invader must burn the boats FIRST and visibly before the defender decides whether to fight or yield.',
      'repeated-horizon':
        'Does not apply: One-shot conquest resolved by irreversible physical commitment.',
      'credible-commitment':
        'Applies (textbook definition): Credibly restricting your own future freedom shifts the defender’s best response from Fight to Yield.',
      'asymmetric-info':
        'Does not apply—in fact, commitment FAILS if done secretly! The defender MUST observe the burning boats for deterrence to work.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Visible, irreversible commitment turns an empty threat into a certainty—eliminating your retreat option forces a rational defender to yield rather than fight a mutually destructive battle.',
      proof:
        'Without burning boats, if the defender fights, the invader prefers Retreat (-2) over Battle (-5), so Defender fights and wins (+5). Once boats are burned visibly, Retreat disappears: against Fight, Invader MUST fight (-5), imposing -8 on Defender. Comparing Yield (-2) vs. Battle (-8), Defender rationally yields, giving Invader +10! Warning: commitment must be public, irreversible, and aimed at an opponent who actually prefers yielding to war.',
    },
    solutionConcept: 'Strategic Commitment Value (Schelling’s Paradox of Reduced Flexibility)',
    keyLesson:
      'In interactive strategy, less freedom can mean more power—provided your constraint is visible, irreversible, and leaves your opponent preferring accommodation over collision.',
    commonTrap:
      'Burning your boats in secret (useless if the opponent doesn’t see it!) or against a fanatical rival who would rather fight to the death than yield (producing a catastrophic -5, -8 crash).',
    executiveAnalogy:
      'Board-mandated price-floor clauses, Most-Favored-Nation (MFN) pricing contracts that make secret discounts prohibitively expensive, or public CEO pledges on non-negotiable deal terms.',
    warRoomModel: {
      id: 'yale-burning-boats',
      title: 'Burning the Boats (Commitment)',
      subtitle: 'Yale ECON 159 · Lecture 14 · Strategic-Form Commitment Game',
      summary:
        'Strategic-form representation of Cortés’s commitment paradox: burning boats visibly eliminates retreat and shifts the defender from Fight (+5) to Yield (-2 vs. -8 battle).',
      archetype: 'commitment-problem',
      archetypeLabel: 'Credible Commitment (Burn the Boats)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Invader (You)',
        role: 'First Mover Weighing Commitment',
        batna: 'Keep boats and retreat (-2) if defender refuses to yield.',
      },
      colPlayer: {
        id: 'col',
        name: 'Defender (Counterpart)',
        role: 'Incumbent Holder of the Island',
        batna: 'Yield (-2) rather than suffer a brutal battle (-8) against cornered invaders.',
      },
      rowStrategies: [
        { id: 'r-burn', label: 'Burn Boats & Advance', summary: 'Irreversibly locks in Fight; wins (+10) if Defender yields, (-5) if war.' },
        { id: 'r-keep', label: 'Keep Boats & Advance', summary: 'Preserves safe retreat (-2), inviting Defender to stand firm (+5).' },
      ],
      colStrategies: [
        { id: 'c-fight', label: 'Stand & Fight', summary: 'Beats uncommitted invader (+5), catastrophic (-8) against cornered army.' },
        { id: 'c-yield', label: 'Yield Island', summary: 'Modest concession (-2) to avoid catastrophic battle.' },
      ],
      payoffs: [
        [
          makeCell(-5, -8, 'Commitment backfire: Defender fights anyway, triggering a bloody collision.', 'high', 2),
          makeCell(10, -2, 'Unique Sequential SPE: Defender sees burned boats and yields cleanly!', 'high', 1),
        ],
        [
          makeCell(-2, 5, 'Uncommitted defeat: Defender fights knowing you will safely retreat to your boats.', 'high', 1),
          makeCell(10, -2, 'Defender surrenders unnecessarily despite your escape route.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-visibility',
          name: 'Public Observability & Irreversibility',
          alignedWith: 'row',
          power: 'Defender yields ONLY if convinced the boats are truly destroyed with no spare rescue fleet.',
          redLine: 'Secret or easily reversed commitments fail to move the defender’s best response.',
        },
      ],
      incentives: [
        {
          id: 'inc-bb-row',
          player: 'row',
          label: 'Capture Island (+10) vs. Retreat (-2) vs. War (-5)',
          weight: 'primary',
          description: 'Willing to destroy the -2 safety net only because it deters Defender from choosing Fight.',
        },
        {
          id: 'inc-bb-col',
          player: 'col',
          label: 'Avoid Bloody Attrition (-8 vs. -2 Yield)',
          weight: 'primary',
          description: 'Prefers fighting an invader who will flee, but prefers yielding to an army with no exit.',
        },
      ],
      credibilityNotes: [
        'Sequential move mapped to normal form: (Burn & Advance, Yield) is the unique Subgame Perfect Equilibrium.',
        'Drag Defender’s Cost of Yielding above 6 to watch commitment backfire into mutually destructive war!',
      ],
      sliders: [
        {
          id: 'defender-pride',
          label: 'Defender’s Political Cost of Yielding',
          description: 'Raises the pain Defender suffers from yielding; above +6, Defender fights even if your boats are burned!',
          min: 0,
          max: 10,
          step: 2,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Pragmatic Defender (0)',
          highLabel: 'No-Surrender Pride (+10)',
          impacts: [{ colIndex: 1, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-bb-mfn',
          title: 'Use Binding MFN / Board Clauses Instead of Verbal Bluffs',
          category: 'third-party-guarantor',
          diagnosis: 'Counterparts ignore tough talk when they know you still retain a cheap escape hatch.',
          action: 'Tie concessions to an externally enforceable clause (e.g., MFN rebates to all prior clients).',
          expectedImpact: 'Makes holding firm visibly credible so counterparts accommodate without a standoff.',
        },
        {
          id: 'lever-bb-offramp',
          title: 'Audit Counterpart’s Yield Cost Before Locking In',
          category: 'downside-protection',
          diagnosis: 'Burning boats against an opponent who cannot politically yield triggers a fatal crash.',
          action: 'Verify the counterpart has a face-saving exit before executing irreversible commitments.',
          expectedImpact: 'Avoids catastrophic (-5, -8) brinkmanship collisions.',
        },
      ],
    },
  },

  {
    id: 'yale-entry-deterrence',
    lectureRef: 'Lectures 15–16',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Entry Deterrence / Chain-Store Paradox',
    blindTitle: 'Regional Challenger vs. National Incumbent',
    prompt:
      'A startup considers entering a dominant incumbent’s market. If the startup stays out, payoffs are (0, 10). The incumbent publicly vows to launch a ruinous price war if the startup enters—which would lose money for both (-2, -2)—instead of sharing the market peacefully (4, 4). Even if the incumbent operates across a fixed, known sequence of 20 towns, should a rational challenger believe the price-war threat?',
    choices: [
      {
        id: 'a',
        label: 'No—the price-war threat is non-credible once entry occurs, and in a known finite chain of 20 towns it unravels backward from Town 20 to Town 1',
        description: 'Once the startup is inside, accommodating (4) strictly beats fighting (-2), so backward induction destroys pure deterrence.',
      },
      {
        id: 'b',
        label: 'Yes—because losing -2 in Town 1 always pays off by scaring Towns 2 through 20',
        description: 'Reputation alone makes fighting optimal even with complete information and a known last town.',
      },
      {
        id: 'c',
        label: 'Stay out because (Stay Out, Price War) is not a Nash equilibrium',
        description: 'No Nash equilibrium ever involves staying out.',
      },
    ],
    factorChecklist: ['timing-sequential', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Entrant prefers Enter if Incumbent accommodates (4 > 0), and Stay Out if Incumbent fights (-2 < 0).',
      'timing-sequential':
        'Applies: Entry happens first; once entry is a fait accompli, backward induction exposes the price-war threat as empty.',
      'repeated-horizon':
        'Does not rescue deterrence in a KNOWN FINITE chain with complete information (Selten’s Chain-Store Paradox): Town 20 has no future, so it unravels all the way back to Town 1!',
      'credible-commitment':
        'Applies: Without irreversible sunk capacity, predatory contracts, or a tiny chance of an irrational "tough type" (Kreps-Wilson), threats to fight are non-credible.',
      'asymmetric-info':
        'Does not apply in Selten’s baseline paradox—yet adding even a 1% probability that the incumbent genuinely enjoys fighting resolves the paradox and restores reputation!',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'Enter! (Stay Out, Price War) is a Nash equilibrium propped up by a non-credible threat; backward induction uniquely selects (Enter, Accommodate)—even across Selten’s 20-store finite chain.',
      proof:
        'In the one-shot game, once Entrant enters, Incumbent compares Accommodate (+4) vs. Price War (-2) and accommodates. Anticipating +4 > 0, Entrant enters! In Selten’s 20-town chain with complete information, Incumbent has no reputation left to protect in Town 20, so Town 20 enters and Incumbent accommodates. Knowing Town 20’s outcome is fixed, fighting in Town 19 buys nothing—unraveling all 20 towns backward to Town 1.',
    },
    solutionConcept: 'Subgame Perfection, Non-Credible Threats & Selten’s Chain-Store Paradox',
    keyLesson:
      'Never let a competitor’s verbal bluster deter a profitable entry unless they have changed their actual post-entry incentives—or hold genuine private uncertainty over their toughness.',
    commonTrap:
      'Confusing any Nash equilibrium with a realistic prediction: (Stay Out, Price War) IS mathematically a Nash equilibrium, yet completely collapses under Subgame Perfection.',
    executiveAnalogy:
      'Low-cost airlines entering legacy hub routes or SaaS startups undercutting enterprise incumbents: incumbents threaten price wars loudly, yet rarely slash flagship margins on 100% of their installed base just to crush a 5% entrant.',
    warRoomModel: {
      id: 'yale-entry-deterrence',
      title: 'Entry Deterrence / Chain-Store Paradox',
      subtitle: 'Yale ECON 159 · Lectures 15–16 · Non-Credible Threats & Subgame Perfection',
      summary:
        'Canonical Entry Deterrence normal form featuring both the Subgame Perfect Equilibrium (Enter, Accommodate) and the non-credible Nash equilibrium (Stay Out, Price War).',
      archetype: 'commitment-problem',
      archetypeLabel: 'Entry Deterrence (Non-Credible Threat)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Challenger Startup (You)',
        role: 'Potential Market Entrant',
        batna: 'Stay Out (0) if incumbent’s war chest is irreversibly committed to fighting.',
      },
      colPlayer: {
        id: 'col',
        name: 'National Incumbent',
        role: 'Monopolist Defending Territory',
        batna: 'Accommodate (+4) once entry occurs, unless excess capacity makes fighting profitable.',
      },
      rowStrategies: [
        { id: 'r-enter', label: 'Enter Market', summary: 'Earns +4 when incumbent rationally accommodates; -2 if price war.' },
        { id: 'r-out', label: 'Stay Out', summary: 'Safe 0 payoff; leaves incumbent with full monopoly rent (10).' },
      ],
      colStrategies: [
        { id: 'c-acc', label: 'Accommodate Entry', summary: 'Shares duopoly profits (+4 each) once entry is sunk.' },
        { id: 'c-war', label: 'Launch Price War', summary: 'Mutually destructive (-2 each)—empty threat without commitment.' },
      ],
      payoffs: [
        [
          makeCell(4, 4, 'Unique Subgame Perfect Equilibrium: startup enters and incumbent rationally shares market.', 'high', 1),
          makeCell(-2, -2, 'Predatory price war: hurts incumbent (-2 vs +4) as much as entrant.', 'high', 1.5),
        ],
        [
          makeCell(0, 10, 'Incumbent keeps monopoly without even needing to threaten.', 'high', 0.5),
          makeCell(0, 10, 'Non-credible Nash equilibrium: startup blinks at a threat incumbent would never carry out.', 'high', 0.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-shareholders',
          name: 'Incumbent Public Shareholders',
          alignedWith: 'col',
          power: 'Punish CEOs who destroy quarterly EBITDA in irrational price wars (-2 vs +4).',
          redLine: 'Demand rational margin defense rather than ego-driven mutual destruction.',
        },
      ],
      incentives: [
        {
          id: 'inc-ed-row',
          player: 'row',
          label: 'Duopoly Profit (+4) vs. Stay Out (0)',
          weight: 'primary',
          description: 'Entry is strictly profitable whenever the incumbent acts rationally post-entry.',
        },
        {
          id: 'inc-ed-col',
          player: 'col',
          label: 'Post-Entry Rationality (+4 > -2)',
          weight: 'primary',
          description: 'Once entrant sinks entry costs, fighting hurts the incumbent by 6 points.',
        },
      ],
      credibilityNotes: [
        'Both (Enter, Accommodate) and (Stay Out, Price War) are Nash equilibria, but only (Enter, Accommodate) is Subgame Perfect.',
        'Drag Sunk Fighting Subsidy above +6 to watch the incumbent make fighting genuinely credible and deter entry!',
      ],
      sliders: [
        {
          id: 'incumbent-fighting-edge',
          label: 'Incumbent’s Sunk Excess Capacity / Toughness Bonus',
          description: 'Improves Incumbent’s post-entry fighting payoff (e.g., low marginal cost or reputation value across uncertain markets).',
          min: 0,
          max: 10,
          step: 2,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Empty Threat (0)',
          highLabel: 'Credible Fighter (+10)',
          impacts: [{ rowIndex: 0, colIndex: 1, colDeltaPerUnit: 1 }],
        },
      ],
      levers: [
        {
          id: 'lever-ed-judo',
          title: 'Use "Judo Strategy": Enter Small Enough That Fighting Hurts Them More',
          category: 'framing',
          diagnosis: 'Incumbents only launch price wars when losing the niche costs more than slashing prices across their core base.',
          action: 'Target an underserved segment where a broad price cut bleeds the incumbent’s flagship margins.',
          expectedImpact: 'Locks the incumbent firmly into Accommodation (+4 > -2).',
        },
        {
          id: 'lever-ed-deter',
          title: 'As Incumbent: Build Credible Excess Capacity or Fighting-Brand Subsidiary',
          category: 'downside-protection',
          diagnosis: 'Verbal threats fail because cutting flagship prices destroys your own profits.',
          action: 'Launch a ring-fenced low-cost fighter brand before entry occurs to slash your marginal cost of retaliation.',
          expectedImpact: 'Shifts post-entry fighting payoff above accommodation, credibly deterring entrants.',
        },
      ],
    },
  },

  {
    id: 'yale-ultimatum-bargaining',
    lectureRef: 'Lecture 17',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Ultimatum Game & Alternating-Offers Bargaining',
    blindTitle: 'Splitting a Shrinking $100 Pot',
    prompt:
      'You and a counterpart must split $100 over at most two rounds. Today (Round 1), you make an offer; if they accept, the deal closes immediately. If they reject, the pot shrinks by 20% to $80 tomorrow (Round 2), and THEY get to make the final take-it-or-leave-it ultimatum (where rejection leaves both with $0). Assuming pure monetary self-interest, how much must you offer today to close the deal?',
    choices: [
      {
        id: 'a',
        label: 'Offer $1 today and keep $99 because you have the first-mover advantage',
        description: 'Moving first always lets you dictate almost the entire pie.',
      },
      {
        id: 'b',
        label: 'Offer $50 / $50 because fairness is the unique subgame perfect split',
        description: 'Rational bargaining always converges on an exact half-and-half division.',
      },
      {
        id: 'c',
        label: 'Offer $80 today and keep $20, matching their exact Round-2 ultimatum value',
        description: 'Because they hold the final ultimatum over $80 tomorrow, they will reject anything less than $80 today.',
      },
    ],
    factorChecklist: ['timing-sequential', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Optimal offers depend completely on the responder’s continuation value in future rounds.',
      'timing-sequential':
        'Applies: Backward induction from the final ultimatum round determines today’s exact bargaining split (and in infinite-horizon Rubinstein bargaining, relative patience δ determines share).',
      'repeated-horizon':
        'Does not apply as ongoing cooperation: The game ends immediately upon agreement or after Round 2.',
      'credible-commitment':
        'Applies: Whoever holds the final take-it-or-leave-it deadline—or has the lower cost of delay—commands the lion’s share of the surplus.',
      'asymmetric-info':
        'Does not apply: Both sides know the exact $100 pot and 20% shrinkage rate.',
    },
    idealAnswer: {
      choiceId: 'c',
      summary: 'Offer $80 today and keep $20! In a 2-round game, the LAST mover holds the ultimatum power over the remaining $80, forcing you to match $80 today to avoid needless shrinkage.',
      proof:
        'Apply backward induction: in Round 2 (pot = $80), Counterpart offers you $0 (or ε) and keeps $80; you accept since 0 ≥ 0. Rolling back to Round 1, Counterpart knows rejecting guarantees $80 tomorrow, so they reject any offer < $80. You therefore offer $80 today, Counterpart accepts immediately, and you keep the $20 shrinkage savings! (In infinite-horizon Rubinstein alternating offers, shares converge to 1/(1+δ) for the first mover, rewarding whoever is more patient.)',
    },
    solutionConcept: 'Rubinstein Alternating-Offers Bargaining & Patience Advantage',
    keyLesson:
      'Bargaining power belongs to whoever holds the final deadline or suffers LESS from delay—and rational bargainers settle in Round 1 to avoid destroying value through delay.',
    commonTrap:
      'Assuming "first mover" automatically equals power (in a 2-round deadline, last mover wins $80!)—or ignoring human fairness norms that cause real responders to reject insults below ~25–30% even at personal cost.',
    executiveAnalogy:
      'Expiring exclusivities, M&A walk-away deadlines, and union strikes: the party burning cash faster (lower δ) concedes the larger share immediately once both sides see the delay math.',
    warRoomModel: {
      id: 'yale-ultimatum-bargaining',
      title: 'Ultimatum Game & Alternating-Offers Bargaining',
      subtitle: 'Yale ECON 159 · Lecture 17 · 2-Round Shrinking Pie (δ = 0.8) Strategic Form',
      summary:
        'Strategic-form reduction of 2-round alternating bargaining ($100 today vs. $80 tomorrow): Proposer’s unique Subgame Perfect offer matches Responder’s $80 continuation value.',
      archetype: 'asymmetric-negotiation',
      archetypeLabel: 'Alternating-Offers Bargaining',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Round-1 Proposer (You)',
        role: 'Opening Offeror (Pot = $100)',
        batna: 'Offer $80 to capture the $20 delay-avoidance surplus rather than get $0 in Round 2.',
      },
      colPlayer: {
        id: 'col',
        name: 'Responder (Counterpart)',
        role: 'Round-2 Ultimatum Holder (Pot = $80)',
        batna: 'Reject anything below $80 and claim the entire $80 shrunk pie tomorrow.',
      },
      rowStrategies: [
        { id: 'r-80', label: 'Offer $80 (Keep $20 — SPE)', summary: 'Matches Responder’s credible Round-2 outside option.' },
        { id: 'r-50', label: 'Offer $50 (50/50 Split)', summary: 'Fair-looking offer that falls short of Responder’s $80 R2 power.' },
        { id: 'r-20', label: 'Offer $20 (Keep $80 — Aggressive)', summary: 'Triggers immediate rejection if Responder waits for R2.' },
      ],
      colStrategies: [
        { id: 'c-accept', label: 'Accept Any Positive Offer', summary: 'Forfeits Round-2 bargaining power.' },
        { id: 'c-r2', label: 'Reject < $80 (Use R2 Ultimatum)', summary: 'Credibly holds out for $80 shrunk pie in Round 2.' },
      ],
      payoffs: [
        [
          makeCell(20, 80, 'Deal closes in Round 1: Proposer captures $20 delay savings.', 'high', 1),
          makeCell(20, 80, 'Unique Subgame Perfect Equilibrium: immediate Round-1 settlement at ($20, $80).', 'high', 1),
        ],
        [
          makeCell(50, 50, 'Equal split—only survives if Responder lacks credible patience.', 'high', 2),
          makeCell(0, 80, 'Rejected: pie shrinks to $80 and Responder claims everything in Round 2.', 'high', 1),
        ],
        [
          makeCell(80, 20, 'Aggressive capture—collapses as soon as Responder uses R2 leverage.', 'high', 2),
          makeCell(0, 80, 'Rejected immediately: Responder waits one round for $80.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-fairness',
          name: 'Behavioral Fairness Reciprocity',
          alignedWith: 'external',
          power: 'In lab and executive deals, offers below 25–30% often trigger spiteful rejections even when rejection pays $0.',
          redLine: 'Never push a human counterpart to an insulting ε split even when pure math says they should accept.',
        },
      ],
      incentives: [
        {
          id: 'inc-ub-row',
          player: 'row',
          label: 'Capture Delay Savings ($100 - $80 = $20)',
          weight: 'primary',
          description: 'Any agreement today preserves $20 that delay destroys.',
        },
        {
          id: 'inc-ub-col',
          player: 'col',
          label: 'Round-2 Continuation Value ($80)',
          weight: 'primary',
          description: 'Defines Responder’s rock-solid reservation threshold in Round 1.',
        },
      ],
      credibilityNotes: [
        'Sequential 2-round bargaining mapped to normal form by encoding Responder’s Round-2 rejection threshold.',
        'Increase Pie Shrinkage (Impatience) on the slider to see how making delay hurt your counterpart swings value back to you!',
      ],
      sliders: [
        {
          id: 'delay-shrinkage',
          label: 'Extra Delay Cost / Counterpart Impatience ($)',
          description: 'Shrinks the Round-2 pie further below $80, weakening Responder’s hold-out leverage.',
          min: 0,
          max: 40,
          step: 10,
          defaultValue: 0,
          unit: '$',
          lowLabel: 'Patient ($80 R2 Pie)',
          highLabel: 'Cash-Strapped ($40 R2 Pie)',
          impacts: [
            { rowIndex: 1, colIndex: 1, colDeltaPerUnit: -1 },
            { rowIndex: 2, colIndex: 1, colDeltaPerUnit: -1 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-ub-patience',
          title: 'Extend Your Runway Before Setting Deadlines',
          category: 'downside-protection',
          diagnosis: 'In Rubinstein bargaining, the impatient party concedes the surplus.',
          action: 'Secure bridge liquidity or alternative bidders before entering final-round negotiations.',
          expectedImpact: 'Raises your discount factor δ and directly lifts your equilibrium share.',
        },
        {
          id: 'lever-ub-lastword',
          title: 'Avoid Giving Counterpart the Final Unconstrained Deadline',
          category: 'phased-milestone',
          diagnosis: 'Whoever makes the final offer right before a hard cliff extracts the remaining pie.',
          action: 'Structure symmetric exploding offers or multi-round extensions so neither side owns a unilateral cliff.',
          expectedImpact: 'Neutralizes artificial last-mover hold-up.',
        },
      ],
    },
  },

  {
    id: 'yale-war-of-attrition',
    lectureRef: 'Lecture 20',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Wars of Attrition & Duel',
    blindTitle: 'Two Rivals Bleeding Cash for a Winner-Take-All Patent',
    prompt:
      'Two biotech rivals battle in a costly standards and litigation standoff for a winner-take-all market worth $100M. Every round both refuse to concede, EACH firm burns $40M in unrecoverable legal and burn costs (even the eventual winner pays what they burned!). What is the tragic hallmark of a symmetric War of Attrition?',
    choices: [
      {
        id: 'a',
        label: 'Both firms stop right before total costs reach $50M so the winner always nets a profit',
        description: 'Rational firms never spend more than half the prize value.',
      },
      {
        id: 'b',
        label: 'Pure equilibria require one side to capitulate immediately, while symmetric mixed play dissipates 100% of the prize in sunk burn',
        description: 'Because past burn is sunk, staying in one more round stays tempting—often causing combined losses to exceed the prize itself.',
      },
      {
        id: 'c',
        label: 'Fighting longer strictly dominates conceding early',
        description: 'Persistence always beats capitulation in winner-take-all contests.',
      },
    ],
    factorChecklist: ['timing-sequential', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Fighting beats conceding if your rival quits early, but conceding immediately beats fighting a rival who will never quit.',
      'timing-sequential':
        'Applies: Choosing a stopping time over continuous/discrete rounds turns every moment into a dynamic test of who blinks first.',
      'repeated-horizon':
        'Does not apply as cooperation: The contest terminates permanently as soon as one side exits.',
      'credible-commitment':
        'Applies: Asymmetric pure equilibria award the entire $100M prize at zero cost to whoever credibly convinces the rival they will never fold.',
      'asymmetric-info':
        'Does not apply in the complete-information benchmark (though private knowledge of each rival’s cash runway explains why real wars of attrition drag on before one side folds).',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Symmetric Wars of Attrition have extreme asymmetric pure equilibria (one folds at t=0, the other wins $100M free) plus a symmetric mixed equilibrium whose expected net profit is ZERO.',
      proof:
        'At any time t, prior burn is already sunk. Staying an extra dt costs c·dt while winning yields V if the rival quits at hazard rate λ. Indifference requires λ·V = c ⇒ λ = c/V (memoryless exponential exit). Because both players remain indifferent to quitting at t=0 (payoff = 0), expected net profit across the entire symmetric equilibrium equals ZERO—all $100M of value is burned away, and realized bids frequently exceed $100M (like the Dollar Auction)!',
    },
    solutionConcept: 'War of Attrition, Sunk-Cost Trap & Complete Rent Dissipation',
    keyLesson:
      'Never enter an open-ended War of Attrition against a symmetric rival without a decisive cost asymmetry or an early negotiated exit—symmetric endurance contests destroy 100% of the prize.',
    commonTrap:
      'Thinking "I’ve already spent $40M, I can’t quit now!" (sunk-cost fallacy) OR entering a Dollar Auction thinking you will stop early while your rival backs down.',
    executiveAnalogy:
      'Rideshare subsidy wars (Uber vs. Lyft), patent litigation marathons, or bidding wars for trophy acquisitions where winner’s net present value drops below zero.',
    warRoomModel: {
      id: 'yale-war-of-attrition',
      title: 'Wars of Attrition & Duel',
      subtitle: 'Yale ECON 159 · Lecture 20 · Discrete Stopping-Time Attrition ($100 Prize, $40/Round Burn)',
      summary:
        'Discrete 3-round War of Attrition (t=0, 1, 2) showing that only immediate asymmetric capitulation survives in pure strategies while mutual persistence plunges into negative returns (-30, -30).',
      archetype: 'chicken-brinkmanship',
      archetypeLabel: 'War of Attrition (Brinkmanship)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Firm A (You)',
        role: 'Patent Contestant ($40M/Round Burn)',
        batna: 'Exit at t=0 ($0) rather than bleed -$40M to -$80M against an entrenched rival.',
      },
      colPlayer: {
        id: 'col',
        name: 'Firm B (Rival)',
        role: 'Symmetric Contestant ($40M/Round Burn)',
        batna: 'Exit immediately if convinced Firm A has deeper pockets or lower burn.',
      },
      rowStrategies: [
        { id: 'r-t0', label: 'Concede at t=0', summary: 'Avoids all burn; splits if rival also exits, gets 0 if rival fights.' },
        { id: 'r-t1', label: 'Fight 1 Round (t=1)', summary: 'Wins if rival folds at t=0; bleeds -40 if outlasted by t=2.' },
        { id: 'r-t2', label: 'Fight 2 Rounds (t=2)', summary: 'Wins against t=0 or t=1, but crashes to -30 if both go to t=2.' },
      ],
      colStrategies: [
        { id: 'c-t0', label: 'Concede at t=0', summary: 'Immediate capitulation.' },
        { id: 'c-t1', label: 'Fight 1 Round (t=1)', summary: 'Mid-length endurance.' },
        { id: 'c-t2', label: 'Fight 2 Rounds (t=2)', summary: 'Maximum stubbornness.' },
      ],
      payoffs: [
        [
          makeCell(50, 50, 'Peaceful division at t=0: both save all burn and split the $100M market.', 'high', 2),
          makeCell(0, 100, 'You fold early; rival takes $100M uncontested.', 'high', 2),
          makeCell(0, 100, 'Pure Nash equilibrium #1: you fold immediately, avoiding negative burn.', 'high', 2),
        ],
        [
          makeCell(100, 0, 'Rival folds at t=0; you win $100M without bleeding.', 'high', 2),
          makeCell(10, 10, 'Both bleed $40M and split $50M each—netting only $10M.', 'high', 3),
          makeCell(-40, 60, 'Outlasted: you burn $40M and walk away empty-handed.', 'high', 3),
        ],
        [
          makeCell(100, 0, 'Pure Nash equilibrium #2: rival folds immediately against your resolve.', 'high', 2),
          makeCell(60, -40, 'You outlast rival after 1 round of burn ($100M - $40M = $60M).', 'high', 3),
          makeCell(-30, -30, 'Mutual attrition catastrophe: $80M burn each wipes out the entire $100M prize!', 'high', 4),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-creditors',
          name: 'Venture Investors / Debt Covenants',
          alignedWith: 'external',
          power: 'Cut off cash runway once burn breaches covenant limits, forcing involuntary exit.',
          redLine: 'Never bluff a War of Attrition if your balance sheet leaks a shorter runway than your rival’s.',
        },
      ],
      incentives: [
        {
          id: 'inc-wa-row',
          player: 'row',
          label: 'Winner-Take-All Prize ($100M) vs. Cash Burn ($40M/rd)',
          weight: 'primary',
          description: 'Marginal incentive to outlast rival by one round drives total industry rent to zero.',
        },
        {
          id: 'inc-wa-col',
          player: 'col',
          label: 'Sunk-Cost Escalation Pressure',
          weight: 'primary',
          description: 'Once Round 1 is burned, both firms face identical temptation to stay one round longer.',
        },
      ],
      credibilityNotes: [
        'Only asymmetric immediate capitulation (t=0, t=2) and (t=2, t=0) are pure Nash equilibria.',
        'Symmetric escalation destroys $160M in combined cash chasing a $100M prize.',
      ],
      sliders: [
        {
          id: 'round-burn-rate',
          label: 'Per-Round Attrition Burn Shift (+$M)',
          description: 'Raises cash burn during multi-round standoffs, widening losses on mutual persistence.',
          min: -10,
          max: 20,
          step: 5,
          defaultValue: 0,
          unit: '$M',
          lowLabel: 'Lower Burn (-$10M)',
          highLabel: 'Severe Burn (+$20M)',
          impacts: [
            { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: -1, colDeltaPerUnit: -1 },
            { rowIndex: 1, colIndex: 2, rowDeltaPerUnit: -1, colDeltaPerUnit: -1 },
            { rowIndex: 2, colIndex: 1, rowDeltaPerUnit: -1, colDeltaPerUnit: -1 },
            { rowIndex: 2, colIndex: 2, rowDeltaPerUnit: -2, colDeltaPerUnit: -2 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-wa-split',
          title: 'Propose an Immediate Cross-License or Joint Venture at t=0',
          category: 'side-payment',
          diagnosis: 'Expected profit in a symmetric War of Attrition is $0 (complete rent dissipation).',
          action: 'Show both boards the burn trajectory and split the market ($50M / $50M) before Round 1 starts.',
          expectedImpact: 'Captures +$50M per firm vs. $0 expected value from bleeding out.',
        },
        {
          id: 'lever-wa-warchest',
          title: 'Signal Asymmetric Lower Burn Cost Publicly',
          category: 'framing',
          diagnosis: 'Wars of Attrition drag on mainly when both sides think they have the deeper war chest.',
          action: 'Close a dedicated low-cost financing line visibly before litigation begins.',
          expectedImpact: 'Convinces the higher-burn rival to settle or exit at t=0.',
        },
      ],
    },
  },

  {
    id: 'yale-matchmaker-stackelberg',
    lectureRef: 'Lectures 18–19',
    category: 'sequential',
    categoryLabel: 'Sequential & Commitment',
    title: 'Matchmaker Game & Stackelberg Competition',
    blindTitle: 'First-Mover Capacity Commitment in a Duopoly',
    prompt:
      'Two duopolists face market demand P = 14 - Q and marginal cost $2. Moving simultaneously (Cournot) gave each firm output q = 4 and profit $16. Now Firm 1 gets to build and irreversibly lock in factory output FIRST, and Firm 2 observes Firm 1’s capacity before picking q2. Should Firm 1 stick with Cournot output q1 = 4, or aggressively overbuild to q1 = 6?',
    choices: [
      {
        id: 'a',
        label: 'Overbuild irreversibly to q1 = 6, forcing Firm 2 to retreat to q2 = 3 and lifting Firm 1’s profit from $16 to $18',
        description: 'Because quantities are strategic substitutes, a credible larger first move forces the rational follower to shrink.',
      },
      {
        id: 'b',
        label: 'Stick to q1 = 4 because moving first never changes a rational follower’s output',
        description: 'Firm 2 will still choose q2 = 4 regardless of what Firm 1 builds.',
      },
      {
        id: 'c',
        label: 'Restrict output to q1 = 3 to invite Firm 2 to share monopoly profits peacefully',
        description: 'Leading with restraint guarantees Firm 2 will also restrict to q2 = 3.',
      },
    ],
    factorChecklist: ['timing-sequential', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Building q1 = 6 is optimal ONLY because Firm 2 moves second and rationally shrinks to q2 = 3 (if Firm 2 stayed at 4, q1 = 6 would lose money vs. q1 = 4).',
      'timing-sequential':
        'Applies: Observing Firm 1’s output first allows Firm 1 to choose its favorite point directly along Firm 2’s downward-sloping best-response curve.',
      'repeated-horizon':
        'Does not apply: One-shot sequential capacity commitment.',
      'credible-commitment':
        'Applies: First-mover advantage works ONLY if Firm 1’s output q1 = 6 is irreversibly locked in (factories, supply contracts); mere announcements are ignored.',
      'asymmetric-info':
        'Does not apply: Both firms have complete information over demand and costs, and Firm 2 observes q1 cleanly.',
    },
    idealAnswer: {
      choiceId: 'a',
      summary: 'Commit irreversibly to q1 = 6! Anticipating Firm 2’s best response q2 = (12 - q1)/2, Firm 1 forces Firm 2 down to q2 = 3—raising Leader profit to $18 while cutting Follower profit to $9.',
      proof:
        'Fold Firm 2’s best response q2*(q1) = (12 - q1)/2 into Firm 1’s profit: π1(q1) = (12 - q1 - (12 - q1)/2)·q1 = (6 - 0.5·q1)·q1. Setting dπ1/dq1 = 6 - q1 = 0 yields q1* = 6 and q2* = 3! Market price drops to P = 5; Leader earns (5 - 2)×6 = $18 (up from $16 Cournot), while Follower earns (5 - 2)×3 = $9 (down from $16). Note: when moves are strategic complements (like prices), moving SECOND can actually be better!',
    },
    solutionConcept: 'Stackelberg First-Mover Advantage & Strategic Substitutes',
    keyLesson:
      'Moving first is an advantage ONLY when (1) your commitment is irreversible and observable, and (2) your rival’s best response is to retreat (strategic substitutes) rather than match aggressively.',
    commonTrap:
      'Announcing aggressive expansion targets without sunk capital behind them—rivals treat reversible press releases as cheap talk and keep producing Cournot output, crushing your margin.',
    executiveAnalogy:
      'TSMC or hyperscalers pouring billions into irreversible fab/data-center construction ahead of demand, forcing smaller followers to scale back overlapping capacity plans.',
    warRoomModel: {
      id: 'yale-matchmaker-stackelberg',
      title: 'Matchmaker Game & Stackelberg Competition',
      subtitle: 'Yale ECON 159 · Lectures 18–19 · Stackelberg Leadership (P = 14 - Q, MC = 2)',
      summary:
        'Strategic-form reduction of sequential Stackelberg duopoly showing how irreversible Leader capacity (q=6) yields SPE (18, 9), separating it from Follower’s non-credible threat (Always q=4).',
      archetype: 'commitment-problem',
      archetypeLabel: 'Stackelberg Leadership (Sequential)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Industry Leader (Firm 1)',
        role: 'First-Moving Capacity Builder',
        batna: 'Build Cournot q=4 ($16) if capacity cannot be credibly locked in.',
      },
      colPlayer: {
        id: 'col',
        name: 'Industry Follower (Firm 2)',
        role: 'Second-Moving Entrant',
        batna: 'Shrink rationally to q=3 ($9) rather than fight at q=4 ($8) once Leader builds q=6.',
      },
      rowStrategies: [
        { id: 'r-q6', label: 'Commit High Capacity (q=6)', summary: 'Earns $18 SPE if Follower accommodates; drops to $12 if Follower stays at q=4.' },
        { id: 'r-q4', label: 'Build Moderate Cournot (q=4)', summary: 'Safe Cournot baseline ($16 each).' },
      ],
      colStrategies: [
        { id: 'c-acc', label: 'Accommodate (q=3 if L=6, q=4 if L=4)', summary: 'Subgame-perfect best response along Firm 2’s reaction curve.' },
        { id: 'c-stubborn', label: 'Threaten Always q=4', summary: 'Non-credible threat: hurts Follower ($8 < $9) if Leader commits q=6.' },
      ],
      payoffs: [
        [
          makeCell(18, 9, 'Unique Subgame Perfect Equilibrium: Leader captures $18; Follower retreats to q=3 ($9).', 'high', 1),
          makeCell(12, 8, 'Stubborn Follower hurts itself ($8 < $9) to punish Leader ($12).', 'high', 1),
        ],
        [
          makeCell(16, 16, 'Standard Cournot split ($16 each): Leader forfeits $2 first-mover gain.', 'high', 1),
          makeCell(16, 16, 'Non-credible threat Nash equilibrium: Leader believes empty threat and stays at q=4.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-capex-audit',
          name: 'Irreversible Capex & Long-Term Offtake Contracts',
          alignedWith: 'row',
          power: 'Converts Leader’s q=6 plan from reversible talk into a hard fact Follower must accommodate.',
          redLine: 'If Follower thinks Leader can quietly scale back to q=4, Stackelberg leadership fails.',
        },
      ],
      incentives: [
        {
          id: 'inc-st-row',
          player: 'row',
          label: 'First-Mover Rent Capture ($18 vs. $16)',
          weight: 'primary',
          description: 'Overbuilding boosts profit ONLY because it shifts Follower downward along q2 = (12-q1)/2.',
        },
        {
          id: 'inc-st-col',
          player: 'col',
          label: 'Post-Observation Profit Optimization ($9 > $8)',
          weight: 'primary',
          description: 'Once Leader’s factory is built, Follower’s best response is strictly to cut back to q=3.',
        },
      ],
      credibilityNotes: [
        'Sequential Stackelberg game mapped to normal form: (Commit q=6, Accommodate) is the unique Subgame Perfect Equilibrium.',
        'Drag the Reversibility Penalty slider above +2 to see first-mover advantage collapse if commitment isn’t airtight.',
      ],
      sliders: [
        {
          id: 'commitment-leakage',
          label: 'Capacity Overbuild Cost / Credibility Leakage ($)',
          description: 'Penalizes Leader’s Stackelberg profit if overbuilding carries extra capital inefficiency or delayed lock-in.',
          min: 0,
          max: 6,
          step: 1,
          defaultValue: 0,
          unit: '$',
          lowLabel: 'Clean Irreversible Lock-In (0)',
          highLabel: 'Costly Overbuild (-$6)',
          impacts: [{ rowIndex: 0, rowDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-st-sink',
          title: 'Sink Observable Capex & Take-or-Pay Supply Deals Early',
          category: 'phased-milestone',
          diagnosis: 'Followers ignore expansion press releases that you can cancel cheaply.',
          action: 'Sign public take-or-pay equipment and land contracts before rivals complete board approvals.',
          expectedImpact: 'Locks in Stackelberg equilibrium (18, 9) and forces rivals to scale down.',
        },
        {
          id: 'lever-st-matchmaker',
          title: 'As Follower: Change the Rules or Pre-Commit Before the Leader Moves',
          category: 'framing',
          diagnosis: 'Accepting the follower role cuts profit nearly in half ($9 vs. $16).',
          action: 'Differentiate product specs or lock up key distribution channels early so Leader cannot box you out.',
          expectedImpact: 'Breaks the pure homogeneous-good Stackelberg trap.',
        },
      ],
    },
  },

  // =========================================================================
  // 6. REPEATED GAMES & COOPERATION (Lectures 21–22)
  // =========================================================================
  {
    id: 'yale-repeated-pd',
    lectureRef: 'Lecture 21',
    category: 'repeated',
    categoryLabel: 'Repeated Games',
    title: "Finite vs. Infinitely Repeated Prisoner's Dilemma",
    blindTitle: 'Fixed 10-Quarter Contract vs. Indefinite Alliance',
    prompt:
      'Two supply-chain partners play a Prisoner’s Dilemma every quarter: mutual cooperation earns $3M/quarter, unilateral cheating grabs $5M once (sticking partner with $0), and mutual defection earns $1M/quarter. Compare (1) a fixed 10-quarter joint venture with a hard termination date vs. (2) an indefinite alliance with continuation probability δ each quarter. When can rational partners sustain ongoing cooperation?',
    choices: [
      {
        id: 'a',
        label: 'Cooperation survives in the fixed 10-quarter deal until Quarter 9, then breaks down only on Quarter 10',
        description: 'Nine future quarters are plenty to deter cheating early on.',
      },
      {
        id: 'b',
        label: 'A fixed known end-date unravels backward to defection on Quarter 1; only an indefinite horizon with sufficient patience (δ ≥ 0.5) sustains cooperation via Grim Trigger or Tit-for-Tat',
        description: 'Without an unknown end date, backward induction kills Quarter 10, then 9, all the way to 1; indefinite play lets future gains outweigh a one-time grab.',
      },
      {
        id: 'c',
        label: 'Cooperation can never survive in any repeated Prisoner’s Dilemma regardless of horizon',
        description: 'Because defection dominates each quarter, repeating the game never changes the outcome.',
      },
    ],
    factorChecklist: ['dominant-strategy', 'repeated-horizon', 'credible-commitment'],
    factorExplanations: {
      'dominant-strategy':
        'Applies inside every single stage game: Defection strictly dominates cooperation in any isolated quarter (5 > 3 and 1 > 0).',
      'timing-sequential':
        'Does not apply within a single quarter (moves are simultaneous), though backward induction across a known finite deadline drives finite unraveling.',
      'repeated-horizon':
        'Applies (central engine): Only an indefinite/infinite shadow of the future with δ ≥ 0.5 lets future cooperation profits beat a one-shot $2M defection windfall.',
      'credible-commitment':
        'Applies: Sustaining cooperation requires a subgame-perfect punishment rule (like Grim Trigger reverting to the Nash equilibrium Defect-Defect forever) that is credible to execute if betrayed.',
      'asymmetric-info':
        'Does not apply in the baseline Folk Theorem (though noisy monitoring requires forgiving triggers like Tit-for-Two-Tats).',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'A known finite horizon unravels completely from Quarter 10 back to Quarter 1! In an indefinite alliance, Grim Trigger sustains perpetual cooperation if and only if δ ≥ 0.50.',
      proof:
        'Finite 10 quarters: in Quarter 10 there is no tomorrow, so both defect. Knowing Quarter 10 is fixed, Quarter 9 has no leverage, unraveling all the way to Quarter 1! Indefinite horizon with continuation/discount factor δ: Cooperating forever yields 3/(1 - δ). Deviating today then facing permanent Nash punishment (1 forever) yields 5 + δ·1/(1 - δ). Cooperation holds iff 3/(1 - δ) ≥ 5 + δ/(1 - δ) ⇔ 3 ≥ 5 - 4δ ⇔ δ ≥ 0.50.',
    },
    solutionConcept: 'Folk Theorem, Finite Unraveling & Grim Trigger (δ ≥ 0.5)',
    keyLesson:
      'Never advertise an irrevocable final end-date on a trust-based partnership—keep renewal open-ended, make interactions frequent (higher δ), and pair forgiveness with swift, credible reciprocity.',
    commonTrap:
      'Assuming a 5-year fixed contract builds trust automatically; as the non-renewable exit approaches, "end-game opportunism" flares up unless renewal options or escrows bridge the final mile.',
    executiveAnalogy:
      'Auto-renewing SaaS enterprise agreements, rolling multi-year supplier scorecards, and OPEC quota discipline: cooperation holds while future margins dwarf short-term cheating.',
    warRoomModel: {
      id: 'yale-repeated-pd',
      title: "Finite vs. Infinitely Repeated Prisoner's Dilemma",
      subtitle: 'Yale ECON 159 · Lecture 21 · Supergame Reduced Form (δ = 0.75, NPV Multiplier = 4×)',
      summary:
        'Reduced normal form of the infinitely repeated Prisoner’s Dilemma at δ = 0.75: compares Grim Trigger vs. Always Defect, showing how mutual cooperation (12, 12) becomes a stable Nash equilibrium alongside (4, 4).',
      archetype: 'stag-hunt',
      archetypeLabel: 'Infinitely Repeated PD (Folk Theorem)',
      timeHorizon: 'repeated',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Alliance Partner A (You)',
        role: 'Long-Term Strategic Partner (δ = 0.75)',
        batna: 'Trigger permanent defection (NPV $4M) immediately if partner cheats.',
      },
      colPlayer: {
        id: 'col',
        name: 'Alliance Partner B (Counterpart)',
        role: 'Long-Term Strategic Partner (δ = 0.75)',
        batna: 'Cooperate for $12M NPV rather than grab $8M via a one-time betrayal.',
      },
      rowStrategies: [
        { id: 'r-grim', label: 'Grim Trigger (Cooperate Until Betrayed)', summary: 'Earns $12M NPV vs. Grim; drops to $3M NPV if ambushed once.' },
        { id: 'r-alld', label: 'Always Defect (Short-Term Grab)', summary: 'Grabs $5M once + $3M future ($8M NPV) vs. Grim; $4M vs. Defect.' },
      ],
      colStrategies: [
        { id: 'c-grim', label: 'Grim Trigger (Cooperate Until Betrayed)', summary: 'Sustains cooperation while δ ≥ 0.50.' },
        { id: 'c-alld', label: 'Always Defect (Short-Term Grab)', summary: 'Myopic stage-game defection.' },
      ],
      payoffs: [
        [
          makeCell(12, 12, 'Folk Theorem Equilibrium: perpetual cooperation yields $12M NPV each (beats $8M deviation!).', 'high', 1),
          makeCell(3, 8, 'One-quarter ambush: you take $0 today then punish forever ($3M NPV); traitor nets $8M.', 'high', 1),
        ],
        [
          makeCell(8, 3, 'Short-term betrayal nets $5M + $3M discounted punishment ($8M < $12M cooperative NPV).', 'high', 1),
          makeCell(4, 4, 'Trust-breakdown Nash equilibrium: perpetual mutual defection yields $4M NPV each.', 'high', 1),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-horizon',
          name: 'Continuation Probability / Renewal Horizon (δ)',
          alignedWith: 'external',
          power: 'If termination risk pushes δ below 0.50, cooperative NPV drops below $8M and trust collapses instantly.',
          redLine: 'Announcing a hard final exit date sends δ → 0 on the last period and unravels the deal.',
        },
      ],
      incentives: [
        {
          id: 'inc-rpd-row',
          player: 'row',
          label: 'Long-Term Cooperative Rent ($12M vs. $8M Cheat)',
          weight: 'primary',
          description: 'Patience (δ = 0.75 > 0.50) turns a Prisoner’s Dilemma into a Stag Hunt!',
        },
        {
          id: 'inc-rpd-col',
          player: 'col',
          label: 'Credibility of Permanent Punishment',
          weight: 'primary',
          description: 'Grim Trigger is subgame-perfect because Defect-Defect is itself a Nash equilibrium.',
        },
      ],
      credibilityNotes: [
        'Supergame normal form at δ = 0.75: NPV(Cooperate) = 3/(1-0.75) = 12; NPV(Cheat) = 5 + 0.75×4 = 8.',
        'Drag the Horizon Shortening slider past 4 (pushing δ below 0.50) to watch cooperation collapse right back into a one-shot PD!',
      ],
      sliders: [
        {
          id: 'horizon-decay',
          label: 'End-Game / Termination Risk (Erodes Future Value)',
          description: 'Simulates falling δ (shorter horizon or higher interest rates) eroding cooperative NPV relative to one-time betrayal.',
          min: 0,
          max: 8,
          step: 1,
          defaultValue: 0,
          unit: '$M',
          lowLabel: 'Indefinite (δ = 0.75)',
          highLabel: 'Near-Endgame (δ < 0.35)',
          impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -1, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-rpd-evergreen',
          title: 'Replace Fixed End-Dates with Evergreen Auto-Renewal',
          category: 'phased-milestone',
          diagnosis: 'Known final quarters trigger backward-induction unraveling.',
          action: 'Structure rolling 12-month renewals with frequent quarterly settlement checkpoints (raising effective δ).',
          expectedImpact: 'Keeps δ safely above 0.50 so cooperation remains strictly self-enforcing.',
        },
        {
          id: 'lever-rpd-tft',
          title: 'Use Forgiving Reciprocity (Tit-for-Tat) Under Noisy Monitoring',
          category: 'conditional-concession',
          diagnosis: 'Pure Grim Trigger permanently destroys $12M in value over a single accidental misunderstanding.',
          action: 'Establish a pre-agreed 1-quarter cure period followed by proportionate retaliation and a path back to cooperation.',
          expectedImpact: 'Preserves deterrence while preventing accidental value-destroying trade wars.',
        },
      ],
    },
  },

  {
    id: 'yale-repeated-moral-hazard',
    lectureRef: 'Lecture 22',
    category: 'repeated',
    categoryLabel: 'Repeated Games',
    title: 'Repeated Moral Hazard & Outsourcing',
    blindTitle: 'Paying a Supplier Above Market to Prevent Corner-Cutting',
    prompt:
      'Your brand outsources manufacturing to an overseas supplier who can either invest in High Quality (cost $20/unit) or quietly cut corners (cost $0, caught only probabilistically by audits). If you squeeze the supplier down to their bare $20 break-even price, they earn $0 ongoing profit—so firing them upon catching a defect hurts them zero! How do you make High Quality self-enforcing?',
    choices: [
      {
        id: 'a',
        label: 'Squeeze price to $20 and rely on threatening to fire them if an audit fails',
        description: 'Competitive bidding guarantees minimum cost while termination threats ensure quality.',
      },
      {
        id: 'b',
        label: 'Pay an above-market "efficiency premium" paired with audits and immediate termination upon shirking',
        description: 'Giving the supplier lucrative ongoing margin creates a valuable prize they forfeit forever if caught cutting corners.',
      },
      {
        id: 'c',
        label: 'Drop audits completely and pay a generous bonus upfront',
        description: 'Generosity alone eliminates any incentive to cut corners without monitoring.',
      },
    ],
    factorChecklist: ['repeated-horizon', 'credible-commitment', 'asymmetric-info'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Supplier’s optimal move flips between High Quality and Shirking depending on the contract margin and audit probability.',
      'timing-sequential':
        'Does not apply as the primary driver within a stage (though the buyer sets contract terms before the supplier selects hidden effort).',
      'repeated-horizon':
        'Applies: Without a repeated stream of future profitable orders, firing a cheating supplier imposes zero penalty.',
      'credible-commitment':
        'Applies: Paying an efficiency premium only deters shirking when paired with a credible threat to terminate the contract permanently if defects surface.',
      'asymmetric-info':
        'Applies (Moral Hazard / Hidden Action): The buyer cannot directly observe factory effort in real time and relies on imperfect quality audits.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Pay an above-market efficiency premium ("relational rent") backed by audits and termination—you cannot punish a supplier with firing unless keeping your business is genuinely lucrative!',
      proof:
        'Shapiro-Stiglitz / Polak Lecture 22 Efficiency Wage condition: Let p be audit detection probability, δ the discount factor, c the quality cost, and R = (Price - c) the per-period rent. Complying pays R/(1 - δ). Shirking saves c today but risks termination with probability p, losing future rent δ·R/(1 - δ). No-shirking requires R ≥ c·(1 - δ)/(p·δ) > 0! At competitive break-even (R = 0), shirking is ALWAYS strictly optimal.',
    },
    solutionConcept: 'Efficiency Wages / Relational Contracting under Repeated Moral Hazard',
    keyLesson:
      'Squeezing a critical supplier or employee down to zero surplus destroys your own leverage—sometimes paying ABOVE market is the cheapest way to guarantee unobservable quality.',
    commonTrap:
      'Running reverse-price auctions that grind vendors to bare marginal cost, then wondering why quality mysteriously collapses despite tough termination clauses.',
    executiveAnalogy:
      'Costco’s above-market retail wages (low turnover, high trust), Toyota’s long-term Tier-1 supplier margins, and Apple’s lucrative Foxconn contracts backed by strict audit compliance.',
    warRoomModel: {
      id: 'yale-repeated-moral-hazard',
      title: 'Repeated Moral Hazard & Outsourcing',
      subtitle: 'Yale ECON 159 · Lecture 22 · Efficiency-Wage Relational Contract (Strategic Form)',
      summary:
        'Strategic-form reduction of Shapiro-Stiglitz / Polak repeated outsourcing: Buyer’s above-cost Efficiency Premium ($32) unlocks high-quality compliance (18, 12), whereas squeezing to bare cost ($20) guarantees shirking (-10, 6).',
      archetype: 'commitment-problem',
      archetypeLabel: 'Repeated Moral Hazard (Efficiency Wage)',
      timeHorizon: 'repeated',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Brand Buyer (You)',
        role: 'Outsourcing Principal',
        batna: 'Pay Efficiency Premium + Audit ($18 NPV) rather than suffer recall catastrophe (-$10).',
      },
      colPlayer: {
        id: 'col',
        name: 'Contract Manufacturer',
        role: 'Agent Choosing Hidden Quality',
        batna: 'Deliver High Quality to protect $12M ongoing contract rent rather than grab $8M once and get fired.',
      },
      rowStrategies: [
        { id: 'r-prem', label: 'Pay Efficiency Premium + Audit', summary: 'Shares profitable rent so losing the contract genuinely hurts.' },
        { id: 'r-bare', label: 'Squeeze to Bare-Cost Price', summary: 'Zero ongoing rent—removes all supplier incentive to maintain quality.' },
      ],
      colStrategies: [
        { id: 'c-cond', label: 'Conditional High Quality (If Paid Premium)', summary: 'Delivers top quality under premium; shirks if squeezed to $0 margin.' },
        { id: 'c-shirk', label: 'Always Shirk / Cut Corners', summary: 'Grabs short-term cost savings until caught and terminated.' },
      ],
      payoffs: [
        [
          makeCell(18, 12, 'Subgame Perfect Efficiency-Wage Equilibrium: supplier guards $12 rent by maintaining quality!', 'high', 1.5),
          makeCell(-14, 8, 'Caught shirking: brand suffers recall (-14), terminates supplier (8 < 12 future rent).', 'high', 2),
        ],
        [
          makeCell(-10, 6, 'Squeezed to bare cost: supplier has zero future rent to lose and cuts corners.', 'high', 1.5),
          makeCell(-10, 6, 'Low-trust trap Nash equilibrium: bare pricing guarantees poor quality.', 'high', 1.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-qa-audit',
          name: 'Independent Quality Assurance Audits',
          alignedWith: 'row',
          power: 'Sets detection probability p; without credible detection, even high margins cannot deter shirking.',
          redLine: 'Paying a premium WITHOUT auditing hands free profit to a shirking vendor.',
        },
      ],
      incentives: [
        {
          id: 'inc-rmh-row',
          player: 'row',
          label: 'Brand Protection ($18 vs. -$10 Recall)',
          weight: 'primary',
          description: 'Sharing a $12 margin is far cheaper than absorbing defective-product recalls.',
        },
        {
          id: 'inc-rmh-col',
          player: 'col',
          label: 'Preserving Future Relational Rent ($12 > $8)',
          weight: 'primary',
          description: 'High Quality wins strictly when ongoing discounted rent outweighs one-shot corner-cutting.',
        },
      ],
      credibilityNotes: [
        'Repeated moral-hazard game mapped to normal form via Supplier’s contingent compliance rule.',
        'Slide Audit Weakness below -4 to watch even the Efficiency Premium fail once shirking goes undetected!',
      ],
      sliders: [
        {
          id: 'audit-strength',
          label: 'Audit Detection Strength (Negative = Weak Audits)',
          description: 'Shifts Supplier’s expected payoff from shirking under a premium contract (stronger audits slash cheating gains).',
          min: -6,
          max: 6,
          step: 2,
          defaultValue: 0,
          unit: 'pts',
          lowLabel: 'Lax Audits (-6)',
          highLabel: 'Tight Audits (+6)',
          impacts: [{ rowIndex: 0, colIndex: 1, colDeltaPerUnit: -1 }],
        },
      ],
      levers: [
        {
          id: 'lever-rmh-rent',
          title: 'Build Protected Margin Into Critical Vendor Contracts',
          category: 'side-payment',
          diagnosis: 'Zero-margin contracts make firing an empty threat.',
          action: 'Pay a structured 10–15% relational quality premium tied to clean quarterly audits and automatic renewal.',
          expectedImpact: 'Creates a valuable ongoing annuity that makes high quality self-enforcing.',
        },
        {
          id: 'lever-rmh-audit',
          title: 'Pair Relational Rent with Unannounced Spot Audits',
          category: 'third-party-guarantor',
          diagnosis: 'High margins without detection probability p > 0 invite quiet shirking.',
          action: 'Deploy randomized third-party inspections with automatic contract forfeiture on verified breaches.',
          expectedImpact: 'Lowers the required efficiency wage while keeping compliance rock-solid.',
        },
      ],
    },
  },

  // =========================================================================
  // 7. ASYMMETRIC INFORMATION (Lectures 23–24)
  // =========================================================================
  {
    id: 'yale-spence-signaling',
    lectureRef: 'Lecture 23',
    category: 'asymmetric-info',
    categoryLabel: 'Asymmetric Information',
    title: 'Spence Education-Signaling Game',
    blindTitle: 'Proving Talent to a Skeptical Employer',
    prompt:
      'Employers cannot tell at hiring whether a candidate is High-Productivity (worth $100k) or Low-Productivity (worth $50k). Suppose an elite credential adds ZERO actual job skills—but costs a High-type $20k in tuition/effort while costing a Low-type $60k. Why would High-types still rationally invest $20k in a "useless" credential, and what single condition makes it credible?',
    choices: [
      {
        id: 'a',
        label: 'Nobody gets the credential because rational people never pay $20k for zero skill improvement',
        description: 'If education adds no productivity, employers ignore it completely.',
      },
      {
        id: 'b',
        label: 'High-types earn the credential and Low-types skip it—precisely because the credential is much costlier for Low-types to fake (Single-Crossing Property)',
        description: 'High-types net $80k > $50k by signaling, while Low-types net $40k < $50k and refuse to mimic, allowing clean separation.',
      },
      {
        id: 'c',
        label: 'Both High- and Low-types earn the credential so nobody gets left behind',
        description: 'Because the $50k wage gap is huge, Low-types will always copy High-types.',
      },
    ],
    factorChecklist: ['timing-sequential', 'asymmetric-info'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply: Whether earning the credential pays off depends on the employer’s equilibrium wage beliefs.',
      'timing-sequential':
        'Applies: The informed candidate (Sender) chooses education FIRST; the uninformed employer (Receiver) observes the signal, updates beliefs via Bayes’ rule, and sets wages.',
      'repeated-horizon':
        'Does not apply: One-shot hiring market under asymmetric information.',
      'credible-commitment':
        'Does not apply in the burning-boats sense—credibility here comes from differential signaling cost (Single-Crossing), not locking away an action.',
      'asymmetric-info':
        'Applies (core mechanism): Candidates hold private knowledge of their own productivity; costly signals bridge the information gap.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'A Separating Perfect Bayesian Equilibrium emerges where High-types earn the credential and Low-types skip it—because the Single-Crossing Property makes faking unprofitable for Low-types!',
      proof:
        'Suppose Employer pays $100k with credential and $50k without. High-type compares $100k - $20k = $80k (credential) vs. $50k (skip) → gets credential! Low-type compares $100k - $60k = $40k (credential) vs. $50k (skip) → skips! Employer’s beliefs are 100% confirmed. Crucially, notice the social-waste paradox: a pooling equilibrium where nobody gets the credential pays $75k average (higher than the $65k separating average!), yet High-types still signal to escape the $75k pool.',
    },
    solutionConcept: 'Perfect Bayesian Equilibrium (Separating vs. Pooling) & Single-Crossing Property',
    keyLesson:
      'Words are cheap—credible signals MUST be strictly cheaper for high-quality actors to produce than for low-quality imitators to fake.',
    commonTrap:
      'Relying on "cheap talk" claims ("we’re a top-tier vendor!") OR adopting a signal that is equally cheap for bad actors to copy, which collapses separation into a noisy pool.',
    executiveAnalogy:
      'Generous product warranties (cheap for reliable manufacturers, ruinous for lemons), equity lock-ups by founders, and lavish brand advertising signaling long-run product confidence.',
    warRoomModel: {
      id: 'yale-spence-signaling',
      title: 'Spence Education-Signaling Game',
      subtitle: 'Yale ECON 159 · Lecture 23 · Separating vs. Pooling Bayesian Equilibria (Normal Form)',
      summary:
        'Strategic-form expected-payoff representation of Spence’s job-market signaling (50/50 prior): illustrates both the Separating equilibrium (65, 20) and the Pareto-cheaper Pooling equilibrium (75, 12).',
      archetype: 'asymmetric-negotiation',
      archetypeLabel: 'Spence Signaling (Bayesian)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Candidate Pool (Informed Sender)',
        role: '50% High ($100k) / 50% Low ($50k) Types',
        batna: 'Separate via costly degree (avg net $65k) if employers pay $100k/$50k; Pool ($75k) if flat wage.',
      },
      colPlayer: {
        id: 'col',
        name: 'Employer (Uninformed Receiver)',
        role: 'Wage Setter Observing Credentials',
        batna: 'Screen accurately (+20 match surplus) when candidates separate; pay pooled $75k (+12) otherwise.',
      },
      rowStrategies: [
        { id: 'r-sep', label: 'Separate (High Signals, Low Skips)', summary: 'High pays $20k to earn $100k; Low skips for $50k (avg $65k).' },
        { id: 'r-pool', label: 'Pool (Neither Pays for Signal)', summary: 'Saves all signaling cost; earns $75k if Employer pools, $50k if skeptical.' },
      ],
      colStrategies: [
        { id: 'c-screen', label: 'Screen ($100k w/ Signal, $50k w/o)', summary: 'Rewards credible signal; penalizes unsignaled types.' },
        { id: 'c-flat', label: 'Pay Flat Pooled Wage ($75k)', summary: 'Ignores credential and pays population average.' },
      ],
      payoffs: [
        [
          makeCell(65, 20, 'Separating Equilibrium: clean sorting (+20 employer match), but candidates spend $10k avg signaling waste.', 'high', 2),
          makeCell(65, 5, 'High types waste $20k tuition when employer ignores the credential anyway.', 'high', 2),
        ],
        [
          makeCell(50, 10, 'Unrewarded pooling: skeptical employer pays $50k to everyone without a signal.', 'high', 2),
          makeCell(75, 12, 'Pooling Equilibrium: zero wasted tuition ($75k avg), lower sorting accuracy (+12).', 'high', 2),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-single-crossing',
          name: 'Single-Crossing Cost Differential ($20k vs. $60k)',
          alignedWith: 'external',
          power: 'If Low-type cost drops below $50k, Low types mimic High types and the Separating equilibrium collapses.',
          redLine: 'Credential inflation erodes signaling power whenever faking becomes cheap.',
        },
      ],
      incentives: [
        {
          id: 'inc-sp-row',
          player: 'row',
          label: 'High-Type Escape From Pooled Wage ($80k > $75k)',
          weight: 'primary',
          description: 'High types individually benefit from signaling even though society spends deadweight signaling costs.',
        },
        {
          id: 'inc-sp-col',
          player: 'col',
          label: 'Accurate Talent-to-Role Matching (+20 vs. +12)',
          weight: 'primary',
          description: 'Employers gladly reward costly signals that cleanly filter out low-productivity hires.',
        },
      ],
      credibilityNotes: [
        'Sequential Bayesian signaling game mapped to expected-payoff normal form across a 50/50 type prior.',
        'Increase High-Type Signaling Cost on the slider past +30 to see separation become too costly to sustain!',
      ],
      sliders: [
        {
          id: 'signaling-cost',
          label: 'Extra Signaling Friction / Credential Cost ($k)',
          description: 'Raises the deadweight cost paid by High types to earn the signal (erodes average separating net utility by 0.5×).',
          min: -10,
          max: 40,
          step: 5,
          defaultValue: 0,
          unit: '$k',
          lowLabel: 'Cheaper Signal (-$10k)',
          highLabel: 'Prohibitive Cost (+$40k)',
          impacts: [{ rowIndex: 0, rowDeltaPerUnit: -0.5 }],
        },
      ],
      levers: [
        {
          id: 'lever-sp-warranty',
          title: 'Offer Performance Guarantees That Lemons Cannot Afford to Copy',
          category: 'downside-protection',
          diagnosis: 'Prospects discount quality claims when weak competitors use identical marketing language.',
          action: 'Offer an SLA money-back warranty or outcome-based fee structure that only high-quality teams can deliver profitably.',
          expectedImpact: 'Satisfies Single-Crossing and commands premium Separating pricing immediately.',
        },
        {
          id: 'lever-sp-screen',
          title: 'As Buyer: Design a Screening Menu (Rothschild-Stiglitz)',
          category: 'conditional-concession',
          diagnosis: 'Flat pricing attracts adverse selection while overpaying weak counterparties.',
          action: 'Offer two contracts—a lower fixed fee vs. a higher success-linked payout—so counterparties self-reveal their true quality.',
          expectedImpact: 'Extracts truthful separation without waiting for expensive external credentials.',
        },
      ],
    },
  },

  {
    id: 'yale-informational-unraveling',
    lectureRef: 'Lecture 23',
    category: 'asymmetric-info',
    categoryLabel: 'Asymmetric Information',
    title: 'Informational Unraveling (Revealing Costs in Cournot)',
    blindTitle: 'Why Staying Silent Signals the Worst News',
    prompt:
      'A seller holds verifiable private proof of product quality—equally likely to be Grade A ($100), Grade B ($70), or Grade C ($40). Disclosing certified test results costs almost nothing ($1), or the seller can stay silent. Buyers value any silent seller at the average of whoever chooses to stay silent. Should a Grade B seller stay quiet to blend in with Grade A?',
    choices: [
      {
        id: 'a',
        label: 'Yes—Grade B stays silent so buyers pay the overall $70 market average',
        description: 'Only Grade C has anything to hide, so Grade B benefits from silence.',
      },
      {
        id: 'b',
        label: 'No—silence unravels completely: Grade A discloses first, dropping the silent pool to {B, C} ($55), which forces Grade B to disclose too so silence exposes Grade C!',
        description: 'Skeptical buyers correctly infer that anyone who declines cheap verification must be hiding the worst type.',
      },
      {
        id: 'c',
        label: 'No seller ever discloses because verification costs $1',
        description: 'Any positive verification cost prevents all types from disclosing.',
      },
    ],
    factorChecklist: ['timing-sequential', 'asymmetric-info'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply to Grade B initially: Grade B only discloses AFTER inferring that Grade A will disclose and drag down the silent pool.',
      'timing-sequential':
        'Applies: Seller chooses whether to disclose verifiable data FIRST; Buyer observes silence or proof, updates beliefs, and sets price.',
      'repeated-horizon':
        'Does not apply: Unraveling occurs completely inside a single transaction.',
      'credible-commitment':
        'Does not apply: Credibility here relies on verifiable third-party certification ("hard information" that cannot be faked, unlike cheap talk).',
      'asymmetric-info':
        'Applies (Milgrom-Grossman Unraveling Theorem): Private verifiable quality plus rational buyer skepticism unravels silence all the way to the bottom type.',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Full disclosure unravels all the way down! Grade A discloses to beat the $70 pool, leaving silent average at $55—forcing Grade B ($70 - $1 = $69 > $55) to disclose too, leaving silence uniquely signaling Grade C ($40)!',
      proof:
        'Start from all-silent (buyer pays average $70). Grade A earns $100 - $1 = $99 > $70 by certifying → Grade A ALWAYS discloses! Now buyers know silence means {B, C}, dropping silent price to ($70 + $40)/2 = $55. Grade B earns $70 - $1 = $69 > $55 → Grade B ALWAYS discloses! Now buyers infer silence = Grade C ($40). The same unraveling explains why low-cost Cournot firms certify costs and why restaurants post hygiene "A" grades.',
    },
    solutionConcept: 'Grossman-Milgrom Unraveling Theorem & Verifiable Disclosure',
    keyLesson:
      'When cheap, verifiable proof exists, "no comment" is NOT neutral—rational counterparties assume silence conceals the bottom of the distribution.',
    commonTrap:
      'Withholding verifiable due-diligence metrics during M&A or fundraising thinking buyers will assume you’re "average"; skeptical buyers price non-disclosure at the worst-case floor.',
    executiveAnalogy:
      'SOC-2 security audits, audited financial statements, Carfax reports, and restaurant health-grade placards: once top performers certify, mid-tier firms must certify too or be priced like lemons.',
    warRoomModel: {
      id: 'yale-informational-unraveling',
      title: 'Informational Unraveling (Revealing Costs in Cournot)',
      subtitle: 'Yale ECON 159 · Lecture 23 · Verifiable Disclosure Unraveling (Strategic Form)',
      summary:
        'Maps the Grossman-Milgrom Unraveling Theorem (Grades A=$100, B=$70, C=$40; verification cost $1) into strategic form, showing Full Unraveling (Disclose A & B, Skeptical Buyer) as the unique Nash equilibrium.',
      archetype: 'asymmetric-negotiation',
      archetypeLabel: 'Informational Unraveling (Bayesian)',
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Informed Seller (You)',
        role: 'Holder of Verifiable Quality (A=$100, B=$70, C=$40)',
        batna: 'Disclose A and B (expected revenue $69) so skeptical buyers don’t lump Grade B with Grade C.',
      },
      colPlayer: {
        id: 'col',
        name: 'Skeptical Buyer',
        role: 'Valuation Pricer Interpreting Silence',
        batna: 'Assume silent sellers are Grade C ($40) to avoid systematic overpayment.',
      },
      rowStrategies: [
        { id: 'r-full', label: 'Disclose A & B (Full Unraveling)', summary: 'A gets $99, B gets $69, C gets $40 (avg $69).' },
        { id: 'r-only-a', label: 'Disclose Only Grade A', summary: 'Leaves Grade B stranded in the silent $40 pool (avg $60).' },
        { id: 'r-silent', label: 'Stay Silent for All Grades', summary: 'Skeptical buyer prices everyone at $40 floor.' },
      ],
      colStrategies: [
        { id: 'c-skeptical', label: 'Skeptical (Price Silence = Grade C)', summary: 'Rational Bayesian pricing that triggers full unraveling.' },
        { id: 'c-naive', label: 'Naive (Price Silence = Average)', summary: 'Overpays silent Grade C sellers; exploited by selective disclosure.' },
      ],
      payoffs: [
        [
          makeCell(69, 20, 'Unique Unraveling Equilibrium: A & B certify; silence cleanly reveals Grade C.', 'high', 1),
          makeCell(78, 8, 'Naive buyer gets burned paying $65 for silent Grade C units.', 'high', 2),
        ],
        [
          makeCell(60, 14, 'Grade B suffers a $29 penalty by staying silent against a skeptical buyer.', 'high', 1.5),
          makeCell(70, 12, 'Partial unraveling only survives if buyer fails to update beliefs fully.', 'high', 1.5),
        ],
        [
          makeCell(40, 10, 'Severe market collapse: skeptical buyer prices all silent sellers at $40.', 'high', 1.5),
          makeCell(70, 15, 'Unstable naive pool: Grade A immediately breaks away for $99!', 'high', 1.5),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-auditor',
          name: 'Third-Party Certifier / Verification Cost',
          alignedWith: 'external',
          power: 'Unraveling breaks down ONLY if certification is prohibitively expensive or buyers are unsure whether the seller actually possesses proof.',
          redLine: 'Once verification fees exceed ~$20, Grade B stops disclosing and partial silence survives.',
        },
      ],
      incentives: [
        {
          id: 'inc-iu-row',
          player: 'row',
          label: 'Separating Above the Silent Pool Average',
          weight: 'primary',
          description: 'Any type strictly above the silent average minus verification cost profits by disclosing.',
        },
        {
          id: 'inc-iu-col',
          player: 'col',
          label: 'Adverse-Selection Protection (+20 vs. +8)',
          weight: 'primary',
          description: 'Pricing silence skeptically eliminates overpayment to hidden lemons.',
        },
      ],
      credibilityNotes: [
        'Sequential verifiable-disclosure game mapped to expected-payoff normal form across uniform {A, B, C} grades.',
        'Raise Certification Cost past $20 on the slider to see when verification friction halts unraveling!',
      ],
      sliders: [
        {
          id: 'audit-fee',
          label: 'Third-Party Certification / Audit Cost ($)',
          description: 'Increases the out-of-pocket fee required to prove quality credibly (reduces disclosing sellers’ net revenue).',
          min: 1,
          max: 31,
          step: 5,
          defaultValue: 1,
          unit: '$',
          lowLabel: 'Cheap Proof ($1)',
          highLabel: 'Expensive Audit ($31)',
          impacts: [
            { rowIndex: 0, rowDeltaPerUnit: -0.67 },
            { rowIndex: 1, rowDeltaPerUnit: -0.33 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-iu-proactive',
          title: 'Disclose Verifiable Mid-Tier Metrics Proactively',
          category: 'framing',
          diagnosis: 'Hiding "Grade B" numbers causes sophisticated buyers to price you as "Grade C."',
          action: 'Release audited unit economics early with context rather than leaving blank cells in the data room.',
          expectedImpact: 'Captures $69 fair value instead of getting discounted to the $40 lemon floor.',
        },
        {
          id: 'lever-iu-cheap-audit',
          title: 'As Buyer: Subsidize Third-Party Verification to Force Unraveling',
          category: 'third-party-guarantor',
          diagnosis: 'High audit fees give weak sellers cover to hide behind silence.',
          action: 'Offer standardized, low-cost vendor assessments so top and mid-tier suppliers rush to certify.',
          expectedImpact: 'Forces complete market transparency and exposes hidden risks automatically.',
        },
      ],
    },
  },

  {
    id: 'yale-auctions-winners-curse',
    lectureRef: 'Lecture 24',
    category: 'asymmetric-info',
    categoryLabel: 'Asymmetric Information',
    title: "Auctions & the Winner's Curse",
    blindTitle: 'Bidding on an Oil Lease with Noisy Estimates',
    prompt:
      'Ten competing oil companies bid in a sealed-bid auction for offshore drilling rights whose true value V is identical for everyone, but unknown. Each company’s geologist produces an unbiased estimate centered on V (some too high, some too low). If every company bids right near its own geologist’s unbiased estimate, what happens to whichever company wins the auction?',
    choices: [
      {
        id: 'a',
        label: 'Because each geologist’s estimate is unbiased, the winning firm breaks even on average',
        description: 'Unbiased estimates guarantee that errors cancel out across winning bids.',
      },
      {
        id: 'b',
        label: 'The winner systematically loses money ("Winner’s Curse") because winning proves your geologist was the MOST overly optimistic of all 10 bidders—so you must shade your bid downward!',
        description: 'Winning is bad news about everyone else’s signals; rational bidders condition on the event of winning before setting their bid.',
      },
      {
        id: 'c',
        label: 'You should bid ABOVE your geologist’s estimate to outbid all nine rivals',
        description: 'More competitors always justify bidding more aggressively.',
      },
    ],
    factorChecklist: ['asymmetric-info'],
    factorExplanations: {
      'dominant-strategy':
        'Does not apply in first-price common-value auctions (unlike private-value Vickrey second-price auctions where truthful bidding is weakly dominant, common-value auctions require shading based on opponent strategies!).',
      'timing-sequential':
        'Does not apply in sealed-bid auctions: All 10 bids are submitted simultaneously (though open ascending English auctions reveal rivals’ dropouts sequentially, easing the Winner’s Curse).',
      'repeated-horizon':
        'Does not apply: Single offshore lease auction.',
      'credible-commitment':
        'Does not apply: The auction rules bind all bids automatically.',
      'asymmetric-info':
        'Applies (Adverse Selection in Bidding): Dispersed private estimates about a shared true value mean winning itself conveys negative information—everyone else estimated lower than you did!',
    },
    idealAnswer: {
      choiceId: 'b',
      summary: 'Shade your bid aggressively BELOW your own estimate! Even with unbiased geologists, winning means you drew the highest (most optimistic) estimation error in the room—causing naive bidders to overpay systematically.',
      proof:
        'Condition on the event of winning: E[V | X_i = x] = x (unbiased), BUT E[V | X_i = x AND X_i = max(X_1, ..., X_10)] << x! The more bidders N in the auction (and the noisier the signals), the larger the upward bias of the maximum order statistic—meaning rational bidders must shade MORE aggressively as competition increases (the exact opposite of naive intuition!).',
    },
    solutionConcept: "Common-Value Auctions, Bayesian Conditioning & the Winner's Curse",
    keyLesson:
      'Never ask "What do I think this asset is worth?"—ask "What is this asset worth GIVEN THAT EVERY OTHER INFORMED BIDDER REFUSED TO PAY MY PRICE?"',
    commonTrap:
      'Bidding MORE aggressively when more competitors enter a common-value auction (M&A bidding wars, free-agent sports contracts, spectrum auctions), accelerating straight into the Winner’s Curse.',
    executiveAnalogy:
      'Competitive M&A buyouts, NFL/MLB free-agency overpays, and oil/spectrum auctions: the acquirer who "wins" a crowded 10-bidder auction almost always had the most rose-tinted synergy spreadsheet.',
    warRoomModel: {
      id: 'yale-auctions-winners-curse',
      title: "Auctions & the Winner's Curse",
      subtitle: 'Yale ECON 159 · Lecture 24 · Common-Value Bidding & Rational Shading',
      summary:
        'Strategic-form common-value auction comparing Disciplined Shading (conditioning on winning) vs. Naive Unshaded Bidding, demonstrating why shading strictly dominates naive optimism.',
      archetype: 'asymmetric-negotiation',
      archetypeLabel: "Common-Value Auction (Winner's Curse)",
      timeHorizon: 'one-shot',
      isClassicTemplate: true,
      rowPlayer: {
        id: 'row',
        name: 'Your Exploration Firm',
        role: 'Common-Value Sealed Bidder',
        batna: 'Shade bid below private signal so winning still yields positive expected NPV (+4 to +12).',
      },
      colPlayer: {
        id: 'col',
        name: 'Competing Bidders',
        role: '9 Rivals Holding Noisy Estimates',
        batna: 'Condition bids on E[V | Win] to avoid catastrophic Winner’s Curse overpayment.',
      },
      rowStrategies: [
        { id: 'r-shade', label: 'Shade Bid (Condition on Winning)', summary: 'Accounts for order-statistic bias; positive profit against any rival.' },
        { id: 'r-naive', label: 'Bid Naive Estimate (No Shading)', summary: 'Wins frequently, but pays far above true oil reserves (-14 to -20).' },
      ],
      colStrategies: [
        { id: 'c-shade', label: 'Shade Bids (Rational Equilibrium)', summary: 'Disciplined Bayesian equilibrium bidding.' },
        { id: 'c-naive', label: 'Bid Naive Estimates (Overconfident)', summary: 'Suffers systematic Winner’s Curse losses.' },
      ],
      payoffs: [
        [
          makeCell(12, 12, 'Bayesian Nash Equilibrium: disciplined shading preserves positive expected rent (+12 each).', 'high', 2),
          makeCell(4, -14, 'Naive rival wins most auctions at inflated prices (-14); you win selectively at +4.', 'high', 2),
        ],
        [
          makeCell(-14, 4, 'Classic Winner’s Curse: you beat disciplined rivals by overpaying (-14 NPV).', 'high', 2),
          makeCell(-20, -20, 'Bidding-war meltdown: naive optimism guarantees severe overpayment whenever you win.', 'high', 3),
        ],
      ],
      vetoPlayers: [
        {
          id: 'vp-deal-fever',
          name: 'Investment Committee & Deal-Fever Bias',
          alignedWith: 'row',
          power: 'Can enforce pre-auction walk-away caps before competitive adrenaline overrides Bayesian shading.',
          redLine: 'Never raise a common-value bid simply because more uninformed bidders entered the room.',
        },
      ],
      incentives: [
        {
          id: 'inc-wc-row',
          player: 'row',
          label: 'Conditional Expected Profit E[V - Bid | Win]',
          weight: 'primary',
          description: 'Winning an auction is strictly informative—ignore that signal and your expected profit turns negative.',
        },
        {
          id: 'inc-wc-col',
          player: 'col',
          label: 'Signal Noise & Competitor Count (N)',
          weight: 'primary',
          description: 'Higher noise or more bidders pushes the highest estimate further above true value V.',
        },
      ],
      credibilityNotes: [
        'In common-value auctions, shading strictly dominates naive estimate bidding against both rational and naive rivals.',
        'Drag the Bidder Count / Signal Noise slider upward to watch Winner’s Curse losses deepen sharply on naive bids!',
      ],
      sliders: [
        {
          id: 'signal-noise',
          label: 'Extra Bidders / Valuation Noise Severity',
          description: 'Increases the estimation-error spread among competing bidders, punishing unshaded naive bids exponentially.',
          min: 0,
          max: 10,
          step: 2,
          defaultValue: 0,
          unit: 'lvl',
          lowLabel: 'Few Bidders (0)',
          highLabel: 'Crowded & Noisy (+10)',
          impacts: [
            { rowIndex: 1, rowDeltaPerUnit: -2 },
            { colIndex: 1, colDeltaPerUnit: -2 },
          ],
        },
      ],
      levers: [
        {
          id: 'lever-wc-shade',
          title: 'Mandate Explicit "If We Win" Haircuts in Every M&A Model',
          category: 'downside-protection',
          diagnosis: 'Deal teams value targets using unconditional forecasts that ignore why rival bidders dropped out.',
          action: 'Require every auction memo to compute E[Value | Winning against N rivals] and shade the cap accordingly.',
          expectedImpact: 'Eliminates negative-NPV trophy acquisitions (-14 → +12).',
        },
        {
          id: 'lever-wc-english',
          title: 'As Seller: Use Open Ascending Auctions + Share Diligence (Linkage Principle)',
          category: 'framing',
          diagnosis: 'Fear of the Winner’s Curse forces rational buyers to shade sealed bids heavily, hurting seller revenue.',
          action: 'Publish rigorous independent diligence reports and run an open ascending (English) auction.',
          expectedImpact: 'Shrinks bidder uncertainty, reduces rational shading, and maximizes final sale price (Milgrom-Weber).',
        },
      ],
    },
  },
] as const

export function getYaleDrillById(id: string): YaleGameDrill | undefined {
  return YALE_GAME_LIBRARY.find((drill) => drill.id === id)
}

export const ALL_FACTOR_IDS: readonly FactorId[] = [
  'dominant-strategy',
  'timing-sequential',
  'repeated-horizon',
  'credible-commitment',
  'asymmetric-info',
] as const
