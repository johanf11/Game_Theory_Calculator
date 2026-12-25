import { Suspense, lazy, useMemo, useState } from 'react'
import { classifyPureEquilibria, isConstantColPayoffGame } from '../solver/index.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import { ExportMenu } from './ExportMenu.tsx'
import { LeveragePlaybook } from './LeveragePlaybook.tsx'
import { MatrixEditor } from './MatrixEditor.tsx'
import { RedTeamPanel } from './RedTeamPanel.tsx'
import { SaveScenarioButton } from './SaveScenarioButton.tsx'

const GameTreeView = lazy(() =>
  import('./GameTreeView.tsx').then((m) => ({ default: m.GameTreeView })),
)

type LeftViewTab = 'matrix' | 'tree'
type RightPanelTab = 'playbook' | 'red-team'

function formatNum(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(2)))
}

function formatPct(prob: number): string {
  const pct = prob * 100
  if (Math.abs(pct - Math.round(pct)) < 0.05) {
    return `${Math.round(pct)}%`
  }
  return `${pct.toFixed(1)}%`
}

function formatSignedValue(value: number, unit?: string): string {
  const formatted = formatNum(value)
  const prefix = value > 0 ? '+' : ''
  return unit ? `${prefix}${formatted} ${unit}` : `${prefix}${formatted}`
}

