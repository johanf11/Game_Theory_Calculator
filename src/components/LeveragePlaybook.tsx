import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import type { LeverCategory, StructuralFlag } from '../types/strategy.ts'

const LEVER_CATEGORY_META: Record<
  LeverCategory,
  { label: string; badgeClass: string }
> = {
  'side-payment': {
    label: 'Side Payment',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  'conditional-concession': {
    label: 'Conditional Concession',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-700/80 dark:bg-sky-950/60 dark:text-sky-200',
  },
  'phased-milestone': {
    label: 'Phased Milestone',
    badgeClass:
      'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-700/80 dark:bg-indigo-950/60 dark:text-indigo-200',
  },
  'third-party-guarantor': {
    label: 'Third-Party Guarantor',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/80 dark:bg-amber-950/60 dark:text-amber-200',
  },
  'downside-protection': {
    label: 'Downside Protection',
    badgeClass:
      'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-700/80 dark:bg-indigo-950/60 dark:text-indigo-200',
  },
  framing: {
    label: 'Framing',
    badgeClass:
      'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  },
}

const SEVERITY_STYLE: Record<
  StructuralFlag['severity'],
  {
    container: string
    badge: string
    label: string
    mechanismBox: string
  }
> = {
  critical: {
    container:
      'border-rose-300 bg-rose-50/75 dark:border-rose-800/80 dark:bg-rose-950/30',
    badge:
      'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-200',
    label: 'Critical Trap',
    mechanismBox:
      'border-rose-200 bg-white/90 text-rose-950 dark:border-rose-900/70 dark:bg-slate-950/60 dark:text-rose-100',
  },
  warning: {
    container:
      'border-amber-300 bg-amber-50/75 dark:border-amber-800/80 dark:bg-amber-950/30',
    badge:
      'border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200',
    label: 'Structural Warning',
    mechanismBox:
      'border-amber-200 bg-white/90 text-amber-950 dark:border-amber-900/70 dark:bg-slate-950/60 dark:text-amber-100',
  },
  info: {
    container:
      'border-sky-300 bg-sky-50/75 dark:border-sky-800/80 dark:bg-sky-950/30',
    badge:
      'border-sky-400 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200',
    label: 'Strategic Signal',
    mechanismBox:
      'border-sky-200 bg-white/90 text-sky-950 dark:border-sky-900/70 dark:bg-slate-950/60 dark:text-sky-100',
  },
}

function formatNum(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(1)))
}

