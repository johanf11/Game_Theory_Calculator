import type {
  GameModel,
  Incentive,
  Lever,
  PayoffCell,
  PayoffRange,
  SensitivitySlider,
  SliderImpact,
  Strategy,
  VetoPlayer,
} from '../types/strategy.ts'

function cloneRange(range?: PayoffRange): PayoffRange | undefined {
  return range ? { ...range } : undefined
}

function cloneCell(cell: PayoffCell): PayoffCell {
  return {
    rowPayoff: cell.rowPayoff,
    colPayoff: cell.colPayoff,
    ...(cell.rowRange ? { rowRange: cloneRange(cell.rowRange) } : {}),
    ...(cell.colRange ? { colRange: cloneRange(cell.colRange) } : {}),
    ...(cell.confidence !== undefined ? { confidence: cell.confidence } : {}),
    ...(cell.note !== undefined ? { note: cell.note } : {}),
  }
}

/**
 * Returns a deep clone of a GameModel so interactive edits, sensitivity adjustments,
 * and intake mutations never corrupt the underlying scenario templates.
 */
export function cloneGameModel(model: GameModel): GameModel {
  return {
    id: model.id,
    title: model.title,
    subtitle: model.subtitle,
    summary: model.summary,
    archetype: model.archetype,
    archetypeLabel: model.archetypeLabel,
    timeHorizon: model.timeHorizon,
    ...(model.isClassicTemplate !== undefined
      ? { isClassicTemplate: model.isClassicTemplate }
      : {}),
    rowPlayer: { ...model.rowPlayer },
    colPlayer: { ...model.colPlayer },
    rowStrategies: model.rowStrategies.map((strategy): Strategy => ({ ...strategy })),
    colStrategies: model.colStrategies.map((strategy): Strategy => ({ ...strategy })),
    payoffs: model.payoffs.map((row) => row.map(cloneCell)),
    vetoPlayers: model.vetoPlayers.map((veto): VetoPlayer => ({ ...veto })),
    incentives: model.incentives.map((incentive): Incentive => ({ ...incentive })),
    credibilityNotes: [...model.credibilityNotes],
    sliders: model.sliders.map(
      (slider): SensitivitySlider => ({
        ...slider,
        impacts: slider.impacts.map((impact): SliderImpact => ({ ...impact })),
      }),
    ),
    levers: model.levers.map((lever): Lever => ({ ...lever })),
  }
}