export function WarRoomDashboard() {
  const model = useWarRoomStore((s) => s.model)
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const solverResult = useWarRoomStore((s) => s.solverResult)
  const sliderOverrides = useWarRoomStore((s) => s.sliderOverrides)
  const redTeamHistory = useWarRoomStore((s) => s.redTeamHistory)
  const setSliderValue = useWarRoomStore((s) => s.setSliderValue)
  const resetSliders = useWarRoomStore((s) => s.resetSliders)
  const resetCurrentScenario = useWarRoomStore((s) => s.resetCurrentScenario)
  const setActiveView = useWarRoomStore((s) => s.setActiveView)
  const setTemplateDrawerOpen = useWarRoomStore((s) => s.setTemplateDrawerOpen)

  // Default expanded for executive scenarios, collapsed for classic templates; resets per scenario
  const [briefToggle, setBriefToggle] = useState<{ modelId: string; open: boolean }>({
    modelId: model.id,
    open: !model.isClassicTemplate,
  })
  const isBriefOpen =
    briefToggle.modelId === model.id ? briefToggle.open : !model.isClassicTemplate

  const [leftView, setLeftView] = useState<LeftViewTab>('matrix')
  const [activeTab, setActiveTab] = useState<RightPanelTab>('playbook')
  const [showIndifferenceMath, setShowIndifferenceMath] = useState(false)

  const shiftedSliderCount = useMemo(() => {
    let count = 0
    for (const slider of model.sliders) {
      const current = sliderOverrides[slider.id] ?? slider.defaultValue
      if (Math.abs(current - slider.defaultValue) > 1e-6) {
        count += 1
      }
    }
    return count
  }, [model.sliders, sliderOverrides])

  const tippingPoints = solverResult.robustness?.tippingPoints ?? []

  const sliderUnitMap = useMemo(() => {
    const map = new Map<string, string | undefined>()
    for (const slider of model.sliders) {
      map.set(slider.id, slider.unit)
    }
    return map
  }, [model.sliders])

  const rowPlayerName = effectiveModel.rowPlayer.name.trim() || 'Row Player'
  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Column Player'

  const paretoSet = useMemo(
    () => new Set(solverResult.paretoOptimal.map((c) => `${c.row}-${c.col}`)),
    [solverResult.paretoOptimal],
  )

  const hasContextBriefContent =
    model.vetoPlayers.length > 0 ||
    model.incentives.length > 0 ||
    Boolean(model.rowPlayer.batna) ||
    Boolean(model.colPlayer.batna) ||
    model.credibilityNotes.length > 0

  return (
    <div className="space-y-6">
      {/* Scenario Executive Header */}
      <header className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                {model.archetypeLabel}
              </span>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  model.timeHorizon === 'repeated'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                }`}
              >
                {model.timeHorizon === 'repeated' ? 'Repeated Game' : 'One-Shot'}
              </span>
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-slate-50">
                {model.title}
              </h1>
              {model.subtitle && (
                <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-400">
                  {model.subtitle}
                </p>
              )}
            </div>

            {model.summary && (
              <p className="max-w-4xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {model.summary}
              </p>
            )}
          </div>

          {/* Quick Header Actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('intake')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-900"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5"
              >
                <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
              </svg>
              New AI Intake
            </button>
            <button
              type="button"
              onClick={() => setTemplateDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Switch Scenario / Templates
            </button>
            <SaveScenarioButton />
            <ExportMenu />
            <button
              type="button"
              onClick={resetCurrentScenario}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Reset Scenario
            </button>
          </div>
        </div>

        {/* Collapsible Strategic Context Brief */}
        {hasContextBriefContent && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              aria-expanded={isBriefOpen}
              aria-controls="strategic-context-brief-panel"
              onClick={() => setBriefToggle({ modelId: model.id, open: !isBriefOpen })}
              className="flex w-full items-center justify-between gap-3 bg-slate-50/80 px-4 py-2.5 text-left transition-colors hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:px-5 dark:bg-slate-950/50 dark:hover:bg-slate-950/80"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-slate-800 uppercase dark:text-slate-200">
                  Strategic Context Brief
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {model.vetoPlayers.length} veto{' '}
                  {model.vetoPlayers.length === 1 ? 'player' : 'players'} •{' '}
                  {model.incentives.length} real{' '}
                  {model.incentives.length === 1 ? 'incentive' : 'incentives'} • BATNA &amp;
                  credibility
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {isBriefOpen ? 'Hide Brief' : 'Expand Brief'}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`h-4 w-4 transition-transform ${isBriefOpen ? 'rotate-180' : ''}`}
                >
                  <path
                    fillRule="evenodd"
                    d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </button>

            {isBriefOpen && (
              <div
                id="strategic-context-brief-panel"
                className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50/40 p-4 sm:p-5 lg:grid-cols-3 dark:border-slate-800 dark:bg-slate-950/30"
              >
                {/* Veto Players */}
                <section className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Veto Players
                  </h2>
                  {model.vetoPlayers.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      No external or internal veto players modeled.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2.5">
                      {model.vetoPlayers.map((vp) => (
                        <li
                          key={vp.id}
                          className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {vp.name}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                vp.alignedWith === 'row'
                                  ? 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200'
                                  : vp.alignedWith === 'col'
                                    ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'
                                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                              }`}
                            >
                              {vp.alignedWith === 'row'
                                ? 'Your Side'
                                : vp.alignedWith === 'col'
                                  ? 'Counterpart'
                                  : 'External'}
                            </span>
                          </div>
                          <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
                            <strong className="text-slate-800 dark:text-slate-200">
                              Power:
                            </strong>{' '}
                            {vp.power}
                          </p>
                          <p className="mt-1 leading-relaxed text-rose-800 dark:text-rose-300">
                            <strong>Red Line:</strong> {vp.redLine}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Real Incentives */}
                <section className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Real Incentives
                  </h2>
                  {model.incentives.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Payoffs represent abstract utility units.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2.5">
                      {model.incentives.map((inc) => (
                        <li
                          key={inc.id}
                          className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                inc.player === 'row'
                                  ? 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200'
                                  : 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'
                              }`}
                            >
                              {inc.player === 'row' ? 'Row' : 'Col'}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {inc.label}
                            </span>
                            {inc.nonMonetary && (
                              <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.25 text-[10px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200">
                                Non-Monetary
                              </span>
                            )}
                          </div>
                          <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
                            {inc.description}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* BATNA & Credibility Notes */}
                <section className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    BATNA &amp; Credibility Notes
                  </h2>
                  <div className="mt-2.5 space-y-2.5 text-xs">
                    {model.rowPlayer.batna && (
                      <div className="rounded-md border border-indigo-200/70 bg-indigo-50/50 p-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                        <p className="font-bold text-indigo-900 dark:text-indigo-200">
                          {rowPlayerName} BATNA
                        </p>
                        <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-300">
                          {model.rowPlayer.batna}
                        </p>
                      </div>
                    )}

                    {model.colPlayer.batna && (
                      <div className="rounded-md border border-sky-200/70 bg-sky-50/50 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30">
                        <p className="font-bold text-sky-900 dark:text-sky-200">
                          {colPlayerName} BATNA
                        </p>
                        <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-slate-300">
                          {model.colPlayer.batna}
                        </p>
                      </div>
                    )}

                    {model.credibilityNotes.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Credibility &amp; Cheap-Talk Signals
                        </p>
                        <ul className="list-disc space-y-1.5 pl-4 leading-relaxed text-slate-700 dark:text-slate-300">
                          {model.credibilityNotes.map((note, idx) => (
                            <li key={`cred-${idx}`}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Split-Screen War Room Body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Payoff Matrix / Game Tree + Mathematical Solution Breakdown */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Game representation view"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100/90 p-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                id="warroom-left-tab-matrix"
                aria-selected={leftView === 'matrix'}
                onClick={() => setLeftView('matrix')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  leftView === 'matrix'
                    ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Payoff Matrix (Normal Form)
              </button>
              <button
                type="button"
                role="tab"
                id="warroom-left-tab-tree"
                aria-selected={leftView === 'tree'}
                onClick={() => setLeftView('tree')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  leftView === 'tree'
                    ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <span>Game Tree (Backward Induction)</span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  SPE
                </span>
              </button>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {leftView === 'tree'
                ? 'Sliders on the right update branches & SPE live'
                : 'Edit payoffs or switch to Game Tree for sequential rollback'}
            </span>
          </div>

          {leftView === 'matrix' ? (
            <MatrixEditor />
          ) : (
            <Suspense
              fallback={
                <div
                  role="status"
                  className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Loading Game Tree &amp; Backward Induction…
                </div>
              }
            >
              <GameTreeView />
            </Suspense>
          )}

          {/* Mathematical Solution Breakdown Card */}
          <section
            aria-labelledby="math-breakdown-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2
                id="math-breakdown-heading"
                className="text-base font-semibold tracking-tight text-slate-950 dark:text-slate-50"
              >
                Mathematical Solution Breakdown
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Computed live on effective payoffs
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Pure Strategy Nash Equilibria */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Pure Strategy Nash Equilibria
                  </h3>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-900 tabular-nums dark:bg-emerald-950 dark:text-emerald-200">
                    {solverResult.pureEquilibria.length}
                  </span>
                </div>

                {solverResult.pureEquilibria.length === 0 ? (
                  <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    No Pure Strategy Nash Equilibrium exists. Players have incentives to
                    randomize or restructure incentives.
                  </p>
                ) : (
                  (() => {
                    const classifiedPsnes = classifyPureEquilibria(
                      effectiveModel,
                      solverResult.pureEquilibria,
                    )
                    const isNatureGame =
                      classifiedPsnes.length > 1 && isConstantColPayoffGame(effectiveModel)

                    return (
                      <div className="mt-2.5 space-y-2.5">
                        {isNatureGame && (
                          <p className="rounded-md border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-2 text-[11px] leading-relaxed text-indigo-950 dark:border-indigo-900/70 dark:bg-indigo-950/40 dark:text-indigo-200">
                            <strong>Game vs. Nature:</strong> {colPlayerName} has identical payoffs
                            across outcomes, so every column&apos;s best row counts as a
                            mathematical PSNE. Focus on the <strong>Best PSNE</strong> and{' '}
                            <strong>Minimax Floor</strong>.
                          </p>
                        )}
                        <ul className="space-y-2">
                          {classifiedPsnes.map((item) => {
                            const eq = item.coord
                            const rowLabel =
                              effectiveModel.rowStrategies[eq.row]?.label || `Row ${eq.row + 1}`
                            const colLabel =
                              effectiveModel.colStrategies[eq.col]?.label || `Col ${eq.col + 1}`
                            const cell = effectiveModel.payoffs[eq.row]?.[eq.col]
                            const isPareto = paretoSet.has(`${eq.row}-${eq.col}`)
                            const isInferior = item.tier === 'inferior'
                            const isBest = item.tier === 'best'
                            const domBy = item.dominatedByPsne
                            const domByRow = domBy
                              ? effectiveModel.rowStrategies[domBy.row]?.label ||
                                `Row ${domBy.row + 1}`
                              : null
                            const domByCol = domBy
                              ? effectiveModel.colStrategies[domBy.col]?.label ||
                                `Col ${domBy.col + 1}`
                              : null
                            const domByCell = domBy
                              ? effectiveModel.payoffs[domBy.row]?.[domBy.col]
                              : null

                            return (
                              <li
                                key={`psne-${eq.row}-${eq.col}`}
                                className={`rounded-md border p-2.5 text-xs ${
                                  isInferior
                                    ? 'border-dashed border-slate-300 bg-slate-50/90 dark:border-slate-700 dark:bg-slate-900/60'
                                    : 'border-emerald-300/90 bg-white dark:border-emerald-800/80 dark:bg-slate-900'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`font-semibold ${
                                        isInferior
                                          ? 'text-slate-700 dark:text-slate-300'
                                          : 'text-slate-950 dark:text-slate-50'
                                      }`}
                                    >
                                      ({rowLabel}, {colLabel})
                                    </span>
                                    {isBest && (
                                      <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-slate-950">
                                        ★ Best Payoff
                                      </span>
                                    )}
                                    {!isBest && !isInferior && item.isBestForRow && classifiedPsnes.length > 1 && (
                                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                                        Best for {rowPlayerName}
                                      </span>
                                    )}
                                    {isInferior && (
                                      <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
                                        Lower Payoff
                                      </span>
                                    )}
                                  </div>
                                  {cell && (
                                    <span
                                      className={`font-mono text-xs font-bold tabular-nums ${
                                        isInferior
                                          ? 'text-slate-600 dark:text-slate-400'
                                          : 'text-emerald-700 dark:text-emerald-300'
                                      }`}
                                    >
                                      ({formatNum(cell.rowPayoff)}, {formatNum(cell.colPayoff)})
                                    </span>
                                  )}
                                </div>
                                {isInferior && domByRow && domByCol && domByCell ? (
                                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                                    Technically stable only if &ldquo;{colLabel}&rdquo; occurs, but
                                    strictly worse than{' '}
                                    <strong>
                                      ({domByRow}, {domByCol})
                                    </strong>{' '}
                                    ({formatNum(domByCell.rowPayoff)},{' '}
                                    {formatNum(domByCell.colPayoff)}).
                                  </p>
                                ) : (
                                  !isPareto && (
                                    <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                      Pareto-inefficient equilibrium — value is left on the table.
                                    </p>
                                  )
                                )}
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    )
                  })()
                )}
              </div>

              {/* 2x2 Mixed Strategy Equilibrium */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Mixed Strategy Equilibrium (2×2)
                  </h3>
                  {solverResult.mixedEquilibrium && (
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
                      Interior MSNE
                    </span>
                  )}
                </div>

                {solverResult.mixedEquilibrium ? (
                  <div className="mt-2.5 space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 gap-2">
                      <div className="rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                        <p className="font-semibold text-indigo-900 dark:text-indigo-300">
                          {rowPlayerName} Mix
                        </p>
                        <p className="mt-0.5 text-slate-700 tabular-nums dark:text-slate-300">
                          {formatPct(solverResult.mixedEquilibrium.rowProb)}{' '}
                          <span className="font-medium">
                            {effectiveModel.rowStrategies[0]?.label}
                          </span>{' '}
                          /{' '}
                          {formatPct(1 - solverResult.mixedEquilibrium.rowProb)}{' '}
                          <span className="font-medium">
                            {effectiveModel.rowStrategies[1]?.label}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          Expected payoff:{' '}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {formatNum(solverResult.mixedEquilibrium.expectedRowPayoff)}
                          </strong>
                        </p>
                      </div>

                      <div className="rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                        <p className="font-semibold text-sky-900 dark:text-sky-300">
                          {colPlayerName} Mix
                        </p>
                        <p className="mt-0.5 text-slate-700 tabular-nums dark:text-slate-300">
                          {formatPct(solverResult.mixedEquilibrium.colProb)}{' '}
                          <span className="font-medium">
                            {effectiveModel.colStrategies[0]?.label}
                          </span>{' '}
                          /{' '}
                          {formatPct(1 - solverResult.mixedEquilibrium.colProb)}{' '}
                          <span className="font-medium">
                            {effectiveModel.colStrategies[1]?.label}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          Expected payoff:{' '}
                          <strong className="text-slate-800 dark:text-slate-200">
                            {formatNum(solverResult.mixedEquilibrium.expectedColPayoff)}
                          </strong>
                        </p>
                      </div>
                    </div>

                    {solverResult.mixedEquilibrium.indifferenceSteps.length > 0 && (
                      <div>
                        <button
                          type="button"
                          aria-expanded={showIndifferenceMath}
                          onClick={() => setShowIndifferenceMath((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-300"
                        >
                          {showIndifferenceMath
                            ? 'Hide indifference equations'
                            : 'Show indifference equations'}
                        </button>
                        {showIndifferenceMath && (
                          <ol className="mt-2 list-decimal space-y-1 rounded-md border border-slate-200 bg-white p-2.5 pl-6 font-mono text-[11px] leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                            {solverResult.mixedEquilibrium.indifferenceSteps.map(
                              (step, idx) => (
                                <li key={`msne-step-${idx}`}>{step}</li>
                              ),
                            )}
                          </ol>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {effectiveModel.rowStrategies.length !== 2 ||
                    effectiveModel.colStrategies.length !== 2
                      ? 'Closed-form mixed-strategy derivation applies to 2×2 subgames.'
                      : 'No strictly interior mixed-strategy equilibrium (a dominant or pure strategy governs play).'}
                  </p>
                )}
              </div>

              {/* Iterated Dominance Elimination */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Iterated Dominance Elimination
                  </h3>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 tabular-nums dark:bg-amber-950 dark:text-amber-200">
                    {solverResult.dominanceSteps.length}
                  </span>
                </div>

                {solverResult.dominanceSteps.length === 0 ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    No strictly or weakly dominated strategies can be eliminated.
                  </p>
                ) : (
                  <ol className="mt-2.5 space-y-2">
                    {solverResult.dominanceSteps.map((step, index) => {
                      const isRow = step.player === 'row'
                      const strategies = isRow
                        ? effectiveModel.rowStrategies
                        : effectiveModel.colStrategies
                      const eliminatedName =
                        strategies[step.eliminatedIndex]?.label ||
                        `${isRow ? 'Row' : 'Col'} ${step.eliminatedIndex + 1}`
                      const dominatorName =
                        strategies[step.dominatedByIndex]?.label ||
                        `${isRow ? 'Row' : 'Col'} ${step.dominatedByIndex + 1}`

                      return (
                        <li
                          key={`dom-${step.player}-${step.eliminatedIndex}-${index}`}
                          className="rounded-md border border-amber-200/80 bg-white p-2.5 text-xs dark:border-amber-900/60 dark:bg-slate-900"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-slate-500">
                              #{index + 1}
                            </span>
                            <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.25 text-[10px] font-semibold text-amber-900 uppercase dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                              {step.kind}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              Drop &ldquo;{eliminatedName}&rdquo;
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              (beaten by {dominatorName})
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                            {step.rationale}
                          </p>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </div>

              {/* Pareto Optimal Outcomes */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                    Pareto Optimal Outcomes
                  </h3>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold text-sky-900 tabular-nums dark:bg-sky-950 dark:text-sky-200">
                    {solverResult.paretoOptimal.length}
                  </span>
                </div>

                {solverResult.paretoOptimal.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    No Pareto-efficient cells identified.
                  </p>
                ) : (
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {solverResult.paretoOptimal.map((cellCoord) => {
                      const rowLabel =
                        effectiveModel.rowStrategies[cellCoord.row]?.label ||
                        `Row ${cellCoord.row + 1}`
                      const colLabel =
                        effectiveModel.colStrategies[cellCoord.col]?.label ||
                        `Col ${cellCoord.col + 1}`
                      const cell = effectiveModel.payoffs[cellCoord.row]?.[cellCoord.col]

                      return (
                        <li
                          key={`pareto-${cellCoord.row}-${cellCoord.col}`}
                          className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-sky-200 bg-white px-2.5 py-1.5 text-xs dark:border-sky-900/70 dark:bg-slate-900"
                        >
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {rowLabel} × {colLabel}
                          </span>
                          {cell && (
                            <span className="font-mono text-[11px] font-bold text-sky-700 tabular-nums dark:text-sky-300">
                              ({formatNum(cell.rowPayoff)}, {formatNum(cell.colPayoff)})
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sensitivity Sliders + Playbook / Red-Team Tabs */}
        <div className="space-y-6 lg:col-span-5">
          {/* Sensitivity & Uncertainty Sliders Card */}
          {model.sliders.length > 0 && (
            <section
              aria-labelledby="sensitivity-sliders-heading"
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <h2
                    id="sensitivity-sliders-heading"
                    className="text-base font-semibold tracking-tight text-slate-950 dark:text-slate-50"
                  >
                    Sensitivity &amp; Uncertainty Sliders
                  </h2>
                  {shiftedSliderCount > 0 && (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-900 tabular-nums dark:bg-sky-950 dark:text-sky-200">
                      {shiftedSliderCount} shifted
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={shiftedSliderCount === 0}
                  onClick={resetSliders}
                  className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Reset Sliders
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {model.sliders.map((slider) => {
                  const value = sliderOverrides[slider.id] ?? slider.defaultValue
                  const isModified = Math.abs(value - slider.defaultValue) > 1e-6

                  return (
                    <div
                      key={slider.id}
                      className={`rounded-lg border p-3 transition-colors ${
                        isModified
                          ? 'border-sky-300 bg-sky-50/45 dark:border-sky-800/80 dark:bg-sky-950/25'
                          : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`slider-${slider.id}`}
                          className="text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {slider.label}
                        </label>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                            isModified
                              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                              : 'bg-slate-200/80 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {formatSignedValue(value, slider.unit)}
                        </span>
                      </div>

                      <input
                        id={`slider-${slider.id}`}
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        step={slider.step}
                        value={value}
                        onChange={(event) =>
                          setSliderValue(slider.id, Number(event.target.value))
                        }
                        className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-slate-700 dark:accent-indigo-400"
                      />

                      <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <span>{slider.lowLabel ?? formatSignedValue(slider.min, slider.unit)}</span>
                        <span>{slider.highLabel ?? formatSignedValue(slider.max, slider.unit)}</span>
                      </div>

                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {slider.description}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Live Tipping-Point Detector Strip */}
              <div className="mt-4 border-t border-slate-200 pt-3.5 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-bold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                    Tipping-Point Detector
                  </h3>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                    {tippingPoints.length}{' '}
                    {tippingPoints.length === 1 ? 'threshold' : 'thresholds'}
                  </span>
                </div>

                {tippingPoints.length === 0 ? (
                  <p className="mt-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">
                    Equilibrium structure holds steady across every modeled slider range.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {tippingPoints.map((tp, idx) => {
                      const unit = sliderUnitMap.get(tp.sliderId)
                      return (
                        <li
                          key={`${tp.sliderId}-${tp.thresholdValue}-${idx}`}
                          className="rounded-lg border border-amber-300/80 bg-amber-50/75 p-2.5 text-xs dark:border-amber-800/80 dark:bg-amber-950/35"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-semibold text-amber-950 dark:text-amber-100">
                              {tp.sliderLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSliderValue(tp.sliderId, tp.thresholdValue)}
                              title="Jump slider to this tipping threshold"
                              className="inline-flex items-center rounded border border-amber-400 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-950 tabular-nums transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/50"
                            >
                              @ {formatSignedValue(tp.thresholdValue, unit)}
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] text-amber-900 dark:text-amber-200">
                            <span className="font-medium">{tp.fromEquilibrium}</span>{' '}
                            <span aria-hidden="true" className="font-bold">
                              →
                            </span>{' '}
                            <span className="font-bold">{tp.toEquilibrium}</span>
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* Playbook & Adversarial Red-Team Tabs Card */}
          <section
            aria-label="Strategic playbook and adversarial red-team"
            className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div
              role="tablist"
              aria-label="War room advisory panels"
              className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/80 p-1.5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <button
                id="tab-playbook"
                type="button"
                role="tab"
                aria-selected={activeTab === 'playbook'}
                aria-controls="panel-playbook"
                onClick={() => setActiveTab('playbook')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  activeTab === 'playbook'
                    ? 'bg-white text-indigo-900 shadow-2xs ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Leverage Playbook
              </button>

              <button
                id="tab-red-team"
                type="button"
                role="tab"
                aria-selected={activeTab === 'red-team'}
                aria-controls="panel-red-team"
                onClick={() => setActiveTab('red-team')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  activeTab === 'red-team'
                    ? 'bg-white text-rose-800 shadow-2xs ring-1 ring-slate-200 dark:bg-slate-900 dark:text-rose-300 dark:ring-slate-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span>Adversarial Red Team</span>
                {redTeamHistory.length > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-100 px-1.5 py-0.25 text-[10px] font-bold text-rose-900 tabular-nums dark:bg-rose-950 dark:text-rose-200">
                    {redTeamHistory.length}
                  </span>
                )}
              </button>
            </div>

            <div className="p-4 sm:p-5">
              {activeTab === 'playbook' ? (
                <div
                  id="panel-playbook"
                  role="tabpanel"
                  aria-labelledby="tab-playbook"
                >
                  <LeveragePlaybook />
                </div>
              ) : (
                <div
                  id="panel-red-team"
                  role="tabpanel"
                  aria-labelledby="tab-red-team"
                >
                  <RedTeamPanel />
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