export function LeveragePlaybook() {
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const solverResult = useWarRoomStore((s) => s.solverResult)

  const robustness = solverResult.robustness
  const structuralFlags = robustness?.structuralFlags ?? []
  const levers = effectiveModel.levers

  const rowPlayerName = effectiveModel.rowPlayer.name.trim() || 'Your Side'
  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Counterpart'

  return (
    <div className="space-y-5">
      {/* 1. Recommended Move & Downside Protection */}
      <section
        aria-labelledby="recommended-move-heading"
        className="rounded-xl border border-indigo-200/90 bg-indigo-50/45 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/25"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:text-indigo-300">
              Recommended Opening Posture
            </p>
            <h3
              id="recommended-move-heading"
              className="mt-0.5 text-base font-bold text-slate-950 dark:text-slate-50"
            >
              {robustness?.recommendedRowLabel ?? 'Evaluate Mixed or Conditional Moves'}
            </h3>
          </div>
          <span className="inline-flex items-center rounded-md border border-indigo-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-900 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200">
            {rowPlayerName}
          </span>
        </div>

        {robustness?.recommendedRationale && (
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {robustness.recommendedRationale}
          </p>
        )}

        {/* Expected Row Value Range */}
        {robustness?.expectedRowValueRange && (
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Downside Min
              </div>
              <div className="mt-0.5 text-sm font-bold text-rose-700 tabular-nums dark:text-rose-400">
                {formatNum(robustness.expectedRowValueRange.min)}
              </div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-white px-3 py-2 dark:border-indigo-800/80 dark:bg-slate-900">
              <div className="text-[10px] font-semibold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
                Expected
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-950 tabular-nums dark:text-slate-50">
                {formatNum(robustness.expectedRowValueRange.expected)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Upside Max
              </div>
              <div className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {formatNum(robustness.expectedRowValueRange.max)}
              </div>
            </div>
          </div>
        )}

        {/* Minimax Security Floors */}
        {(robustness?.rowMinimax || robustness?.colMinimax) && (
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {robustness.rowMinimax && (
              <div className="rounded-lg border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-900/90">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300">
                    Your Minimax Floor
                  </span>
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-bold text-indigo-900 tabular-nums dark:bg-indigo-950 dark:text-indigo-200">
                    ≥ {formatNum(robustness.rowMinimax.guaranteedPayoff)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {robustness.rowMinimax.strategyLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Worst case vs.{' '}
                  {effectiveModel.colStrategies[robustness.rowMinimax.worstCaseCell.col]
                    ?.label ?? `Col ${robustness.rowMinimax.worstCaseCell.col + 1}`}
                </p>
              </div>
            )}

            {robustness.colMinimax && (
              <div className="rounded-lg border border-slate-200 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-900/90">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                    {colPlayerName} Floor
                  </span>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-xs font-bold text-sky-900 tabular-nums dark:bg-sky-950 dark:text-sky-200">
                    ≥ {formatNum(robustness.colMinimax.guaranteedPayoff)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {robustness.colMinimax.strategyLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Worst case vs.{' '}
                  {effectiveModel.rowStrategies[robustness.colMinimax.worstCaseCell.row]
                    ?.label ?? `Row ${robustness.colMinimax.worstCaseCell.row + 1}`}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Commitment & Mechanism Design Detector */}
      <section aria-labelledby="structural-detector-heading" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3
            id="structural-detector-heading"
            className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300"
          >
            Commitment &amp; Mechanism Design Detector
          </h3>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
            {structuralFlags.length}{' '}
            {structuralFlags.length === 1 ? 'signal' : 'signals'}
          </span>
        </div>

        {structuralFlags.length === 0 ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-200">
            <span className="font-semibold">Aligned Structure:</span> No structural
            prisoner&apos;s-dilemma trap, Pareto gap, or commitment breakdown detected in
            the current payoff matrix.
          </div>
        ) : (
          <div className="space-y-2.5">
            {structuralFlags.map((flag) => {
              const style = SEVERITY_STYLE[flag.severity]
              return (
                <article
                  key={`${flag.kind}-${flag.title}`}
                  className={`rounded-xl border p-3.5 ${style.container}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                      {flag.title}
                    </h4>
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${style.badge}`}
                    >
                      {style.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {flag.explanation}
                  </p>
                  <div
                    className={`mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed ${style.mechanismBox}`}
                  >
                    <span className="font-bold">Mechanism Fix: </span>
                    {flag.suggestedMechanism}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* 3. "How to Change the Game" Playbook Cards */}
      <section aria-labelledby="change-game-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3
            id="change-game-heading"
            className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300"
          >
            How to Change the Game — Action Playbook
          </h3>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
            {levers.length} {levers.length === 1 ? 'lever' : 'levers'}
          </span>
        </div>

        {levers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
            No strategic levers modeled for this template yet. Use AI Intake or edit the
            payoff matrix to discover new commitment mechanisms.
          </div>
        ) : (
          <div className="space-y-3">
            {levers.map((lever, idx) => {
              const catMeta = LEVER_CATEGORY_META[lever.category]
              return (
                <article
                  key={lever.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900/90"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white dark:bg-slate-100 dark:text-slate-950"
                      >
                        {idx + 1}
                      </span>
                      <h4 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                        {lever.title}
                      </h4>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${catMeta.badgeClass}`}
                    >
                      {catMeta.label}
                    </span>
                  </div>

                  <dl className="mt-3 space-y-2 text-xs leading-relaxed">
                    <div>
                      <dt className="font-semibold text-slate-500 uppercase dark:text-slate-400">
                        Diagnosis
                      </dt>
                      <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                        {lever.diagnosis}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500 uppercase dark:text-slate-400">
                        Concrete Move
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {lever.action}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-emerald-700 uppercase dark:text-emerald-400">
                        Expected Payoff Shift
                      </dt>
                      <dd className="mt-0.5 text-slate-700 dark:text-slate-300">
                        {lever.expectedImpact}
                      </dd>
                    </div>
                  </dl>

                  {(lever.anchorMove || lever.redLineToAvoid) && (
                    <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {lever.anchorMove && (
                        <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs dark:border-emerald-900/70 dark:bg-emerald-950/35">
                          <span className="font-bold text-emerald-900 dark:text-emerald-300">
                            Anchor First:{' '}
                          </span>
                          <span className="text-emerald-950 dark:text-emerald-100">
                            {lever.anchorMove}
                          </span>
                        </div>
                      )}
                      {lever.redLineToAvoid && (
                        <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 px-3 py-2 text-xs dark:border-rose-900/70 dark:bg-rose-950/35">
                          <span className="font-bold text-rose-900 dark:text-rose-300">
                            Red Line to Avoid:{' '}
                          </span>
                          <span className="text-rose-950 dark:text-rose-100">
                            {lever.redLineToAvoid}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
