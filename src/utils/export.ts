import { cloneGameModel } from '../services/mockScenarios.ts'
import { MAX_STRATEGIES, MIN_STRATEGIES } from '../state/gameReducer.ts'
import type {
  ConfidenceLevel,
  GameArchetype,
  GameModel,
  Incentive,
  Lever,
  PayoffCell,
  PayoffRange,
  SensitivitySlider,
  SolverResult,
  Strategy,
  TimeHorizon,
  VetoPlayer,
} from '../types/strategy.ts'

export interface ExportBundle {
  schemaVersion: 1
  exportedAt: string
  model: GameModel
  sliderOverrides: Record<string, number>
}

export interface ImportedGamePayload {
  model: GameModel
  sliderOverrides: Record<string, number>
}

const SHARE_HASH_PREFIX = '#model='

function formatNumber(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(2)))
}

function formatPercent(prob: number): string {
  const pct = prob * 100
  if (Math.abs(pct - Math.round(pct)) < 0.05) {
    return `${Math.round(pct)}%`
  }
  return `${pct.toFixed(1)}%`
}

function formatSigned(value: number, unit?: string): string {
  const formatted = formatNumber(value)
  const prefix = value > 0 ? '+' : ''
  return unit ? `${prefix}${formatted} ${unit}` : `${prefix}${formatted}`
}

function escapeMdCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function escapeCsvCell(value: string | number): string {
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function buildExportFilename(title: string, ext: 'md' | 'json' | 'csv'): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${slug || 'strategic-model'}.${ext}`
}

export function serializeMarkdownBrief(
  baseModel: GameModel,
  effectiveModel: GameModel,
  sliderOverrides: Record<string, number>,
  solverResult: SolverResult,
): string {
  const lines: string[] = []
  const rowPlayerName = effectiveModel.rowPlayer.name.trim() || 'Row Player'
  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Column Player'

  lines.push(`# Strategic Executive Brief: ${effectiveModel.title}`)
  if (effectiveModel.subtitle) {
    lines.push(`*${effectiveModel.subtitle}*`)
  }
  lines.push('')
  lines.push(
    `- **Game Archetype:** ${effectiveModel.archetypeLabel}  \n- **Time Horizon:** ${
      effectiveModel.timeHorizon === 'repeated' ? 'Repeated Game' : 'One-Shot'
    }  \n- **Principals:** ${rowPlayerName} (Row) vs. ${colPlayerName} (Column)`,
  )
  if (effectiveModel.summary) {
    lines.push('')
    lines.push(effectiveModel.summary)
  }

  // Stakeholder & Context Map
  const hasContext =
    effectiveModel.rowPlayer.batna ||
    effectiveModel.colPlayer.batna ||
    effectiveModel.vetoPlayers.length > 0 ||
    effectiveModel.incentives.length > 0 ||
    effectiveModel.credibilityNotes.length > 0

  if (hasContext) {
    lines.push('')
    lines.push('## 1. Stakeholder, BATNA & Incentive Map')

    if (effectiveModel.rowPlayer.batna || effectiveModel.colPlayer.batna) {
      lines.push('')
      lines.push('### BATNA & Walk-Away Asymmetry')
      if (effectiveModel.rowPlayer.batna) {
        lines.push(`- **${rowPlayerName}:** ${effectiveModel.rowPlayer.batna}`)
      }
      if (effectiveModel.colPlayer.batna) {
        lines.push(`- **${colPlayerName}:** ${effectiveModel.colPlayer.batna}`)
      }
    }

    if (effectiveModel.vetoPlayers.length > 0) {
      lines.push('')
      lines.push('### Hidden & Veto Players')
      for (const vp of effectiveModel.vetoPlayers) {
        const side =
          vp.alignedWith === 'row'
            ? rowPlayerName
            : vp.alignedWith === 'col'
              ? colPlayerName
              : 'External'
        lines.push(`- **${vp.name}** *(${side})* — Power: ${vp.power} | Red Line: ${vp.redLine}`)
      }
    }

    if (effectiveModel.incentives.length > 0) {
      lines.push('')
      lines.push('### Real Incentives')
      for (const inc of effectiveModel.incentives) {
        const owner = inc.player === 'row' ? rowPlayerName : colPlayerName
        const tags = [inc.weight === 'primary' ? 'Primary' : 'Secondary']
        if (inc.nonMonetary) tags.push('Non-monetary')
        lines.push(`- **${owner} — ${inc.label}** *(${tags.join(', ')})*: ${inc.description}`)
      }
    }

    if (effectiveModel.credibilityNotes.length > 0) {
      lines.push('')
      lines.push('### Credibility & Cheap-Talk Notes')
      for (const note of effectiveModel.credibilityNotes) {
        lines.push(`- ${note}`)
      }
    }
  }

  // Payoff Matrix
  const shiftedSliders = baseModel.sliders.filter((slider) => {
    const current = sliderOverrides[slider.id] ?? slider.defaultValue
    return Math.abs(current - slider.defaultValue) > 1e-6
  })

  lines.push('')
  lines.push(
    shiftedSliders.length > 0
      ? '## 2. Payoff Matrix (Live Sensitivity-Adjusted)'
      : '## 2. Payoff Matrix',
  )
  lines.push('')
  lines.push(`Format: \`(${rowPlayerName}, ${colPlayerName})\``)
  lines.push('')

  const psneSet = new Set(solverResult.pureEquilibria.map((c) => `${c.row}-${c.col}`))
  const paretoSet = new Set(solverResult.paretoOptimal.map((c) => `${c.row}-${c.col}`))
  const headerCols = [
    `${escapeMdCell(rowPlayerName)} \\\\ ${escapeMdCell(colPlayerName)}`,
    ...effectiveModel.colStrategies.map((s) => escapeMdCell(s.label)),
  ]
  lines.push(`| ${headerCols.join(' | ')} |`)
  lines.push(`| ${headerCols.map(() => '---').join(' | ')} |`)

  for (let r = 0; r < effectiveModel.rowStrategies.length; r += 1) {
    const rowCells = [escapeMdCell(effectiveModel.rowStrategies[r].label)]
    for (let c = 0; c < effectiveModel.colStrategies.length; c += 1) {
      const cell = effectiveModel.payoffs[r]?.[c]
      if (!cell) {
        rowCells.push('—')
        continue
      }
      const tags: string[] = []
      if (psneSet.has(`${r}-${c}`)) tags.push('★ PSNE')
      if (paretoSet.has(`${r}-${c}`)) tags.push('Pareto')
      if (cell.confidence) tags.push(`${cell.confidence} conf`)
      const suffix = tags.length > 0 ? ` *(${tags.join(', ')})*` : ''
      rowCells.push(`(${formatNumber(cell.rowPayoff)}, ${formatNumber(cell.colPayoff)})${suffix}`)
    }
    lines.push(`| ${rowCells.join(' | ')} |`)
  }

  // Sensitivity Sliders & Tipping Points
  if (baseModel.sliders.length > 0) {
    lines.push('')
    lines.push('## 3. Sensitivity Assumptions & Tipping Points')
    lines.push('')
    for (const slider of baseModel.sliders) {
      const current = sliderOverrides[slider.id] ?? slider.defaultValue
      const changed = Math.abs(current - slider.defaultValue) > 1e-6
      const status = changed
        ? `**(shifted from ${formatSigned(slider.defaultValue, slider.unit)})**`
        : '(baseline)'
      lines.push(`- **${slider.label}:** ${formatSigned(current, slider.unit)} ${status}`)
    }

    const tippingPoints = solverResult.robustness?.tippingPoints ?? []
    if (tippingPoints.length > 0) {
      lines.push('')
      lines.push('### Detected Equilibrium Tipping Points')
      for (const tp of tippingPoints) {
        const sliderUnit = baseModel.sliders.find((s) => s.id === tp.sliderId)?.unit
        lines.push(
          `- **${tp.sliderLabel}** at \`${formatSigned(tp.thresholdValue, sliderUnit)}\`: shifts from *${tp.fromEquilibrium}* → *${tp.toEquilibrium}*`,
        )
      }
    }
  }

  // Equilibrium & Robustness Analysis
  const robustness = solverResult.robustness
  lines.push('')
  lines.push('## 4. Equilibrium & Downside-Protection Analysis')

  if (robustness?.recommendedRowLabel) {
    lines.push('')
    lines.push(`- **Recommended Posture (${rowPlayerName}):** ${robustness.recommendedRowLabel}`)
    lines.push(`- **Rationale:** ${robustness.recommendedRationale}`)
    if (robustness.expectedRowValueRange) {
      const rng = robustness.expectedRowValueRange
      lines.push(
        `- **Expected Payoff Range:** Min \`${formatNumber(rng.min)}\` | Expected \`${formatNumber(
          rng.expected,
        )}\` | Max \`${formatNumber(rng.max)}\``,
      )
    }
    if (robustness.rowMinimax) {
      lines.push(
        `- **Downside Protection (${rowPlayerName} Minimax Floor):** ${robustness.rowMinimax.strategyLabel} guarantees at least \`${formatNumber(
          robustness.rowMinimax.guaranteedPayoff,
        )}\``,
      )
    }
    if (robustness.colMinimax) {
      lines.push(
        `- **Counterpart Security Floor (${colPlayerName}):** ${robustness.colMinimax.strategyLabel} guarantees at least \`${formatNumber(
          robustness.colMinimax.guaranteedPayoff,
        )}\``,
      )
    }
  }

  lines.push('')
  lines.push(`### Pure Strategy Nash Equilibria (${solverResult.pureEquilibria.length})`)
  if (solverResult.pureEquilibria.length === 0) {
    lines.push('- None in pure strategies.')
  } else {
    for (const eq of solverResult.pureEquilibria) {
      const rLabel = effectiveModel.rowStrategies[eq.row]?.label ?? `Row ${eq.row + 1}`
      const cLabel = effectiveModel.colStrategies[eq.col]?.label ?? `Col ${eq.col + 1}`
      const cell = effectiveModel.payoffs[eq.row]?.[eq.col]
      const payoffStr = cell
        ? ` → (${formatNumber(cell.rowPayoff)}, ${formatNumber(cell.colPayoff)})`
        : ''
      lines.push(`- **(${rLabel}, ${cLabel})**${payoffStr}`)
    }
  }

  if (solverResult.mixedEquilibrium) {
    const msne = solverResult.mixedEquilibrium
    lines.push('')
    lines.push('### 2×2 Mixed Strategy Nash Equilibrium')
    lines.push(
      `- **${rowPlayerName}:** ${formatPercent(msne.rowProb)} ${
        effectiveModel.rowStrategies[0]?.label ?? 'Row 1'
      } / ${formatPercent(1 - msne.rowProb)} ${
        effectiveModel.rowStrategies[1]?.label ?? 'Row 2'
      } (Expected Payoff: \`${formatNumber(msne.expectedRowPayoff)}\`)`,
    )
    lines.push(
      `- **${colPlayerName}:** ${formatPercent(msne.colProb)} ${
        effectiveModel.colStrategies[0]?.label ?? 'Col 1'
      } / ${formatPercent(1 - msne.colProb)} ${
        effectiveModel.colStrategies[1]?.label ?? 'Col 2'
      } (Expected Payoff: \`${formatNumber(msne.expectedColPayoff)}\`)`,
    )
    if (msne.indifferenceSteps.length > 0) {
      lines.push('')
      for (const step of msne.indifferenceSteps) {
        lines.push(`  - ${step}`)
      }
    }
  }

  if (solverResult.dominanceSteps.length > 0) {
    lines.push('')
    lines.push('### Iterated Dominance Elimination')
    solverResult.dominanceSteps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step.rationale}`)
    })
  }

  lines.push('')
  lines.push(`### Pareto Optimal Outcomes (${solverResult.paretoOptimal.length})`)
  if (solverResult.paretoOptimal.length === 0) {
    lines.push('- None identified.')
  } else {
    const labels = solverResult.paretoOptimal.map((c) => {
      const rLabel = effectiveModel.rowStrategies[c.row]?.label ?? `Row ${c.row + 1}`
      const cLabel = effectiveModel.colStrategies[c.col]?.label ?? `Col ${c.col + 1}`
      return `(${rLabel}, ${cLabel})`
    })
    lines.push(`- ${labels.join(', ')}`)
  }

  if (robustness && robustness.structuralFlags.length > 0) {
    lines.push('')
    lines.push('### Structural & Commitment Warnings')
    for (const flag of robustness.structuralFlags) {
      lines.push(
        `- **[${flag.severity.toUpperCase()}] ${flag.title}:** ${flag.explanation} *Mechanism fix:* ${flag.suggestedMechanism}`,
      )
    }
  }

  // Leverage Playbook
  if (effectiveModel.levers.length > 0) {
    lines.push('')
    lines.push('## 5. Leverage & Mechanism Design Playbook')
    for (const lever of effectiveModel.levers) {
      lines.push('')
      lines.push(`### ${lever.title} *(${lever.category})*`)
      lines.push(`- **Diagnosis:** ${lever.diagnosis}`)
      lines.push(`- **Action:** ${lever.action}`)
      lines.push(`- **Expected Impact:** ${lever.expectedImpact}`)
      if (lever.anchorMove) {
        lines.push(`- **Anchor First:** ${lever.anchorMove}`)
      }
      if (lever.redLineToAvoid) {
        lines.push(`- **Red Line to Avoid:** ${lever.redLineToAvoid}`)
      }
    }
  }

  lines.push('')
  lines.push('---')
  lines.push('*Generated by AI Strategic Negotiation & Game Theory Copilot*')
  return lines.join('\n')
}