const VENDOR_LOCK_IN_SCENARIO: GameModel = {
  id: 'vendor-lock-in',
  title: 'Exclusive Supply Deal: Vendor Lock-In Crisis',
  subtitle: '14-Day Factory Shutdown Cliff vs. Sole-Source Pricing Hold-Up',
  summary:
    'Your sole-source specialty component vendor knows your flagship assembly line halts in 14 days without shipments and is demanding a 35% price hike tied to 3-year exclusivity. Meanwhile, the vendor is PE-backed and preparing a Q4 exit that depends heavily on predictable multi-year anchor EBITDA.',
  archetype: 'asymmetric-negotiation',
  archetypeLabel: 'Asymmetric Hold-Up + Credible Commitment',
  timeHorizon: 'repeated',
  isClassicTemplate: false,
  rowPlayer: {
    id: 'row',
    name: 'Your Company (Buyer)',
    role: 'CEO & VP Supply Chain (Tier-1 Manufacturer)',
    batna:
      'Emergency air-freight brokered inventory + accelerated 9-week qualification of a secondary Japanese supplier ($2.8M expediting cost + temporary OEM SLA penalties).',
  },
  colPlayer: {
    id: 'col',
    name: 'Dominant Vendor',
    role: 'Sole-Source Specialty Component Supplier (PE-Backed)',
    batna:
      'Reallocate ~40% of line capacity to smaller aerospace spot buyers at +12% margin, but suffer an immediate 38% revenue cliff and lower valuation multiple ahead of Q4 PE exit.',
  },
  rowStrategies: [
    {
      id: 'r1',
      label: 'Hold Firm & Dual-Source',
      summary:
        'Reject the 35% hike, activate emergency secondary qualification, and dare the vendor to forfeit its anchor account.',
    },
    {
      id: 'r2',
      label: 'Sign Short-Term Bridge + Escrow',
      summary:
        'Offer a 6-month indexed bridge contract with volume commitments, shared tooling escrow, and an option to dual-source after Day 180.',
    },
    {
      id: 'r3',
      label: 'Concede Full 3-Year Exclusivity',
      summary:
        'Accept the vendor ultimatum immediately to eliminate factory shutdown risk, absorbing severe 36-month margin compression.',
    },
  ],
  colStrategies: [
    {
      id: 'c1',
      label: 'Demand 35% Price Hike',
      summary:
        'Exploit the 14-day shutdown cliff with a hard take-it-or-leave-it repricing and exclusivity demand.',
    },
    {
      id: 'c2',
      label: 'Accept Indexed Multi-Year Terms',
      summary:
        'Settle for CPI+3% pricing with guaranteed anchor volume and bankable recurring EBITDA.',
    },
  ],
  payoffs: [
    [
      {
        rowPayoff: -35,
        colPayoff: -22,
        rowRange: { min: -52, max: -18, expected: -35, confidence: 'low' },
        colRange: { min: -34, max: -10, expected: -22, confidence: 'medium' },
        confidence: 'low',
        note: 'Mutual collision: 3-week assembly halt & OEM penalties (-$35M) while vendor loses 38% anchor revenue months before PE exit (-$22M EV hit).',
      },
      {
        rowPayoff: 24,
        colPayoff: 16,
        rowRange: { min: 18, max: 30, expected: 24, confidence: 'medium' },
        colRange: { min: 10, max: 22, expected: 16, confidence: 'medium' },
        confidence: 'medium',
        note: 'Vendor blinks under credible dual-source pressure; buyer secures indexed pricing and retains long-run supply leverage.',
      },
    ],
    [
      {
        rowPayoff: -14,
        colPayoff: 6,
        rowRange: { min: -22, max: -6, expected: -14, confidence: 'medium' },
        colRange: { min: -2, max: 14, expected: 6, confidence: 'medium' },
        confidence: 'medium',
        note: 'Vendor extracts a temporary surcharge during bridge talks, but buyer avoids total line stoppage while qualifying backup capacity.',
      },
      {
        rowPayoff: 18,
        colPayoff: 22,
        rowRange: { min: 12, max: 24, expected: 18, confidence: 'high' },
        colRange: { min: 16, max: 28, expected: 22, confidence: 'high' },
        confidence: 'high',
        note: 'High-value cooperative off-ramp: buyer avoids disruption and preserves dual-source optionality; vendor secures bankable contracted EBITDA for its PE exit.',
      },
    ],
    [
      {
        rowPayoff: -10,
        colPayoff: 34,
        rowRange: { min: -16, max: -5, expected: -10, confidence: 'high' },
        colRange: { min: 28, max: 40, expected: 34, confidence: 'high' },
        confidence: 'high',
        note: 'Full hold-up outcome: factory stays running, but 35% price hike erodes gross margin for 3 years while handing vendor a PE windfall.',
      },
      {
        rowPayoff: 6,
        colPayoff: 18,
        rowRange: { min: 1, max: 11, expected: 6, confidence: 'high' },
        colRange: { min: 13, max: 23, expected: 18, confidence: 'high' },
        confidence: 'high',
        note: 'Unnecessary over-concession: buyer locks away switching rights even though vendor was willing to accept indexed terms.',
      },
    ],
  ],
  vetoPlayers: [
    {
      id: 'vp-oem-ops',
      name: 'Manufacturing Ops & Tier-1 OEM Customers',
      alignedWith: 'row',
      power: 'Can trigger liquidated damages ($650K/day) and strip future platform awards if line deliveries slip past Day 14.',
      redLine: 'Zero tolerance for an unmitigated factory halt exceeding 5 business days.',
    },
    {
      id: 'vp-pe-board',
      name: 'Vendor Private Equity Board',
      alignedWith: 'col',
      power: 'Controls vendor CEO bonus pool and can veto any commercial dispute that impairs Q4 sell-side Quality of Earnings.',
      redLine: 'Cannot enter Q4 investment-banker roadshow with active litigation or loss of its #1 customer.',
    },
    {
      id: 'vp-lenders',
      name: 'Syndicated Working-Capital Lenders',
      alignedWith: 'external',
      power: 'Covenant step-ins triggered if EBITDA drops >15% from prolonged downtime or margin shock.',
      redLine: 'Require documented continuity plan before releasing seasonal revolver expansion.',
    },
  ],
  incentives: [
    {
      id: 'inc-buyer-margin',
      player: 'row',
      label: 'Gross Margin Preservation',
      weight: 'primary',
      nonMonetary: false,
      description: 'Absorbing a 35% input hike wipes out 420 bps of product-line operating margin over 36 months.',
    },
    {
      id: 'inc-buyer-uptime',
      player: 'row',
      label: 'Factory Uptime & OEM Reliability Reputation',
      weight: 'primary',
      nonMonetary: true,
      description: 'Tier-1 automotive/industrial OEMs penalize single-event delivery failures across multi-year sourcing cycles.',
    },
    {
      id: 'inc-vendor-multiple',
      player: 'col',
      label: 'Predictable Multi-Year Revenue Multiple (PE Exit)',
      weight: 'primary',
      nonMonetary: false,
      description: 'Every $1M of contracted multi-year EBITDA with an investment-grade anchor customer trades at 11–13x EV/EBITDA vs. 6x for spot revenue.',
    },
    {
      id: 'inc-vendor-ego',
      player: 'col',
      label: 'Vendor CEO Face-Saving & Board Optics',
      weight: 'secondary',
      nonMonetary: true,
      description: 'Vendor CEO needs to report a visible commercial win (volume commitment or indexation) to the PE investment committee.',
    },
  ],
  credibilityNotes: [
    'Cheap talk warning: Threatening to "switch suppliers tomorrow" is not credible—vendor knows PPAP qualification takes 8–10 weeks.',
    'Credible commitment signal: Wiring a non-refundable $350K engineering deposit to the secondary Japanese supplier and sharing the milestone schedule shifts vendor beliefs immediately.',
    'Asymmetric clock: Your short-term clock is 14 days (factory inventory), but the vendor has a hidden 120-day clock (Q4 PE Quality-of-Earnings audit).',
  ],
  sliders: [
    {
      id: 'opponent-walk-away',
      label: 'Opponent Walk-Away Strength',
      description:
        'Strength of the vendor’s alternative aerospace/industrial buyers if you walk away. High alternative demand makes their 35% ultimatum far more aggressive.',
      min: -20,
      max: 20,
      step: 1,
      defaultValue: 0,
      unit: 'pts',
      lowLabel: 'Weak Backlog',
      highLabel: 'Sold-Out Capacity',
      impacts: [
        { rowIndex: 0, colIndex: 0, colDeltaPerUnit: 2.2 },
        { rowIndex: 1, colIndex: 0, colDeltaPerUnit: 1.0 },
        { rowIndex: 2, colIndex: 0, colDeltaPerUnit: 0.4 },
      ],
    },
    {
      id: 'cost-of-delay',
      label: 'Cost of Delay / Factory Burn',
      description:
        'Weekly downtime bleed and OEM SLA penalty severity. Lower values reflect pre-built buffer stock or brokered spot inventory.',
      min: -15,
      max: 25,
      step: 1,
      defaultValue: 0,
      unit: 'pts',
      lowLabel: 'Buffered (6 wks)',
      highLabel: 'Zero Buffer',
      impacts: [
        { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -1.5 },
        { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -0.6 },
      ],
    },
    {
      id: 'dual-source-credibility',
      label: 'Dual-Source Credibility',
      description:
        'How verifiable and funded your secondary supplier qualification is. Higher credibility cuts your hold-out downside and erodes vendor leverage.',
      min: -15,
      max: 20,
      step: 1,
      defaultValue: 0,
      unit: 'pts',
      lowLabel: 'Unverified Bluff',
      highLabel: 'Funded & Audited',
      impacts: [
        { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1.6, colDeltaPerUnit: -0.8 },
        { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: 0.7, colDeltaPerUnit: -0.4 },
        { rowIndex: 2, colIndex: 0, colDeltaPerUnit: -0.5 },
      ],
    },
  ],
  levers: [
    {
      id: 'lever-vendor-bridge',
      title: 'Sequence a 6-Month Bridge with Escrow Tooling Release',
      category: 'phased-milestone',
      diagnosis:
        'Negotiating a 3-year deal under a 14-day shutdown cliff guarantees maximum hold-up pricing.',
      action:
        'Decouple immediate continuity from long-term exclusivity: propose a 180-day bridge at CPI+5% with weekly delivery milestones and mutual tooling escrow.',
      expectedImpact:
        'Neutralizes the 14-day cliff and shifts the long-term renewal into the vendor’s Q4 PE audit window when your leverage peaks.',
      anchorMove:
        'Put a signed 180-day bridge purchase order on the table today contingent on immediate release of safety-stock shipments.',
      redLineToAvoid:
        'Do not grant automatic rollover clauses or exclusive IP lock-in inside the bridge agreement.',
    },
    {
      id: 'lever-vendor-pe-sidepayment',
      title: 'Trade Valuation-Multiple Certainty for Price Relief',
      category: 'side-payment',
      diagnosis:
        'The PE board values bankable, non-concentrated multi-year backlog at 12x EV/EBITDA—far more than a contentious one-year surcharge.',
      action:
        'Offer a 24-month committed baseline volume floor (70% share) plus a clean Q4 customer reference letter in exchange for capping price increases at CPI+3%.',
      expectedImpact:
        'Increases the vendor’s exit valuation by ~$18M while saving your P&L $14M+ versus the 35% hike.',
      anchorMove:
        'Frame the offer explicitly around "bankable contracted EBITDA for your upcoming recapitalization" rather than arguing unit cost.',
      redLineToAvoid:
        'Never trade away the remaining 30% volume share needed to keep a qualified secondary supplier warm.',
    },
    {
      id: 'lever-vendor-escrow-protection',
      title: 'Mandate Supply-Continuity Escrow & Step-In Rights',
      category: 'downside-protection',
      diagnosis:
        'Without enforceable penalties, a sole-source vendor can re-trade terms again before every peak shipping quarter.',
      action:
        'Require 21 days of vendor-managed consignment inventory at your facility and pre-agreed liquidated damages funded from a 5% invoice holdback escrow.',
      expectedImpact:
        'Cuts your Cost of Delay exposure by >50%, eliminating the Hold-Up Nash Equilibrium in future quarters.',
      anchorMove:
        'Tie the first 2% price indexation bump directly to physical placement of 3 weeks of consigned buffer stock on your dock.',
      redLineToAvoid:
        'Reject "best-efforts" continuity language that carries no financial clawback or step-in tooling license.',
    },
    {
      id: 'lever-vendor-conditional-dual',
      title: 'Visible, Conditional Dual-Source Qualification Deposit',
      category: 'conditional-concession',
      diagnosis:
        'Verbal threats to switch are discounted as cheap talk; only costly, observable steps shift the vendor’s equilibrium math.',
      action:
        'Fund Phase-1 engineering qualification with the backup supplier now, while offering to pause Phase-2 tooling ramp if the vendor executes indexed terms within 7 days.',
      expectedImpact:
        'Pushes Dual-Source Credibility past the tipping point (+7 pts), making Vendor capitulation to indexed terms its unique best response.',
      anchorMove:
        'Notify the vendor transparently that your board approved dual-sourcing compliance and that only a signed indexed contract pauses the 30% volume transfer.',
      redLineToAvoid:
        'Do not bluff about qualification timelines you cannot substantiate if the vendor asks your OEM shared contacts.',
    },
  ],
}

