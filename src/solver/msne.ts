import type { MatrixGame, MixedStrategyEquilibrium } from '../types/game'

const EPSILON = 1e-9

function normalizeZero(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : value
}

function formatNumber(value: number): string {
  const clean = normalizeZero(value)
  if (Number.isInteger(clean)) {
    return String(clean)
  }
  return Number(clean.toFixed(4)).toString()
}

function formatPercent(prob: number): string {
  const pct = normalizeZero(prob * 100)
  return `${Number(pct.toFixed(2))}%`
}

/**
 * Computes the strictly interior Mixed Strategy Nash Equilibrium (MSNE) for a 2x2 normal-form game.
 *
 * Returns `null` if:
 * - The game is not 2x2
 * - Any payoff is non-finite
 * - Either player's indifference denominator is 0 (degenerate/parallel payoffs)
 * - No strictly interior mixed equilibrium (0 < p < 1 and 0 < q < 1) exists
 */
export function computeMixedEquilibrium(game: MatrixGame): MixedStrategyEquilibrium | null {
  if (
    game.rowStrategies.length !== 2 ||
    game.colStrategies.length !== 2 ||
    game.payoffs.length !== 2 ||
    game.payoffs[0]?.length !== 2 ||
    game.payoffs[1]?.length !== 2
  ) {
    return null
  }

  const c00 = game.payoffs[0][0]
  const c01 = game.payoffs[0][1]
  const c10 = game.payoffs[1][0]
  const c11 = game.payoffs[1][1]

  // Row player payoffs:
  // [ a, b ]
  // [ c, d ]
  const a = c00.rowPayoff
  const b = c01.rowPayoff
  const c = c10.rowPayoff
  const d = c11.rowPayoff

  // Column player payoffs:
  // [ w, x ]
  // [ y, z ]
  const w = c00.colPayoff
  const x = c01.colPayoff
  const y = c10.colPayoff
  const z = c11.colPayoff

  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(c) ||
    !Number.isFinite(d) ||
    !Number.isFinite(w) ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z)
  ) {
    return null
  }

  // Row player indifference: a*q + b*(1 - q) = c*q + d*(1 - q)  =>  (a - b - c + d)*q = d - b
  const colDenom = a - b - c + d
  // Column player indifference: w*p + y*(1 - p) = x*p + z*(1 - p)  =>  (w - x - y + z)*p = z - y
  const rowDenom = w - x - y + z

  if (Math.abs(colDenom) <= EPSILON || Math.abs(rowDenom) <= EPSILON) {
    return null
  }

  const colProb = (d - b) / colDenom
  const rowProb = (z - y) / rowDenom

  if (
    rowProb <= EPSILON ||
    rowProb >= 1 - EPSILON ||
    colProb <= EPSILON ||
    colProb >= 1 - EPSILON
  ) {
    return null
  }

  const expectedRowPayoff = normalizeZero(a * colProb + b * (1 - colProb))
  const expectedColPayoff = normalizeZero(w * rowProb + y * (1 - rowProb))

  const rowName = game.rowPlayer.name
  const colName = game.colPlayer.name
  const r0 = game.rowStrategies[0].label
  const r1 = game.rowStrategies[1].label
  const c0 = game.colStrategies[0].label
  const c1 = game.colStrategies[1].label

  const indifferenceSteps: string[] = [
    `Make ${rowName} indifferent between "${r0}" and "${r1}" (let q = P(${colName} plays "${c0}")): ${formatNumber(a)}q + ${formatNumber(b)}(1 - q) = ${formatNumber(c)}q + ${formatNumber(d)}(1 - q).`,
    `Solve for q: (${formatNumber(colDenom)})q = ${formatNumber(d - b)} => q = ${formatNumber(colProb)} (${formatPercent(colProb)} "${c0}", ${formatPercent(1 - colProb)} "${c1}").`,
    `${rowName}'s expected payoff: E[u_${rowName}] = ${formatNumber(a)}(${formatNumber(colProb)}) + ${formatNumber(b)}(${formatNumber(1 - colProb)}) = ${formatNumber(expectedRowPayoff)}.`,
    `Make ${colName} indifferent between "${c0}" and "${c1}" (let p = P(${rowName} plays "${r0}")): ${formatNumber(w)}p + ${formatNumber(y)}(1 - p) = ${formatNumber(x)}p + ${formatNumber(z)}(1 - p).`,
    `Solve for p: (${formatNumber(rowDenom)})p = ${formatNumber(z - y)} => p = ${formatNumber(rowProb)} (${formatPercent(rowProb)} "${r0}", ${formatPercent(1 - rowProb)} "${r1}").`,
    `${colName}'s expected payoff: E[u_${colName}] = ${formatNumber(w)}(${formatNumber(rowProb)}) + ${formatNumber(y)}(${formatNumber(1 - rowProb)}) = ${formatNumber(expectedColPayoff)}.`,
  ]

  return {
    rowProb,
    colProb,
    expectedRowPayoff,
    expectedColPayoff,
    indifferenceSteps,
  }
}