export function serializePayoffCsv(
  effectiveModel: GameModel,
  solverResult: SolverResult,
): string {
  const rowPlayerName = effectiveModel.rowPlayer.name.trim() || 'Row Player'
  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Column Player'
  const psneSet = new Set(solverResult.pureEquilibria.map((c) => `${c.row}-${c.col}`))
  const paretoSet = new Set(solverResult.paretoOptimal.map((c) => `${c.row}-${c.col}`))

  const header: string[] = ['Row Strategy']
  for (const col of effectiveModel.colStrategies) {
    header.push(`${col.label} (${rowPlayerName})`)
    header.push(`${col.label} (${colPlayerName})`)
    header.push(`${col.label} (Tags)`)
  }
  header.push('Row Minimax Floor')

  const rows: string[] = [header.map(escapeCsvCell).join(',')]

  for (let r = 0; r < effectiveModel.rowStrategies.length; r += 1) {
    const line: (string | number)[] = [effectiveModel.rowStrategies[r].label]
    let rowFloor = Infinity

    for (let c = 0; c < effectiveModel.colStrategies.length; c += 1) {
      const cell = effectiveModel.payoffs[r]?.[c]
      const rowPayoff = cell ? cell.rowPayoff : 0
      const colPayoff = cell ? cell.colPayoff : 0
      if (rowPayoff < rowFloor) rowFloor = rowPayoff

      const tags: string[] = []
      if (psneSet.has(`${r}-${c}`)) tags.push('PSNE')
      if (paretoSet.has(`${r}-${c}`)) tags.push('Pareto')
      if (solverResult.rowBestResponses[r]?.[c]) tags.push('Row BR')
      if (solverResult.colBestResponses[r]?.[c]) tags.push('Col BR')
      if (cell?.confidence) tags.push(`conf:${cell.confidence}`)

      line.push(formatNumber(rowPayoff))
      line.push(formatNumber(colPayoff))
      line.push(tags.join('; '))
    }

    line.push(Number.isFinite(rowFloor) ? formatNumber(rowFloor) : '')
    rows.push(line.map(escapeCsvCell).join(','))
  }

  return rows.join('\r\n')
}