const MA_WAR_SCENARIO: GameModel = {
  id: 'ma-war',
  title: 'Hostile M&A & Activist Board Standoff',
  subtitle: 'Friendly Sweetener vs. Hostile Tender Under Activist & Antitrust Scrutiny',
  summary:
    'You are pursuing a strategic $1.4B acquisition of a publicly traded rival whose stock has lagged for 18 months. A 9.4% activist hedge fund is pressuring the Target Board to sell, but the Target CEO is considering a poison pill and a defensive white-knight auction while antitrust regulators scrutinize overlapping product lines.',
  archetype: 'chicken-brinkmanship',
  archetypeLabel: 'Multi-Veto Brinkmanship + Bid Escalation',
  timeHorizon: 'one-shot',
  isClassicTemplate: false,
  rowPlayer: {
    id: 'row',
    name: 'Strategic Acquirer (You)',
    role: 'CEO & Corporate Development Committee',
    batna:
      'Reallocate $420M equity war chest into two private tuck-in acquisitions (+14% IRR) and an accretive share buyback.',
  },
  colPlayer: {
    id: 'col',
    name: 'Target Board & CEO',
    role: 'Public Target Board (Facing Activist Proxy Threat)',
    batna:
      'Execute standalone restructuring under intense activist oversight; share price risks retracing from $41 to $31 if the bid evaporates.',
  },
  rowStrategies: [
    {
      id: 'r1',
      label: 'Sweeten Friendly Bid + Board Seat',
      summary:
        'Raise offer to $48/sh (cash + milestone earnout), offer Target CEO a non-executive Vice Chair seat, and post a 5% reverse breakup fee.',
    },
    {
      id: 'r2',
      label: 'Launch Hostile Tender Offer',
      summary:
        'Go straight to shareholders at $46/sh cash, implicitly aligning with the activist fund to force a board slate proxy fight.',
    },
    {
      id: 'r3',
      label: 'Walk Away & Reallocate Capital',
      summary:
        'Withdraw publicly, protect balance-sheet discipline, and pivot to smaller private tuck-ins.',
    },
  ],
  colStrategies: [
    {
      id: 'c1',
      label: 'Deploy Poison Pill & Seek White Knight',
      summary:
        'Adopt a 15% shareholder rights plan, lobby antitrust agencies, and shop the company to rival strategic/PE bidders.',
    },
    {
      id: 'c2',
      label: 'Enter Exclusive Friendly Negotiation',
      summary:
        'Open confirmatory diligence, negotiate merger protections, and recommend the transaction to shareholders.',
    },
  ],
  payoffs: [
    [
      {
        rowPayoff: -12,
        colPayoff: -6,
        rowRange: { min: -20, max: -4, expected: -12, confidence: 'medium' },
        colRange: { min: -16, max: 6, expected: -6, confidence: 'low' },
        confidence: 'medium',
        note: 'Target rejects a generous friendly structure to run an auction; acquirer suffers leaked valuation ceiling and advisory burn while activist turns hostile on the Target Board.',
      },
      {
        rowPayoff: 22,
        colPayoff: 24,
        rowRange: { min: 15, max: 29, expected: 22, confidence: 'high' },
        colRange: { min: 18, max: 30, expected: 24, confidence: 'high' },
        confidence: 'high',
        note: 'Clean 5-month closing with joint DOJ/FTC remedy cooperation, preserved customer retention, and a face-saving legacy exit for Target leadership.',
      },
    ],
    [
      {
        rowPayoff: -28,
        colPayoff: -24,
        rowRange: { min: -42, max: -14, expected: -28, confidence: 'low' },
        colRange: { min: -36, max: -10, expected: -24, confidence: 'low' },
        confidence: 'low',
        note: 'Scorched-earth proxy contest: 11-month legal war, key engineer departures, aggressive antitrust second request, and steep financing tick fees.',
      },
      {
        rowPayoff: 30,
        colPayoff: 8,
        rowRange: { min: 20, max: 38, expected: 30, confidence: 'medium' },
        colRange: { min: 2, max: 14, expected: 8, confidence: 'medium' },
        confidence: 'medium',
        note: 'Target Board capitulates under activist pressure at $46/sh; acquirer captures maximum price surplus but absorbs post-close cultural friction.',
      },
    ],
    [
      {
        rowPayoff: 6,
        colPayoff: -14,
        rowRange: { min: 2, max: 11, expected: 6, confidence: 'high' },
        colRange: { min: -22, max: -6, expected: -14, confidence: 'medium' },
        confidence: 'high',
        note: 'Acquirer preserves capital discipline for tuck-ins; Target stock drops back toward pre-rumor $31, triggering an activist board replacement campaign.',
      },
      {
        rowPayoff: 4,
        colPayoff: -10,
        rowRange: { min: 0, max: 8, expected: 4, confidence: 'high' },
        colRange: { min: -16, max: -4, expected: -10, confidence: 'medium' },
        confidence: 'high',
        note: 'Acquirer walks despite Target willingness to engage; minor M&A credibility ding for acquirer while Target remains exposed.',
      },
    ],
  ],
  vetoPlayers: [
    {
      id: 'vp-antitrust',
      name: 'Antitrust Regulator (FTC / DOJ)',
      alignedWith: 'external',
      power: 'Can issue a Second Request (9–14 month delay) or sue to block overlap in core enterprise software segments.',
      redLine: 'Requires pre-packaged divestiture of overlapping legacy SKU representing ~8% of combined revenue.',
    },
    {
      id: 'vp-activist',
      name: 'Activist Hedge Fund (9.4% Stake)',
      alignedWith: 'external',
      power: 'Controls swing institutional proxy votes and can publicly embarrass the Target Board if it rejects a >25% premium.',
      redLine: 'Will block any standalone turnaround plan that lacks a credible $45+/sh floor within 12 months.',
    },
    {
      id: 'vp-target-ceo',
      name: 'Target Founder-CEO & Lead Independent Director',
      alignedWith: 'col',
      power: 'Controls management diligence access, customer transition goodwill, and initial board recommendation.',
      redLine: 'Will fiercely resist any public humiliation or zero-governance-role ouster.',
    },
  ],
  incentives: [
    {
      id: 'inc-acq-synergy',
      player: 'row',
      label: 'Speed to Synergy & Talent Retention',
      weight: 'primary',
      nonMonetary: false,
      description: 'Hostile proxy wars destroy 25–35% of engineering synergy value through attrition and customer churn.',
    },
    {
      id: 'inc-acq-discipline',
      player: 'row',
      label: 'Capital Allocation Credibility with Street',
      weight: 'secondary',
      nonMonetary: true,
      description: 'Overpaying in a bidding war triggers an immediate acquirer share-price penalty.',
    },
    {
      id: 'inc-target-legacy',
      player: 'col',
      label: 'CEO Legacy, Brand Continuity & Board Face-Saving',
      weight: 'primary',
      nonMonetary: true,
      description: 'Target CEO cares deeply about how the combination is framed (strategic merger vs. distressed capitulation) and retaining a seat on the combined board.',
    },
    {
      id: 'inc-target-certainty',
      player: 'col',
      label: 'Closing Certainty Against Antitrust Rejection',
      weight: 'primary',
      nonMonetary: false,
      description: 'Target Board fears announcing a deal that gets blocked 12 months later, leaving the business damaged.',
    },
  ],
  credibilityNotes: [
    'Target’s poison pill threat is only credible if a real white-knight bidder exists; otherwise the activist fund will rally institutional holders to vote down the board.',
    'A hostile bid without committed bridge financing and an antitrust divestiture package invites Target to attack your deal certainty in the press.',
    'Private "bear hug" letters with a clear 10-day exclusivity deadline signal seriousness while preserving the Target Board’s face.',
  ],
  sliders: [
    {
      id: 'regulatory-approval-odds',
      label: 'Regulatory Approval Odds',
      description:
        'Probability of clearing DOJ/FTC review without litigation. Lower odds disproportionately punish hostile deals that lack Target cooperation on remedies.',
      min: 20,
      max: 100,
      step: 5,
      defaultValue: 75,
      unit: '%',
      lowLabel: 'High Block Risk',
      highLabel: 'Clean Clearance',
      impacts: [
        { rowIndex: 0, colIndex: 1, rowDeltaPerUnit: 0.35, colDeltaPerUnit: 0.25 },
        { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 0.65, colDeltaPerUnit: 0.35 },
      ],
    },
    {
      id: 'white-knight-likelihood',
      label: 'Rival White-Knight Likelihood',
      description:
        'Odds that a competing strategic or PE buyer enters at $49+/sh if Target deploys a poison pill and runs a defensive auction.',
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 20,
      unit: '%',
      lowLabel: 'No Rival Bidders',
      highLabel: 'Active Bidding War',
      impacts: [
        { rowIndex: 0, colIndex: 0, colDeltaPerUnit: 0.45, rowDeltaPerUnit: -0.15 },
        { rowIndex: 1, colIndex: 0, colDeltaPerUnit: 0.75, rowDeltaPerUnit: -0.25 },
        { rowIndex: 2, colIndex: 0, colDeltaPerUnit: 0.3 },
      ],
    },
    {
      id: 'financing-cost-pressure',
      label: 'Financing Cost Pressure',
      description:
        'Credit spread widening and debt-commitment cost pressure. Higher financing costs punish all-cash hostile bids far more than structured earnouts.',
      min: -10,
      max: 25,
      step: 1,
      defaultValue: 0,
      unit: 'pts',
      lowLabel: 'Cheap Debt',
      highLabel: 'Credit Crunch',
      impacts: [
        { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: -1.25 },
        { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -0.6 },
        { rowIndex: 0, colIndex: 1, rowDeltaPerUnit: -0.65 },
      ],
    },
  ],
  levers: [
    {
      id: 'lever-ma-reverse-breakup',
      title: 'Post a 5% Reverse Breakup Fee & Pre-Cooked Divestiture',
      category: 'downside-protection',
      diagnosis:
        'Target Board’s cleanest public excuse to reject your bid is "unacceptable antitrust closing risk."',
      action:
        'Pair your friendly offer with a 5% reverse breakup fee held in escrow and a pre-identified buyer for the 8% overlapping SKU.',
      expectedImpact:
        'Strips away the regulatory objection, neutralizes poison-pill cover, and flips undecided institutional investors onto your side.',
      anchorMove:
        'Deliver a fully negotiated clean-team antitrust remedy memo alongside the private bear-hug offer.',
      redLineToAvoid:
        'Never agree to a "hell-or-high-water" divestiture clause that uncapped core strategic assets.',
    },
    {
      id: 'lever-ma-face-saving',
      title: 'Frame as a Strategic Combination with Vice Chair Seat',
      category: 'framing',
      diagnosis:
        'Offering $2/sh more in cash often fails if the Target CEO views the deal as personal capitulation to an activist.',
      action:
        'Offer a non-executive Vice Chair seat, co-branded product division leadership for 24 months, and a joint press narrative emphasizing strategic scale.',
      expectedImpact:
        'Converts Target CEO from an obstructionist veto player into an internal champion of exclusive friendly talks.',
      anchorMove:
        'Open CEO-to-CEO backchannel 72 hours before any formal board letter, leading with shared product vision and governance role.',
      redLineToAvoid:
        'Do not grant operational veto rights over post-close integration or R&D consolidation.',
    },
    {
      id: 'lever-ma-earnout',
      title: 'Bridge Valuation Gap with a Contingent Value Right (CVR)',
      category: 'conditional-concession',
      diagnosis:
        'Target claims its standalone pipeline is worth $52/sh, while your underwriting supports $46/sh cash today.',
      action:
        'Hold cash at $46/sh and add a $4/sh tradeable CVR payable only if Target’s next-gen product hits verified 18-month ARR milestones.',
      expectedImpact:
        'Lets the Target Board headline a "$50/sh total value" win to the activist without exposing your balance sheet to unproven forecasts.',
      anchorMove:
        'Tie CVR payout strictly to audited standalone GAAP revenue milestones rather than blended post-merger numbers.',
      redLineToAvoid:
        'Avoid vague "commercially reasonable efforts" CVR covenants that trigger post-close shareholder lawsuits.',
    },
    {
      id: 'lever-ma-bear-hug-clock',
      title: 'Time-Boxed Private Bear-Hug Before Public Activist Escalation',
      category: 'phased-milestone',
      diagnosis:
        'Jumping straight to a hostile tender locks both sides into ego-driven value destruction, yet endless quiet talks let Target shop for a white knight.',
      action:
        'Issue a private, board-approved $48/sh package with a strict 10-day exclusivity window, signaling transparently that non-engagement triggers direct shareholder outreach.',
      expectedImpact:
        'Maximizes friendly closing odds while demonstrating disciplined resolve to the activist fund.',
      anchorMove:
        'Deliver a signed debt-commitment letter with the 10-day private letter so Target knows your tender alternative is fully funded.',
      redLineToAvoid:
        'Do not leak the private letter early—leaking prematurely forfeits the CEO face-saving off-ramp.',
    },
  ],
}