export function serializeGameJson(
  model: GameModel,
  sliderOverrides: Record<string, number>,
): string {
  const bundle: ExportBundle = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    model: cloneGameModel(model),
    sliderOverrides: { ...sliderOverrides },
  }
  return JSON.stringify(bundle, null, 2)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isConfidenceLevel(value: unknown): value is ConfidenceLevel {
  return value === 'low' || value === 'medium' || value === 'high'
}

function sanitizeRange(raw: unknown): PayoffRange | undefined {
  if (!isRecord(raw)) return undefined
  if (
    typeof raw.min !== 'number' ||
    !Number.isFinite(raw.min) ||
    typeof raw.max !== 'number' ||
    !Number.isFinite(raw.max) ||
    typeof raw.expected !== 'number' ||
    !Number.isFinite(raw.expected)
  ) {
    return undefined
  }
  return {
    min: raw.min,
    max: raw.max,
    expected: raw.expected,
    confidence: isConfidenceLevel(raw.confidence) ? raw.confidence : 'medium',
  }
}

function validateStrategies(raw: unknown, prefix: 'r' | 'c', labelPrefix: string): Strategy[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Invalid model: missing ${labelPrefix} strategies array.`)
  }
  if (raw.length < MIN_STRATEGIES || raw.length > MAX_STRATEGIES) {
    throw new Error(
      `Invalid model: ${labelPrefix} strategies must have between ${MIN_STRATEGIES} and ${MAX_STRATEGIES} entries (found ${raw.length}).`,
    )
  }
  return raw.map((item, idx) => {
    if (!isRecord(item) || typeof item.label !== 'string' || !item.label.trim()) {
      throw new Error(`Invalid model: ${labelPrefix} strategy #${idx + 1} requires a non-empty label.`)
    }
    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `${prefix}${idx}`,
      label: item.label.trim(),
      summary: typeof item.summary === 'string' ? item.summary : undefined,
    }
  })
}

function validatePayoffs(raw: unknown, rows: number, cols: number): PayoffCell[][] {
  if (!Array.isArray(raw) || raw.length !== rows) {
    throw new Error(`Invalid model: payoffs must have exactly ${rows} rows.`)
  }
  return raw.map((rowArr, r) => {
    if (!Array.isArray(rowArr) || rowArr.length !== cols) {
      throw new Error(`Invalid model: payoff row ${r + 1} must have exactly ${cols} columns.`)
    }
    return rowArr.map((cell, c) => {
      if (
        !isRecord(cell) ||
        typeof cell.rowPayoff !== 'number' ||
        !Number.isFinite(cell.rowPayoff) ||
        typeof cell.colPayoff !== 'number' ||
        !Number.isFinite(cell.colPayoff)
      ) {
        throw new Error(
          `Invalid model: cell (${r + 1}, ${c + 1}) must contain finite numeric rowPayoff and colPayoff.`,
        )
      }
      return {
        rowPayoff: cell.rowPayoff,
        colPayoff: cell.colPayoff,
        rowRange: sanitizeRange(cell.rowRange),
        colRange: sanitizeRange(cell.colRange),
        confidence: isConfidenceLevel(cell.confidence) ? cell.confidence : undefined,
        note: typeof cell.note === 'string' ? cell.note : undefined,
      }
    })
  })
}