const GEOPOLITICAL_CEASEFIRE_SCENARIO: GameModel = {
  id: 'geopolitical-ceasefire',
  title: 'Phased Geopolitical Ceasefire (Ukraine–Russia Archetype)',
  subtitle: 'Breaking a High-Attrition Commitment Trap Through Credible Verification',
  summary:
    'Two states locked in a devastating war of attrition both suffer heavy human, economic, and political bleed, yet cannot reach a durable ceasefire: without ironclad third-party verification and automatic enforcement triggers, any unverified pause creates a fatal commitment trap where the adversary can rearm and defect once coalition attention fades.',
  archetype: 'commitment-problem',
  archetypeLabel: 'Brinkmanship + Iterated PD + Commitment Problem',
  timeHorizon: 'repeated',
  isClassicTemplate: false,
  rowPlayer: {
    id: 'row',
    name: 'Defender & Coalition',
    role: 'Sovereign State + Western Security Guarantors',
    batna:
      'Sustained defensive attrition backed by multi-year coalition munitions production and frozen-asset financing.',
  },
  colPlayer: {
    id: 'col',
    name: 'Adversary Leadership',
    role: 'Revisionist State Leadership & Security Apparatus',
    batna:
      'Prolonged war-economy mobilization and attrition aimed at outlasting Western coalition political unity.',
  },
  rowStrategies: [
    {
      id: 'r1',
      label: 'Verified Phased Ceasefire',
      summary:
        'Commit to reversible 90-day front-line freeze tranches tied to satellite/neutral monitoring, humanitarian swaps, and automatic coalition snap-back defense triggers.',
    },
    {
      id: 'r2',
      label: 'Continue High-Intensity Attrition',
      summary:
        'Reject unverified pauses to prevent adversary regrouping, accepting severe ongoing human and fiscal costs.',
    },
  ],
  colStrategies: [
    {
      id: 'c1',
      label: 'Honor Phased Milestones',
      summary:
        'Maintain verifiable demilitarized buffers and line freezes in exchange for sequenced sanctions relief and face-saving diplomatic settlement.',
    },
    {
      id: 'c2',
      label: 'Rearm & Defect / Escalate',
      summary:
        'Exploit ceasefire lull—or prolong fighting—to reconstitute armored reserves and strike when guarantor resolve weakens.',
    },
  ],
  payoffs: [
    [
      {
        rowPayoff: 22,
        colPayoff: 16,
        rowRange: { min: 10, max: 32, expected: 22, confidence: 'low' },
        colRange: { min: 6, max: 26, expected: 16, confidence: 'low' },
        confidence: 'low',
        note: 'Pareto-superior stabilization: stops mass casualties, unlocks reconstruction & security architecture for Defender, and provides sequenced sanctions relief & domestic off-ramp for Adversary.',
      },
      {
        rowPayoff: -42,
        colPayoff: 24,
        rowRange: { min: -58, max: -24, expected: -42, confidence: 'medium' },
        colRange: { min: 12, max: 34, expected: 24, confidence: 'low' },
        confidence: 'low',
        note: 'Classic commitment trap: without automated snap-back enforcement, Defender freezes defensively while Adversary exploits the pause to rearm and renew offensive operations.',
      },
    ],
    [
      {
        rowPayoff: -8,
        colPayoff: -32,
        rowRange: { min: -18, max: 4, expected: -8, confidence: 'medium' },
        colRange: { min: -44, max: -18, expected: -32, confidence: 'medium' },
        confidence: 'medium',
        note: 'Unilateral adversary restraint while high-intensity fighting continues creates acute domestic regime-survival risk for Adversary leadership.',
      },
      {
        rowPayoff: -20,
        colPayoff: -18,
        rowRange: { min: -34, max: -8, expected: -20, confidence: 'high' },
        colRange: { min: -30, max: -8, expected: -18, confidence: 'medium' },
        confidence: 'medium',
        note: 'Mutual attrition trap (baseline Nash Equilibrium): devastating human and economic cost for both sides, yet self-enforcing because neither trusts unverified compliance.',
      },
    ],
  ],
  vetoPlayers: [
    {
      id: 'vp-domestic-defender',
      name: 'Domestic Political Stability (Both Capitals)',
      alignedWith: 'external',
      power: 'Can collapse governing coalitions or trigger internal backlash if terms are seen as capitulation without durable security.',
      redLine: 'Defender public rejects formal surrender of sovereignty; Adversary elite rejects visible strategic defeat.',
    },
    {
      id: 'vp-western-guarantors',
      name: 'Western Coalition Funding & Security Guarantors',
      alignedWith: 'row',
      power: 'Controls long-term defense industrial supply, financial reconstruction escrow, and sanctions snap-back legislation.',
      redLine: 'Requires verifiable compliance benchmarks to sustain parliamentary appropriations and avoid open-ended escalation.',
    },
    {
      id: 'vp-neighboring-bloc',
      name: 'Neighboring Security Bloc & Neutral Monitors',
      alignedWith: 'external',
      power: 'Provides border deterrence, transit corridors, and neutral inspection credibility.',
      redLine: 'Will not deploy monitoring personnel without clear disengagement corridors and pre-committed violation protocols.',
    },
  ],
  incentives: [
    {
      id: 'inc-def-security',
      player: 'row',
      label: 'Binding Long-Term Security Guarantees',
      weight: 'primary',
      nonMonetary: true,
      description: 'Survival as a sovereign state requires deterrence strong enough that a future invasion cannot succeed.',
    },
    {
      id: 'inc-def-territorial',
      player: 'row',
      label: 'Territorial Legitimacy & Reconstruction Capital',
      weight: 'primary',
      nonMonetary: true,
      description: 'De facto front-line freezes can only survive politically if sovereignty claims remain legally unextinguished and reconstruction flows immediately.',
    },
    {
      id: 'inc-adv-regime',
      player: 'col',
      label: 'Regime Survival & Domestic Narrative Control',
      weight: 'primary',
      nonMonetary: true,
      description: 'Leadership prioritizes internal political security and a face-saving narrative over pure GDP optimization.',
    },
    {
      id: 'inc-adv-sanctions',
      player: 'col',
      label: 'Sequenced Sanctions Relief & Economic Relief',
      weight: 'secondary',
      nonMonetary: false,
      description: 'Phased thawing of financial restrictions and trade corridors eases long-run war-economy strain and attrition pain.',
    },
  ],
  credibilityNotes: [
    'Paper assurances without automatic enforcement fail historically (e.g., Budapest Memorandum / Minsk cycles): Adversary expects political hesitation in Western capitals.',
    'Commitment problem root cause: Even if Adversary wants relief today, it cannot credibly promise not to defect in 24 months once rearmed—unless defection automatically triggers pre-authorized penalties.',
    'Slider insight: Raising Third-Party Verification & Enforcement Credibility above ~45% shifts the equilibrium OUT of mutual attrition into stable phased compliance.',
  ],
  sliders: [
    {
      id: 'verification-enforcement-credibility',
      label: 'Third-Party Verification & Enforcement Credibility',
      description:
        'Strength of neutral satellite/ground monitoring paired with automatic military and sanctions snap-back upon violation. Crossing ~45% breaks the commitment trap.',
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 25,
      unit: '%',
      lowLabel: 'Paper Promises',
      highLabel: 'Auto Snap-Back',
      impacts: [
        { rowIndex: 0, colIndex: 1, rowDeltaPerUnit: 0.45, colDeltaPerUnit: -0.55 },
        { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 0.1, colDeltaPerUnit: 0.1 },
      ],
    },
    {
      id: 'external-aid-guarantor',
      label: 'External Aid & Guarantor Commitment',
      description:
        'Durability of multi-year Western defense industrial funding and binding security treaties, reducing Adversary’s belief that it can simply wait out coalition fatigue.',
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 50,
      unit: '%',
      lowLabel: 'Coalition Fatigue',
      highLabel: 'Ironclad Multi-Year',
      impacts: [
        { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 0.25 },
        { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 0.2, colDeltaPerUnit: -0.25 },
        { rowIndex: 0, colIndex: 1, colDeltaPerUnit: -0.35 },
      ],
    },
    {
      id: 'domestic-attrition-pressure',
      label: 'Domestic Political Pressure / Attrition Pain',
      description:
        'Escalating fiscal, demographic, and domestic political costs of prolonged high-intensity warfare on both capitals.',
      min: -20,
      max: 30,
      step: 5,
      defaultValue: 0,
      unit: 'pts',
      lowLabel: 'High Tolerance',
      highLabel: 'Acute Fatigue',
      impacts: [
        { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: -0.8, colDeltaPerUnit: -0.9 },
        { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -0.5 },
        { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 0.3, colDeltaPerUnit: 0.4 },
      ],
    },
  ],
  levers: [
    {
      id: 'lever-geo-guarantor',
      title: 'Credible Third-Party Enforcement & Pre-Authorized Deterrence',
      category: 'third-party-guarantor',
      diagnosis:
        'Adversary’s temptation to rearm and defect (+24 vs. +16) keeps both sides trapped in mutual attrition (-20, -18).',
      action:
        'Deploy continuous neutral satellite/drone verification backed by pre-legislated guarantor defense packages that release automatically without new parliamentary votes upon verified breach.',
      expectedImpact:
        'Drives Adversary’s defection payoff below compliance, converting an unwinnable Prisoner’s Dilemma into a stable Phased Ceasefire equilibrium.',
      anchorMove:
        'Enact multi-year guarantor funding legislation BEFORE signing the initial ceasefire tranche so deterrence is visibly locked in.',
      redLineToAvoid:
        'Never rely on unanimous-vote diplomatic consultations as the sole response mechanism to a front-line violation.',
    },
    {
      id: 'lever-geo-phased-milestones',
      title: 'Sequenced, Reversible 90-Day Milestones (Trust-Free Design)',
      category: 'phased-milestone',
      diagnosis:
        'A single grand bargain requires impossible upfront trust; any unilateral concession creates existential exposure.',
      action:
        'Break settlement into small, symmetrical 90-day tranches (energy-grid truce -> heavy-weapons buffer -> maritime corridors -> phased economic relief), each reversible if verification fails.',
      expectedImpact:
        'Caps single-step downside exposure and converts a one-shot gamble into an iterated verification game.',
      anchorMove:
        'Start with a high-visibility, easily verified 30-day energy and maritime infrastructure freeze to test compliance mechanics cheaply.',
      redLineToAvoid:
        'Do not lift strategic dual-use technology controls in Tranche 1 before heavy-weapons buffers are independently verified.',
    },
    {
      id: 'lever-geo-sidepayment-framing',
      title: 'Escrowed Sanctions Relief & Face-Saving Diplomatic Framing',
      category: 'side-payment',
      diagnosis:
        'Adversary leadership faces domestic regime-survival red lines if a freeze looks like uncompensated capitulation.',
      action:
        'Link escrowed, reversible sectoral sanctions relief and neutral diplomatic status framing (distinguishing de facto ceasefires from de jure sovereignty recognition) strictly to verified compliance.',
      expectedImpact:
        'Raises Adversary’s compliance payoff without forcing Defender to concede legal sovereignty.',
      anchorMove:
        'Place frozen sovereign interest proceeds in a dual-key escrow that funds reconstruction on compliance and immediately redirects to Defender defense on breach.',
      redLineToAvoid:
        'Avoid permanent legal concessions or irreversible asset releases tied only to initial signature.',
    },
    {
      id: 'lever-geo-snapback',
      title: 'Automated Snap-Back Downside Protection',
      category: 'downside-protection',
      diagnosis:
        'Defender’s worst-case minimax exposure (-42) makes entering talks politically untenable unless cheating is made self-punishing.',
      action:
        'Codify tripwire thresholds (verified artillery/troop buildup inside buffer zones) that automatically freeze sanctions relief, release pre-staged munitions depots, and forfeit compliance escrow.',
      expectedImpact:
        'Lifts Defender’s worst-case floor dramatically, allowing leaders to negotiate from strength rather than fear.',
      anchorMove:
        'Publish the objective technical verification criteria jointly with neutral monitors so attribution cannot be stalled by disinformation.',
      redLineToAvoid:
        'Do not allow either party a veto over the verification body’s factual breach findings.',
    },
  ],
}