function sanitizeSliders(raw: unknown): SensitivitySlider[] {
  if (!Array.isArray(raw)) return []
  const sliders: SensitivitySlider[] = []
  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.label !== 'string' ||
      typeof item.min !== 'number' ||
      typeof item.max !== 'number' ||
      typeof item.step !== 'number' ||
      typeof item.defaultValue !== 'number' ||
      !Array.isArray(item.impacts)
    ) {
      continue
    }
    sliders.push({
      id: item.id,
      label: item.label,
      description: typeof item.description === 'string' ? item.description : '',
      min: item.min,
      max: item.max,
      step: item.step > 0 ? item.step : 1,
      defaultValue: item.defaultValue,
      unit: typeof item.unit === 'string' ? item.unit : undefined,
      lowLabel: typeof item.lowLabel === 'string' ? item.lowLabel : undefined,
      highLabel: typeof item.highLabel === 'string' ? item.highLabel : undefined,
      impacts: item.impacts.filter(isRecord).map((imp) => ({
        rowIndex: typeof imp.rowIndex === 'number' ? imp.rowIndex : undefined,
        colIndex: typeof imp.colIndex === 'number' ? imp.colIndex : undefined,
        rowDeltaPerUnit: typeof imp.rowDeltaPerUnit === 'number' ? imp.rowDeltaPerUnit : undefined,
        colDeltaPerUnit: typeof imp.colDeltaPerUnit === 'number' ? imp.colDeltaPerUnit : undefined,
      })),
    })
  }
  return sliders
}

function sanitizeVetoPlayers(raw: unknown): VetoPlayer[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) && typeof item.name === 'string' && item.name.trim().length > 0,
    )
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : `vp-${idx}`,
      name: String(item.name).trim(),
      alignedWith:
        item.alignedWith === 'row' || item.alignedWith === 'col' || item.alignedWith === 'external'
          ? item.alignedWith
          : 'external',
      power: typeof item.power === 'string' ? item.power : '',
      redLine: typeof item.redLine === 'string' ? item.redLine : '',
    }))
}

function sanitizeIncentives(raw: unknown): Incentive[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) && typeof item.label === 'string' && item.label.trim().length > 0,
    )
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : `inc-${idx}`,
      player: item.player === 'col' ? 'col' : 'row',
      label: String(item.label).trim(),
      weight: item.weight === 'secondary' ? 'secondary' : 'primary',
      nonMonetary: typeof item.nonMonetary === 'boolean' ? item.nonMonetary : undefined,
      description: typeof item.description === 'string' ? item.description : '',
    }))
}

function sanitizeLevers(raw: unknown): Lever[] {
  if (!Array.isArray(raw)) return []
  const validCategories = new Set<Lever['category']>([
    'side-payment',
    'conditional-concession',
    'phased-milestone',
    'third-party-guarantor',
    'downside-protection',
    'framing',
  ])
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) && typeof item.title === 'string' && item.title.trim().length > 0,
    )
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : `lever-${idx}`,
      title: String(item.title).trim(),
      category:
        typeof item.category === 'string' &&
        validCategories.has(item.category as Lever['category'])
          ? (item.category as Lever['category'])
          : 'framing',
      diagnosis: typeof item.diagnosis === 'string' ? item.diagnosis : '',
      action: typeof item.action === 'string' ? item.action : '',
      expectedImpact: typeof item.expectedImpact === 'string' ? item.expectedImpact : '',
      anchorMove: typeof item.anchorMove === 'string' ? item.anchorMove : undefined,
      redLineToAvoid: typeof item.redLineToAvoid === 'string' ? item.redLineToAvoid : undefined,
    }))
}