export const EXECUTIVE_SCENARIOS: readonly GameModel[] = [
  VENDOR_LOCK_IN_SCENARIO,
  MA_WAR_SCENARIO,
  GEOPOLITICAL_CEASEFIRE_SCENARIO,
]

export const CLASSIC_TEMPLATES: readonly GameModel[] = [
  {
    id: 'prisoners-dilemma',
    title: "Prisoner's Dilemma",
    subtitle: 'Classic Dominant-Strategy Trap vs. Pareto-Optimal Cooperation',
    summary:
      'Two accomplices interrogated separately each have a strictly dominant incentive to defect, driving both into a mutually inferior outcome (-2, -2) even though mutual cooperation (-1, -1) is strictly better for both.',
    archetype: 'prisoners-dilemma',
    archetypeLabel: "Classic Prisoner's Dilemma",
    timeHorizon: 'one-shot',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Player 1',
      role: 'Detained Suspect A',
      batna: 'Confess (Defect) to avoid the worst-case 3-year sentence.',
    },
    colPlayer: {
      id: 'col',
      name: 'Player 2',
      role: 'Detained Suspect B',
      batna: 'Confess (Defect) to avoid the worst-case 3-year sentence.',
    },
    rowStrategies: [
      { id: 'r1', label: 'Cooperate', summary: 'Stay silent and honor the mutual pact.' },
      { id: 'r2', label: 'Defect', summary: 'Testify against the other player for leniency.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'Cooperate', summary: 'Stay silent and honor the mutual pact.' },
      { id: 'c2', label: 'Defect', summary: 'Testify against the other player for leniency.' },
    ],
    payoffs: [
      [
        {
          rowPayoff: -1,
          colPayoff: -1,
          confidence: 'high',
          note: 'Mutual cooperation: Pareto-optimal outcome, but unstable in a one-shot game.',
        },
        {
          rowPayoff: -3,
          colPayoff: 0,
          confidence: 'high',
          note: 'Sucker payoff for Player 1; temptation payoff (walk free) for Player 2.',
        },
      ],
      [
        {
          rowPayoff: 0,
          colPayoff: -3,
          confidence: 'high',
          note: 'Temptation payoff for Player 1; sucker payoff for Player 2.',
        },
        {
          rowPayoff: -2,
          colPayoff: -2,
          confidence: 'high',
          note: 'Unique Nash Equilibrium (Defect, Defect) — strictly Pareto-inferior to (Cooperate, Cooperate).',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-prosecutor',
        name: 'Prosecutor (Game Designer)',
        alignedWith: 'external',
        power: 'Isolates suspects to prevent binding communication or side-payments.',
        redLine: 'Blocks joint legal representation to preserve defection incentives.',
      },
    ],
    incentives: [
      {
        id: 'inc-pd-p1',
        player: 'row',
        label: 'Minimize Personal Sentence',
        weight: 'primary',
        nonMonetary: true,
        description: 'Individual leniency outweighs collective sentence minimization in a one-shot setting.',
      },
      {
        id: 'inc-pd-p2',
        player: 'col',
        label: 'Avoid Sucker Payoff',
        weight: 'primary',
        nonMonetary: true,
        description: 'Fear of unilateral betrayal forces defensive defection.',
      },
    ],
    credibilityNotes: [
      'Pre-game verbal promises to stay silent are non-binding cheap talk once isolated.',
      'Only repeating the game (Shadow of the Future) or adding a credible external enforcement penalty unlocks cooperation.',
    ],
    sliders: [
      {
        id: 'pd-enforcement-bonus',
        label: 'Repeat-Play / Enforcement Penalty on Defection',
        description:
          'Models reputational value of repeated interaction or an external penalty levied on unilateral defectors.',
        min: 0,
        max: 4,
        step: 0.5,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Pure One-Shot',
        highLabel: 'Strong Enforcement',
        impacts: [
          { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -1 },
          { rowIndex: 0, colIndex: 1, colDeltaPerUnit: -1 },
        ],
      },
    ],
    levers: [
      {
        id: 'lever-pd-repeat',
        title: 'Convert One-Shot Gamble into Repeated Tit-for-Tat',
        category: 'phased-milestone',
        diagnosis: 'Defect strictly dominates Cooperate when there is no tomorrow.',
        action: 'Break the interaction into recurring tranches where defection triggers immediate reciprocal retaliation.',
        expectedImpact: 'Makes mutual cooperation self-enforcing once continuation value exceeds one-period temptation.',
        anchorMove: 'Open with a small verifiable cooperative move and signal clear reciprocity rules.',
        redLineToAvoid: 'Never grant full upfront trust without a mechanism to observe and respond to early defection.',
      },
      {
        id: 'lever-pd-bond',
        title: 'Post Mutual Performance Bonds (Change the Payoffs)',
        category: 'third-party-guarantor',
        diagnosis: 'Unilateral defection pays 0 vs. -1 for cooperation, making cheating irresistible.',
        action: 'Require both parties to place a 2-point bond with a neutral escrow agent forfeited upon defection.',
        expectedImpact: 'Flips (Cooperate, Cooperate) into a strictly dominant Nash Equilibrium.',
        anchorMove: 'Propose symmetric escrow bonding before exchanging sensitive concessions.',
        redLineToAvoid: 'Reject asymmetric bonds where only one party bears penalty exposure.',
      },
    ],
  },
  {
    id: 'chicken',
    title: 'Chicken (Brinkmanship)',
    subtitle: 'Two Asymmetric Equilibria & Catastrophic Collision Risk',
    summary:
      'Two rivals speed toward each other on a narrow road. Neither wants a catastrophic head-on crash (-10, -10), yet whoever commits credibly to going Straight forces the other to Swerve and captures the prestige win (+2, -1).',
    archetype: 'chicken-brinkmanship',
    archetypeLabel: 'Chicken / Brinkmanship',
    timeHorizon: 'one-shot',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Driver 1',
      role: 'Row Competitor',
      batna: 'Swerve to cap worst-case downside at -1.',
    },
    colPlayer: {
      id: 'col',
      name: 'Driver 2',
      role: 'Column Competitor',
      batna: 'Swerve to cap worst-case downside at -1.',
    },
    rowStrategies: [
      { id: 'r1', label: 'Swerve', summary: 'Yield right-of-way to avoid catastrophic crash.' },
      { id: 'r2', label: 'Straight', summary: 'Hold course and force opponent to blink.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'Swerve', summary: 'Yield right-of-way to avoid catastrophic crash.' },
      { id: 'c2', label: 'Straight', summary: 'Hold course and force opponent to blink.' },
    ],
    payoffs: [
      [
        {
          rowPayoff: 0,
          colPayoff: 0,
          confidence: 'high',
          note: 'Mutual de-escalation: safe draw, zero collision risk.',
        },
        {
          rowPayoff: -1,
          colPayoff: 2,
          confidence: 'high',
          note: 'Pure Nash Equilibrium: Driver 1 yields, Driver 2 wins brinkmanship.',
        },
      ],
      [
        {
          rowPayoff: 2,
          colPayoff: -1,
          confidence: 'high',
          note: 'Pure Nash Equilibrium: Driver 1 commits credibly, Driver 2 yields.',
        },
        {
          rowPayoff: -10,
          colPayoff: -10,
          confidence: 'high',
          note: 'Catastrophic collision: mutually destructive escalation.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-spectators',
        name: 'Audience / Domestic Constituents',
        alignedWith: 'external',
        power: 'Raises reputational cost of blinking unilaterally ("losing face").',
        redLine: 'Punishes visible humiliation unless an honorable off-ramp is framed.',
      },
    ],
    incentives: [
      {
        id: 'inc-chick-prestige',
        player: 'row',
        label: 'Deterrence Reputation',
        weight: 'secondary',
        nonMonetary: true,
        description: 'Standing firm yields +2 and builds toughness for future standoffs.',
      },
      {
        id: 'inc-chick-survival',
        player: 'col',
        label: 'Avoid Catastrophic Crash',
        weight: 'primary',
        nonMonetary: true,
        description: 'Mutual escalation (-10) dominates all other fears once collision looks certain.',
      },
    ],
    credibilityNotes: [
      'In Chicken, the player who visibly removes their own ability to swerve ("throwing the steering wheel out the window") wins—provided the other player sees it in time.',
      'If BOTH players pre-commit blindly, catastrophic collision (-10, -10) becomes unavoidable.',
    ],
    sliders: [
      {
        id: 'chicken-crash-severity',
        label: 'Catastrophic Collision Severity',
        description: 'Adjusts the mutual disaster payoff when both sides refuse to blink.',
        min: -10,
        max: 8,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Total Ruin (-20)',
        highLabel: 'Mild Scrape (-2)',
        impacts: [{ rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 1, colDeltaPerUnit: 1 }],
      },
    ],
    levers: [
      {
        id: 'lever-chicken-commit',
        title: 'Visible, Irreversible Commitment Signal',
        category: 'conditional-concession',
        diagnosis: 'Two pure equilibria exist; cheap talk will not make the rival swerve.',
        action: 'Make a public, costly commitment to holding course early enough for the counterpart to observe and adjust.',
        expectedImpact: 'Selects your preferred (Straight, Swerve) equilibrium before the counterpart locks in.',
        anchorMove: 'Publicly bind your team to an explicit red line backed by board/stakeholder mandate.',
        redLineToAvoid: 'Never escalate after the counterpart has already visibly locked their own steering wheel.',
      },
      {
        id: 'lever-chicken-offramp',
        title: 'Build a Golden Bridge (Mutual Face-Saving Off-Ramp)',
        category: 'framing',
        diagnosis: 'Cornered opponents prefer risking crash over public humiliation.',
        action: 'Propose a synchronized, third-party-announced mutual de-escalation so neither side looks like the sole blinker.',
        expectedImpact: 'Unlocks safe (Swerve, Swerve) coordination and eliminates tail-risk ruin.',
        anchorMove: 'Use a neutral mediator to announce simultaneous de-escalation steps.',
        redLineToAvoid: 'Avoid victory laps or gloating rhetoric while the opponent is backing down.',
      },
    ],
  },
  {
    id: 'stag-hunt',
    title: 'Stag Hunt',
    subtitle: 'Payoff-Dominant Cooperation vs. Risk-Dominant Safety',
    summary:
      'Two hunters can jointly bring down a high-value Stag (4, 4), but if either loses confidence and chases a solo Hare (2, 2), the partner waiting for the Stag goes hungry (0). The game models trust, joint ventures, and coalition assurance.',
    archetype: 'stag-hunt',
    archetypeLabel: 'Stag Hunt (Trust & Assurance)',
    timeHorizon: 'repeated',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Hunter 1',
      role: 'Row Partner',
      batna: 'Hunt Hare solo for a guaranteed payoff of 2.',
    },
    colPlayer: {
      id: 'col',
      name: 'Hunter 2',
      role: 'Column Partner',
      batna: 'Hunt Hare solo for a guaranteed payoff of 2.',
    },
    rowStrategies: [
      { id: 'r1', label: 'Stag', summary: 'Commit full effort to high-reward joint hunt.' },
      { id: 'r2', label: 'Hare', summary: 'Play it safe and capture smaller guaranteed solo reward.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'Stag', summary: 'Commit full effort to high-reward joint hunt.' },
      { id: 'c2', label: 'Hare', summary: 'Play it safe and capture smaller guaranteed solo reward.' },
    ],
    payoffs: [
      [
        {
          rowPayoff: 4,
          colPayoff: 4,
          confidence: 'high',
          note: 'Payoff-dominant Nash Equilibrium: full cooperation maximizes mutual value.',
        },
        {
          rowPayoff: 0,
          colPayoff: 3,
          confidence: 'high',
          note: 'Hunter 1 commits alone and gets zero while Hunter 2 takes an uncontested Hare.',
        },
      ],
      [
        {
          rowPayoff: 3,
          colPayoff: 0,
          confidence: 'high',
          note: 'Hunter 1 plays safe while Hunter 2 is left stranded.',
        },
        {
          rowPayoff: 2,
          colPayoff: 2,
          confidence: 'high',
          note: 'Risk-dominant Nash Equilibrium: safe minimax floor, but forfeits half the upside.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-risk-committee',
        name: 'Internal Risk / Finance Committee',
        alignedWith: 'row',
        power: 'Favors minimax safety (Hare = 2) whenever partner reliability falls below 50%.',
        redLine: 'Blocks joint investment unless partner co-invests visibly upfront.',
      },
    ],
    incentives: [
      {
        id: 'inc-stag-upside',
        player: 'row',
        label: 'Shared Joint-Venture Upside',
        weight: 'primary',
        nonMonetary: false,
        description: 'Joint Stag payoff (4) doubles the solo Hare alternative (2).',
      },
      {
        id: 'inc-stag-assurance',
        player: 'col',
        label: 'Fear of Unilateral Exposure',
        weight: 'primary',
        nonMonetary: true,
        description: 'Unlike Prisoner’s Dilemma, neither hunter wants to cheat—they only fear the other will panic.',
      },
    ],
    credibilityNotes: [
      'In Stag Hunt, communication CAN work—unlike Prisoner’s Dilemma—because mutual Stag is already a Nash Equilibrium once trust crosses the risk-dominance threshold.',
      'Visible upfront co-investment (skin in the game) eliminates strategic uncertainty.',
    ],
    sliders: [
      {
        id: 'stag-coordination-bonus',
        label: 'Joint Stag Synergy Bonus',
        description: 'Increases or reduces the upside of coordinated joint execution.',
        min: -2,
        max: 4,
        step: 0.5,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Low Synergy',
        highLabel: 'High Synergy',
        impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1, colDeltaPerUnit: 1 }],
      },
    ],
    levers: [
      {
        id: 'lever-stag-coinvest',
        title: 'Synchronized Upfront Co-Investment Milestones',
        category: 'phased-milestone',
        diagnosis: 'Strategic fear—not greed—traps players in the inferior (Hare, Hare) equilibrium.',
        action: 'Have both partners deposit matched upfront resources into a joint milestone account simultaneously.',
        expectedImpact: 'Pushes mutual belief above the 67% assurance threshold, locking in (Stag, Stag).',
        anchorMove: 'Propose an immediate, small synchronized resource commitment as Proof of Alignment.',
        redLineToAvoid: 'Avoid open-ended solo commitments before the partner matches your first tranche.',
      },
      {
        id: 'lever-stag-floor',
        title: 'Co-Insurance Downside Floor',
        category: 'downside-protection',
        diagnosis: 'The 0 payoff when abandoned makes risk-averse teams default to Hare.',
        action: 'Add a break-fee or shared salvage clause so an abandoned partner recovers 1.5 points.',
        expectedImpact: 'Makes Stag both payoff-dominant AND risk-dominant.',
        anchorMove: 'Include reciprocal cancellation cost-sharing in the MOU.',
        redLineToAvoid: 'Do not enter without clear visibility into partner resource allocation.',
      },
    ],
  },
  {
    id: 'battle-of-sexes',
    title: 'Battle of the Sexes',
    subtitle: 'Asymmetric Coordination & Standards-Setting Bargaining',
    summary:
      'Two partners prefer spending the evening together rather than apart (0, 0), but Partner 1 prefers Opera (3, 2) while Partner 2 prefers Football (2, 3). Mirrors industry standards wars and joint-venture governance splits.',
    archetype: 'battle-of-sexes',
    archetypeLabel: 'Battle of the Sexes (Asymmetric Coordination)',
    timeHorizon: 'repeated',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Player 1',
      role: 'Opera Advocate',
      batna: 'Miscoordinate (0) — strongly prefers any joint plan over going alone.',
    },
    colPlayer: {
      id: 'col',
      name: 'Player 2',
      role: 'Football Advocate',
      batna: 'Miscoordinate (0) — strongly prefers any joint plan over going alone.',
    },
    rowStrategies: [
      { id: 'r1', label: 'Opera', summary: 'Coordinate on Player 1’s preferred standard.' },
      { id: 'r2', label: 'Football', summary: 'Coordinate on Player 2’s preferred standard.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'Opera', summary: 'Coordinate on Player 1’s preferred standard.' },
      { id: 'c2', label: 'Football', summary: 'Coordinate on Player 2’s preferred standard.' },
    ],
    payoffs: [
      [
        {
          rowPayoff: 3,
          colPayoff: 2,
          confidence: 'high',
          note: 'Pure Nash Equilibrium favoring Player 1.',
        },
        {
          rowPayoff: 0,
          colPayoff: 0,
          confidence: 'high',
          note: 'Coordination failure: both lose value.',
        },
      ],
      [
        {
          rowPayoff: 0,
          colPayoff: 0,
          confidence: 'high',
          note: 'Coordination failure: both lose value.',
        },
        {
          rowPayoff: 2,
          colPayoff: 3,
          confidence: 'high',
          note: 'Pure Nash Equilibrium favoring Player 2.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-ecosystem',
        name: 'Ecosystem / Shared Partners',
        alignedWith: 'external',
        power: 'Penalizes fragmented standards when the two principals fail to coordinate.',
        redLine: 'Refuses to invest until one unified plan is announced.',
      },
    ],
    incentives: [
      {
        id: 'inc-bos-together',
        player: 'row',
        label: 'Unified Coordination Value',
        weight: 'primary',
        nonMonetary: true,
        description: 'Even the less-preferred joint option (+2) beats going alone (0).',
      },
      {
        id: 'inc-bos-pref',
        player: 'col',
        label: 'Preferred Standard Advantage',
        weight: 'secondary',
        nonMonetary: false,
        description: 'Capturing one’s preferred venue/standard adds +1 surplus.',
      },
    ],
    credibilityNotes: [
      'First-mover commitment (e.g., buying non-refundable Opera tickets) breaks symmetry immediately.',
      'In repeated play, alternating turns (Opera this week, Football next week) achieves a fair 2.5 average payoff with zero miscoordination.',
    ],
    sliders: [
      {
        id: 'bos-preference-gap',
        label: 'Preference Intensity Gap',
        description: 'Adjusts how strongly Player 1 prefers Opera over Football.',
        min: -1,
        max: 3,
        step: 0.5,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Indifferent',
        highLabel: 'Strong Preference',
        impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1 }],
      },
    ],
    levers: [
      {
        id: 'lever-bos-turn-taking',
        title: 'Alternating Schedule / Correlated Fair Split',
        category: 'phased-milestone',
        diagnosis: 'Simultaneous stubbornness risks wasteful (0, 0) miscoordination.',
        action: 'Commit to an explicit two-cycle schedule (Standard A in Phase 1, Standard B in Phase 2) or side-payment split.',
        expectedImpact: 'Eliminates mixed-strategy miscoordination waste and lifts expected payoff from 1.2 to 2.5.',
        anchorMove: 'Propose bundling the next two decisions together right now.',
        redLineToAvoid: 'Avoid ambiguous verbal expectations that invite both sides to book conflicting venues.',
      },
      {
        id: 'lever-bos-sidepayment',
        title: 'Compensatory Side-Payment for Preferred Standard',
        category: 'side-payment',
        diagnosis: 'Only a 1-point gap separates the two equilibria.',
        action: 'Offer a 0.5-point concession (e.g., cover dinner or integration cost) to lock in your preferred standard cleanly.',
        expectedImpact: 'Achieves instant consensus at (2.5, 2.5) with zero coordination failure.',
        anchorMove: 'Pair your preferred choice with an immediate sweetening perk.',
        redLineToAvoid: 'Do not over-concede more than the 1-point preference differential.',
      },
    ],
  },
  {
    id: 'matching-pennies',
    title: 'Matching Pennies',
    subtitle: 'Pure Zero-Sum Conflict with No Pure Equilibrium',
    summary:
      'A pure zero-sum game where every gain for Matcher (+1) is an exact loss for Mismatcher (-1). Any predictable choice is immediately exploited, leaving a unique 50/50 Mixed Strategy Nash Equilibrium.',
    archetype: 'matching-pennies',
    archetypeLabel: 'Zero-Sum Mixed Equilibrium',
    timeHorizon: 'repeated',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Matcher',
      role: 'Row Player (Seeks Match)',
      batna: 'Randomize 50/50 to guarantee expected payoff of 0.',
    },
    colPlayer: {
      id: 'col',
      name: 'Mismatcher',
      role: 'Column Player (Seeks Mismatch)',
      batna: 'Randomize 50/50 to guarantee expected payoff of 0.',
    },
    rowStrategies: [
      { id: 'r1', label: 'Heads', summary: 'Play Heads.' },
      { id: 'r2', label: 'Tails', summary: 'Play Tails.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'Heads', summary: 'Play Heads.' },
      { id: 'c2', label: 'Tails', summary: 'Play Tails.' },
    ],
    payoffs: [
      [
        { rowPayoff: 1, colPayoff: -1, confidence: 'high', note: 'Match on Heads: Matcher wins.' },
        { rowPayoff: -1, colPayoff: 1, confidence: 'high', note: 'Mismatch: Mismatcher wins.' },
      ],
      [
        { rowPayoff: -1, colPayoff: 1, confidence: 'high', note: 'Mismatch: Mismatcher wins.' },
        { rowPayoff: 1, colPayoff: -1, confidence: 'high', note: 'Match on Tails: Matcher wins.' },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-referee',
        name: 'Simultaneous Reveal Protocol',
        alignedWith: 'external',
        power: 'Prevents either player from observing the other’s move before committing.',
        redLine: 'Any information leak converts the game into a guaranteed loss for the leaked side.',
      },
    ],
    incentives: [
      {
        id: 'inc-mp-match',
        player: 'row',
        label: 'Predict & Mirror Opponent',
        weight: 'primary',
        nonMonetary: false,
        description: 'Pure zero-sum: value comes exclusively from out-guessing the opponent.',
      },
      {
        id: 'inc-mp-evade',
        player: 'col',
        label: 'Prevent Predictability',
        weight: 'primary',
        nonMonetary: false,
        description: 'Any detectable pattern is immediately exploited for -1.',
      },
    ],
    credibilityNotes: [
      'No pure Nash equilibrium exists—strategic unpredictability (mixed strategy) is the only unexploitable defense.',
      'In real markets (e.g., price promotions, cyber defense, penalty kicks), operational security around your move timing matters as much as the mix itself.',
    ],
    sliders: [
      {
        id: 'mp-heads-asymmetry',
        label: 'Heads Payoff Asymmetry',
        description: 'Shifts Matcher’s reward on (Heads, Heads), changing the optimal mixed-strategy probabilities.',
        min: 0,
        max: 3,
        step: 0.5,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Symmetric (1)',
        highLabel: 'High Heads Prize (4)',
        impacts: [{ rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1, colDeltaPerUnit: -1 }],
      },
    ],
    levers: [
      {
        id: 'lever-mp-randomize',
        title: 'Commit to Indifference-Calibrated Randomization',
        category: 'downside-protection',
        diagnosis: 'Zero-sum games punish any static habit or tell.',
        action: 'Select moves using the exact mixed-strategy probability ratio that leaves the opponent indifferent.',
        expectedImpact: 'Locks in the minimax value regardless of opponent intelligence.',
        anchorMove: 'Audit recent play patterns for predictability and randomize timing/channels.',
        redLineToAvoid: 'Never telegraph your move choice ahead of simultaneous commitment.',
      },
      {
        id: 'lever-mp-expand-pie',
        title: 'Reframe Out of Zero-Sum by Adding Value Dimensions',
        category: 'side-payment',
        diagnosis: 'Zero-sum structure guarantees zero net surplus creation.',
        action: 'Introduce non-zero-sum variables (bundle length, service tiers, or shared market expansion) to create positive-sum trades.',
        expectedImpact: 'Breaks pure adversarial cycling and opens mutually profitable agreements.',
        anchorMove: 'Propose multi-issue packaging instead of single-variable haggling.',
        redLineToAvoid: 'Avoid engaging in pure price-only matching wars with an equally capitalized rival.',
      },
    ],
  },
  {
    id: 'pascals-wager',
    title: "Pascal's Wager",
    subtitle: 'Extreme Asymmetric Tail Risk & Downside-Protection Dominance',
    summary:
      'Blaise Pascal’s classic decision-theoretic wager against an uncertain state of nature: when one branch carries catastrophic downside (-1000) and boundless upside (+1000) while the alternative carries only modest finite cost (-1 vs. 0), minimax downside protection overwhelmingly favors hedging.',
    archetype: 'pascals-wager',
    archetypeLabel: 'Asymmetric Downside / Minimax Dominance',
    timeHorizon: 'one-shot',
    isClassicTemplate: true,
    rowPlayer: {
      id: 'row',
      name: 'Decision Maker',
      role: 'Asymmetric Risk Strategist',
      batna: 'Believe / Hedge to cap worst-case downside at -1 instead of -1000.',
    },
    colPlayer: {
      id: 'col',
      name: 'State of Nature',
      role: 'Uncertain World State',
      batna: 'Exogenous state unaffected by player choices (0 across outcomes).',
    },
    rowStrategies: [
      { id: 'r1', label: 'Believe', summary: 'Incur small finite commitment cost to insure against catastrophic tail loss.' },
      { id: 'r2', label: 'Disbelieve', summary: 'Avoid small upfront cost while remaining fully exposed to tail catastrophe.' },
    ],
    colStrategies: [
      { id: 'c1', label: 'God Exists', summary: 'High-consequence state of the world holds.' },
      { id: 'c2', label: 'God Does Not Exist', summary: 'Null state of the world holds.' },
    ],
    payoffs: [
      [
        {
          rowPayoff: 1000,
          colPayoff: 0,
          rowRange: { min: 500, max: 1000, expected: 1000, confidence: 'low' },
          colRange: { min: 0, max: 0, expected: 0, confidence: 'high' },
          confidence: 'low',
          note: 'Asymmetric upside captured (+1000) with catastrophic tail risk fully hedged.',
        },
        {
          rowPayoff: -1,
          colPayoff: 0,
          rowRange: { min: -5, max: 0, expected: -1, confidence: 'high' },
          colRange: { min: 0, max: 0, expected: 0, confidence: 'high' },
          confidence: 'high',
          note: 'Modest finite insurance/opportunity cost (-1) if the null state holds.',
        },
      ],
      [
        {
          rowPayoff: -1000,
          colPayoff: 0,
          rowRange: { min: -1000, max: -500, expected: -1000, confidence: 'low' },
          colRange: { min: 0, max: 0, expected: 0, confidence: 'high' },
          confidence: 'low',
          note: 'Unhedged catastrophic ruin (-1000) — extreme minimax vulnerability.',
        },
        {
          rowPayoff: 0,
          colPayoff: 0,
          rowRange: { min: 0, max: 0, expected: 0, confidence: 'high' },
          colRange: { min: 0, max: 0, expected: 0, confidence: 'high' },
          confidence: 'high',
          note: 'Status-quo neutral outcome (0) — saves only 1 unit of upfront cost.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-tail-risk',
        name: 'Irreversible Tail-Risk Exposure',
        alignedWith: 'external',
        power: 'Cannot be undone once the adverse state of nature is revealed.',
        redLine: 'Any non-trivial probability (>0.1%) of -1000 ruin outweighs saving 1 unit today.',
      },
    ],
    incentives: [
      {
        id: 'inc-pascal-ruin',
        player: 'row',
        label: 'Avoid Existential Ruin (Minimax)',
        weight: 'primary',
        nonMonetary: true,
        description: 'Protecting the worst-case floor (-1 vs. -1000) dominates minor upfront optimization.',
      },
      {
        id: 'inc-pascal-cost',
        player: 'row',
        label: 'Finite Opportunity Cost',
        weight: 'secondary',
        nonMonetary: false,
        description: 'Small ongoing discipline/hedging cost (-1) paid across all states.',
      },
    ],
    credibilityNotes: [
      'State of Nature is non-strategic (all column payoffs = 0), so both (Believe, God Exists) and (Disbelieve, God Does Not Exist) appear as pure Nash equilibria—making Minimax Robustness the decisive executive criterion.',
      'Direct executive parallel: existential cyber insurance, dual-sourcing critical infrastructure, and catastrophic compliance hedging.',
    ],
    sliders: [
      {
        id: 'pascal-opportunity-cost',
        label: 'Upfront Cost of Hedging / Belief',
        description: 'Tests how large the finite hedging cost can grow before minimax dominance weakens.',
        min: 0,
        max: 50,
        step: 1,
        defaultValue: 1,
        unit: 'pts',
        lowLabel: 'Zero Cost',
        highLabel: 'Heavy Cost (-50)',
        impacts: [{ rowIndex: 0, colIndex: 1, rowDeltaPerUnit: -1 }],
      },
    ],
    levers: [
      {
        id: 'lever-pascal-hedge',
        title: 'Buy Cheap Convex Tail-Risk Insurance',
        category: 'downside-protection',
        diagnosis: 'Even a 1% probability of catastrophic -1000 ruin swamps a 1-point savings.',
        action: 'Commit to the low-cost hedge immediately whenever worst-case exposure is asymmetric by orders of magnitude.',
        expectedImpact: 'Lifts minimax guaranteed floor from -1000 to -1 while preserving +1000 upside.',
        anchorMove: 'Quantify maximum survivable downside first, then price the minimum viable hedge.',
        redLineToAvoid: 'Never optimize expected value on point estimates while ignoring existential ruin branches.',
      },
      {
        id: 'lever-pascal-cap-cost',
        title: 'Keep Hedging Overhead Small & Reversible',
        category: 'phased-milestone',
        diagnosis: 'Overpaying for redundant hedges erodes baseline returns if the benign state holds.',
        action: 'Design lean, scalable risk controls that cap the null-state penalty close to -1.',
        expectedImpact: 'Maintains overwhelming asymmetry across wide probability uncertainty.',
        anchorMove: 'Review hedge cost quarterly against updated tail-event likelihoods.',
        redLineToAvoid: 'Do not confuse low probability with zero impact when the tail outcome is irreversible.',
      },
    ],
  },
]

export const ALL_SCENARIOS: readonly GameModel[] = [
  ...EXECUTIVE_SCENARIOS,
  ...CLASSIC_TEMPLATES,
]

export const DEFAULT_SCENARIO_ID = 'vendor-lock-in'

export function getScenarioById(id: string): GameModel | undefined {
  const found = ALL_SCENARIOS.find((scenario) => scenario.id === id)
  return found ? cloneGameModel(found) : undefined
}

export function createDefaultGameModel(): GameModel {
  return cloneGameModel(VENDOR_LOCK_IN_SCENARIO)
}