export function parseImportedGameJson(rawJson: string): ImportedGamePayload {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new Error('Could not parse JSON. Ensure the file contains valid JSON.')
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid JSON structure: expected an object.')
  }

  const rawModel = isRecord(parsed.model) ? parsed.model : parsed
  const rawOverrides = isRecord(parsed.sliderOverrides) ? parsed.sliderOverrides : {}

  if (!isRecord(rawModel.rowPlayer) || typeof rawModel.rowPlayer.name !== 'string') {
    throw new Error('Invalid model: missing rowPlayer.name.')
  }
  if (!isRecord(rawModel.colPlayer) || typeof rawModel.colPlayer.name !== 'string') {
    throw new Error('Invalid model: missing colPlayer.name.')
  }

  const rowStrategies = validateStrategies(rawModel.rowStrategies, 'r', 'row')
  const colStrategies = validateStrategies(rawModel.colStrategies, 'c', 'column')
  const payoffs = validatePayoffs(rawModel.payoffs, rowStrategies.length, colStrategies.length)
  const sliders = sanitizeSliders(rawModel.sliders)

  const timeHorizon: TimeHorizon = rawModel.timeHorizon === 'one-shot' ? 'one-shot' : 'repeated'
  const validArchetypes = new Set<GameArchetype>([
    'prisoners-dilemma',
    'chicken-brinkmanship',
    'stag-hunt',
    'battle-of-sexes',
    'matching-pennies',
    'pascals-wager',
    'commitment-problem',
    'asymmetric-negotiation',
    'custom',
  ])
  const archetype: GameArchetype =
    typeof rawModel.archetype === 'string' &&
    validArchetypes.has(rawModel.archetype as GameArchetype)
      ? (rawModel.archetype as GameArchetype)
      : 'custom'

  const model: GameModel = {
    id:
      typeof rawModel.id === 'string' && rawModel.id.trim()
        ? rawModel.id.trim()
        : `imported-${Date.now()}`,
    title:
      typeof rawModel.title === 'string' && rawModel.title.trim()
        ? rawModel.title.trim()
        : 'Imported Strategic Model',
    subtitle: typeof rawModel.subtitle === 'string' ? rawModel.subtitle : '',
    summary: typeof rawModel.summary === 'string' ? rawModel.summary : '',
    archetype,
    archetypeLabel:
      typeof rawModel.archetypeLabel === 'string' && rawModel.archetypeLabel.trim()
        ? rawModel.archetypeLabel.trim()
        : 'Custom Strategic Model',
    timeHorizon,
    isClassicTemplate:
      typeof rawModel.isClassicTemplate === 'boolean' ? rawModel.isClassicTemplate : false,
    rowPlayer: {
      id: 'row',
      name: rawModel.rowPlayer.name.trim() || 'Row Player',
      role: typeof rawModel.rowPlayer.role === 'string' ? rawModel.rowPlayer.role : undefined,
      batna: typeof rawModel.rowPlayer.batna === 'string' ? rawModel.rowPlayer.batna : undefined,
    },
    colPlayer: {
      id: 'col',
      name: rawModel.colPlayer.name.trim() || 'Column Player',
      role: typeof rawModel.colPlayer.role === 'string' ? rawModel.colPlayer.role : undefined,
      batna: typeof rawModel.colPlayer.batna === 'string' ? rawModel.colPlayer.batna : undefined,
    },
    rowStrategies,
    colStrategies,
    payoffs,
    vetoPlayers: sanitizeVetoPlayers(rawModel.vetoPlayers),
    incentives: sanitizeIncentives(rawModel.incentives),
    credibilityNotes: Array.isArray(rawModel.credibilityNotes)
      ? rawModel.credibilityNotes.filter((n): n is string => typeof n === 'string')
      : [],
    sliders,
    levers: sanitizeLevers(rawModel.levers),
  }

  const sliderOverrides: Record<string, number> = {}
  for (const slider of sliders) {
    const candidate = rawOverrides[slider.id]
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      sliderOverrides[slider.id] = Math.min(slider.max, Math.max(slider.min, candidate))
    } else {
      sliderOverrides[slider.id] = slider.defaultValue
    }
  }

  return { model, sliderOverrides }
}

function toBase64Url(utf8Text: string): string {
  const bytes = new TextEncoder().encode(utf8Text)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4))
  const binary = atob(normalized + padding)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export function encodeShareableUrl(
  model: GameModel,
  sliderOverrides: Record<string, number>,
  baseUrl?: string,
): string {
  const payload = JSON.stringify({
    schemaVersion: 1,
    model,
    sliderOverrides,
  })
  const encoded = toBase64Url(payload)
  const resolvedBase =
    baseUrl ??
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '')
  return `${resolvedBase}${SHARE_HASH_PREFIX}${encoded}`
}

export function decodeShareableHash(hash: string): ImportedGamePayload | null {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) {
    return null
  }
  const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim()
  if (!encoded) return null
  try {
    const decodedJson = fromBase64Url(encoded)
    return parseImportedGameJson(decodedJson)
  } catch {
    return null
  }
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
