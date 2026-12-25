import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { classifyPureEquilibria, type ClassifiedPsne } from '../solver/index.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import { MAX_STRATEGIES, MIN_STRATEGIES } from '../types/strategy.ts'
import type {
  ConfidenceLevel,
  DominanceEliminationStep,
  PayoffCell,
  PlayerId,
  SolverResult,
} from '../types/strategy.ts'

export interface MatrixEditorProps {
  solverResult?: SolverResult
  className?: string
}

interface DraftEntry {
  raw: string
  committed: number
  invalid: boolean
}

interface DraftStore {
  version: number
  entries: Record<string, DraftEntry>
}

const FINITE_NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

const CONFIDENCE_ORDER: ConfidenceLevel[] = ['high', 'medium', 'low']

const CONFIDENCE_META: Record<
  ConfidenceLevel,
  { label: string; next: ConfidenceLevel; pillClass: string }
> = {
  high: {
    label: 'High',
    next: 'medium',
    pillClass:
      'border-emerald-300/80 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60',
  },
  medium: {
    label: 'Med',
    next: 'low',
    pillClass:
      'border-amber-300/80 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/60',
  },
  low: {
    label: 'Low',
    next: 'high',
    pillClass:
      'border-rose-300/80 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-700/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60',
  },
}

function parsePayoffDraft(raw: string): number | null {
  const trimmed = raw.trim()
  if (!FINITE_NUMBER_PATTERN.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) {
    return null
  }
  return Object.is(parsed, -0) ? 0 : parsed
}

function formatNum(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(1)))
}

function cellKey(row: number, col: number): string {
  return `${row}-${col}`
}

function draftKey(row: number, col: number, player: PlayerId): string {
  return `${row}-${col}-${player}`
}

function inputRefKey(row: number, col: number, subCol: 0 | 1): string {
  return `${row}-${col}-${subCol}`
}

function getNextConfidence(current?: ConfidenceLevel): ConfidenceLevel {
  const normalized: ConfidenceLevel = current && CONFIDENCE_ORDER.includes(current) ? current : 'medium'
  return CONFIDENCE_META[normalized].next
}

function buildCellTooltip(
  baseCell: PayoffCell,
  effectiveCell: PayoffCell,
  rowPlayerName: string,
  colPlayerName: string,
  hasSliderShift: boolean,
): string | undefined {
  const parts: string[] = []
  if (hasSliderShift) {
    parts.push(
      `Slider-adjusted live payoffs: ${rowPlayerName} ${formatNum(effectiveCell.rowPayoff)} (base ${formatNum(baseCell.rowPayoff)}), ${colPlayerName} ${formatNum(effectiveCell.colPayoff)} (base ${formatNum(baseCell.colPayoff)})`,
    )
  }
  if (effectiveCell.rowRange) {
    parts.push(
      `${rowPlayerName} range: ${formatNum(effectiveCell.rowRange.min)}..${formatNum(effectiveCell.rowRange.max)}`,
    )
  }
  if (effectiveCell.colRange) {
    parts.push(
      `${colPlayerName} range: ${formatNum(effectiveCell.colRange.min)}..${formatNum(effectiveCell.colRange.max)}`,
    )
  }
  if (baseCell.note) {
    parts.push(baseCell.note)
  }
  return parts.length > 0 ? parts.join(' • ') : undefined
}

export function MatrixEditor({
  solverResult: solverResultProp,
  className = '',
}: MatrixEditorProps) {
  const model = useWarRoomStore((s) => s.model)
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const storeSolverResult = useWarRoomStore((s) => s.solverResult)
  const solverResult = solverResultProp ?? storeSolverResult
  const syncVersion = useWarRoomStore((s) => s.syncVersion)
  const setPlayerName = useWarRoomStore((s) => s.setPlayerName)
  const setStrategyLabel = useWarRoomStore((s) => s.setStrategyLabel)
  const setPayoff = useWarRoomStore((s) => s.setPayoff)
  const setCellConfidence = useWarRoomStore((s) => s.setCellConfidence)
  const addRow = useWarRoomStore((s) => s.addRow)
  const removeRow = useWarRoomStore((s) => s.removeRow)
  const addCol = useWarRoomStore((s) => s.addCol)
  const removeCol = useWarRoomStore((s) => s.removeCol)

  const [draftStore, setDraftStore] = useState<DraftStore>({
    version: syncVersion,
    entries: {},
  })

  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map())

  const activeEntries = useMemo(
    () => (draftStore.version === syncVersion ? draftStore.entries : {}),
    [draftStore, syncVersion],
  )

  const rowCount = model.rowStrategies.length
  const colCount = model.colStrategies.length

  const canAddRow = rowCount < MAX_STRATEGIES
  const canRemoveRow = rowCount > MIN_STRATEGIES
  const canAddCol = colCount < MAX_STRATEGIES
  const canRemoveCol = colCount > MIN_STRATEGIES

  const solverHighlights = useMemo(() => {
    const psneMap = new Map<string, ClassifiedPsne>()
    const paretoSet = new Set<string>()
    const dominatedRows = new Map<number, DominanceEliminationStep>()
    const dominatedCols = new Map<number, DominanceEliminationStep>()

    const classified = classifyPureEquilibria(effectiveModel, solverResult.pureEquilibria)
    let hasInferiorPsne = false
    for (const item of classified) {
      psneMap.set(cellKey(item.coord.row, item.coord.col), item)
      if (item.tier === 'inferior') {
        hasInferiorPsne = true
      }
    }

    for (const cell of solverResult.paretoOptimal) {
      paretoSet.add(cellKey(cell.row, cell.col))
    }

    for (const step of solverResult.dominanceSteps) {
      if (step.player === 'row' && !dominatedRows.has(step.eliminatedIndex)) {
        dominatedRows.set(step.eliminatedIndex, step)
      } else if (step.player === 'col' && !dominatedCols.has(step.eliminatedIndex)) {
        dominatedCols.set(step.eliminatedIndex, step)
      }
    }

    return { psneMap, hasInferiorPsne, paretoSet, dominatedRows, dominatedCols }
  }, [effectiveModel, solverResult])

  const minimaxRowIndex = solverResult.robustness?.rowMinimax?.strategyIndex ?? null
  const minimaxRowGuaranteed = solverResult.robustness?.rowMinimax?.guaranteedPayoff ?? null

  const anySliderShifted = useMemo(() => {
    for (let r = 0; r < rowCount; r += 1) {
      for (let c = 0; c < colCount; c += 1) {
        const base = model.payoffs[r]?.[c]
        const eff = effectiveModel.payoffs[r]?.[c]
        if (!base || !eff) continue
        if (
          Math.abs(eff.rowPayoff - base.rowPayoff) > 1e-6 ||
          Math.abs(eff.colPayoff - base.colPayoff) > 1e-6
        ) {
          return true
        }
      }
    }
    return false
  }, [effectiveModel.payoffs, model.payoffs, rowCount, colCount])

  const invalidCount = useMemo(() => {
    let count = 0
    for (let r = 0; r < rowCount; r += 1) {
      for (let c = 0; c < colCount; c += 1) {
        const cell = model.payoffs[r]?.[c]
        if (!cell) continue
        const rowDraft = activeEntries[draftKey(r, c, 'row')]
        if (rowDraft && rowDraft.committed === cell.rowPayoff && rowDraft.invalid) {
          count += 1
        }
        const colDraft = activeEntries[draftKey(r, c, 'col')]
        if (colDraft && colDraft.committed === cell.colPayoff && colDraft.invalid) {
          count += 1
        }
      }
    }
    return count
  }, [activeEntries, model.payoffs, rowCount, colCount])

  const registerInputRef = useCallback(
    (key: string) => (node: HTMLInputElement | null) => {
      if (node) {
        inputRefs.current.set(key, node)
      } else {
        inputRefs.current.delete(key)
      }
    },
    [],
  )

  const focusPayoffInput = useCallback(
    (row: number, col: number, subCol: 0 | 1, caret: 'start' | 'end' | 'select') => {
      const target = inputRefs.current.get(inputRefKey(row, col, subCol))
      if (!target) return
      target.focus()
      const len = target.value.length
      if (caret === 'select') {
        target.setSelectionRange(0, len)
      } else if (caret === 'start') {
        target.setSelectionRange(0, 0)
      } else {
        target.setSelectionRange(len, len)
      }
    },
    [],
  )

  const handlePayoffChange = useCallback(
    (row: number, col: number, player: PlayerId, nextRaw: string, currentCommitted: number) => {
      const key = draftKey(row, col, player)
      const parsed = parsePayoffDraft(nextRaw)

      if (parsed !== null) {
        setPayoff(row, col, player, parsed)
        setDraftStore((prev) => {
          const baseEntries = prev.version === syncVersion ? { ...prev.entries } : {}
          if (nextRaw === String(parsed)) {
            delete baseEntries[key]
          } else {
            baseEntries[key] = { raw: nextRaw, committed: parsed, invalid: false }
          }
          return { version: syncVersion, entries: baseEntries }
        })
        return
      }

      setDraftStore((prev) => {
        const baseEntries = prev.version === syncVersion ? { ...prev.entries } : {}
        baseEntries[key] = { raw: nextRaw, committed: currentCommitted, invalid: true }
        return { version: syncVersion, entries: baseEntries }
      })
    },
    [setPayoff, syncVersion],
  )

  const handlePayoffBlur = useCallback(
    (row: number, col: number, player: PlayerId) => {
      const key = draftKey(row, col, player)
      setDraftStore((prev) => {
        if (prev.version !== syncVersion) return prev
        const existing = prev.entries[key]
        if (!existing || existing.invalid) {
          return prev
        }
        const nextEntries = { ...prev.entries }
        delete nextEntries[key]
        return { version: syncVersion, entries: nextEntries }
      })
    },
    [syncVersion],
  )

  const handlePayoffKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>, row: number, col: number, subCol: 0 | 1) => {
      const input = event.currentTarget

      if (event.key === 'ArrowUp') {
        if (row > 0) {
          event.preventDefault()
          focusPayoffInput(row - 1, col, subCol, 'select')
        }
        return
      }

      if (event.key === 'ArrowDown') {
        if (row < rowCount - 1) {
          event.preventDefault()
          focusPayoffInput(row + 1, col, subCol, 'select')
        }
        return
      }

      if (event.key === 'Enter') {
        event.preventDefault()
        if (event.shiftKey) {
          if (row > 0) {
            focusPayoffInput(row - 1, col, subCol, 'select')
          }
        } else if (row < rowCount - 1) {
          focusPayoffInput(row + 1, col, subCol, 'select')
        }
        return
      }

      if (event.key === 'ArrowLeft') {
        const atStart = input.selectionStart === 0 && input.selectionEnd === 0
        if (event.ctrlKey || event.metaKey || atStart) {
          if (subCol === 1) {
            event.preventDefault()
            focusPayoffInput(row, col, 0, 'end')
          } else if (col > 0) {
            event.preventDefault()
            focusPayoffInput(row, col - 1, 1, 'end')
          }
        }
        return
      }

      if (event.key === 'ArrowRight') {
        const len = input.value.length
        const atEnd = input.selectionStart === len && input.selectionEnd === len
        if (event.ctrlKey || event.metaKey || atEnd) {
          if (subCol === 0) {
            event.preventDefault()
            focusPayoffInput(row, col, 1, 'start')
          } else if (col < colCount - 1) {
            event.preventDefault()
            focusPayoffInput(row, col + 1, 0, 'start')
          }
        }
      }
    },
    [colCount, focusPayoffInput, rowCount],
  )

  const rowPlayerDisplayName = model.rowPlayer.name.trim() || 'Row Player'
  const colPlayerDisplayName = model.colPlayer.name.trim() || 'Column Player'

  return (
    <section
      aria-labelledby="matrix-editor-heading"
      className={`rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`.trim()}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            id="matrix-editor-heading"
            className="text-base font-semibold tracking-tight text-slate-950 dark:text-slate-50"
          >
            Strategic Payoff Matrix
          </h2>
          <span
            aria-label={`Matrix dimensions: ${rowCount} rows by ${colCount} columns`}
            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {rowCount} × {colCount}
          </span>
          {anySliderShifted && (
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400"
              />
              Sliders Active
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Row Dimension Controls */}
          <div
            role="group"
            aria-label="Row dimension controls"
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 dark:border-indigo-900/70 dark:bg-indigo-950/40"
          >
            <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              Rows
            </span>
            <button
              type="button"
              disabled={!canRemoveRow}
              onClick={() => removeRow()}
              aria-label="Remove last row strategy"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-indigo-300 bg-white text-sm font-bold text-indigo-900 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200 dark:hover:bg-indigo-900/60 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
            >
              −
            </button>
            <span
              aria-live="polite"
              className="min-w-4 text-center text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100"
            >
              {rowCount}
            </span>
            <button
              type="button"
              disabled={!canAddRow}
              onClick={addRow}
              aria-label="Add row strategy"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-indigo-300 bg-white text-sm font-bold text-indigo-900 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200 dark:hover:bg-indigo-900/60 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
            >
              +
            </button>
          </div>

          {/* Column Dimension Controls */}
          <div
            role="group"
            aria-label="Column dimension controls"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/60 px-2 py-1 dark:border-sky-900/70 dark:bg-sky-950/40"
          >
            <span className="text-xs font-semibold text-sky-900 dark:text-sky-200">
              Cols
            </span>
            <button
              type="button"
              disabled={!canRemoveCol}
              onClick={() => removeCol()}
              aria-label="Remove last column strategy"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-sky-300 bg-white text-sm font-bold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-sky-900/60 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
            >
              −
            </button>
            <span
              aria-live="polite"
              className="min-w-4 text-center text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100"
            >
              {colCount}
            </span>
            <button
              type="button"
              disabled={!canAddCol}
              onClick={addCol}
              aria-label="Add column strategy"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-sky-300 bg-white text-sm font-bold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-sky-900/60 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Player Names Strip */}
      <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 sm:grid-cols-2 sm:px-5 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-xs font-bold text-white dark:bg-indigo-500"
          >
            R
          </span>
          <label
            htmlFor="row-player-name-input"
            className="shrink-0 text-xs font-semibold text-indigo-950 dark:text-indigo-200"
          >
            Row
          </label>
          <input
            id="row-player-name-input"
            type="text"
            value={model.rowPlayer.name}
            aria-label="Row player name"
            onChange={(event) => setPlayerName('row', event.target.value)}
            placeholder="Your Side"
            className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-700 text-xs font-bold text-white dark:bg-sky-500"
          >
            C
          </span>
          <label
            htmlFor="col-player-name-input"
            className="shrink-0 text-xs font-semibold text-sky-950 dark:text-sky-200"
          >
            Col
          </label>
          <input
            id="col-player-name-input"
            type="text"
            value={model.colPlayer.name}
            aria-label="Column player name"
            onChange={(event) => setPlayerName('col', event.target.value)}
            placeholder="Counterpart"
            className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Responsive Matrix Table */}
      <div className="overflow-x-auto p-4 sm:p-5">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              <th
                scope="col"
                className="w-44 min-w-40 rounded-tl-lg border border-slate-200 bg-slate-100/90 p-3 align-bottom dark:border-slate-800 dark:bg-slate-950/80"
              >
                <div className="flex flex-col gap-1 text-xs">
                  <span className="truncate font-semibold text-sky-900 dark:text-sky-300">
                    {colPlayerDisplayName} →
                  </span>
                  <span className="truncate font-semibold text-indigo-900 dark:text-indigo-300">
                    ↓ {rowPlayerDisplayName}
                  </span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-400">
                    Base: (<span className="font-semibold text-indigo-700 dark:text-indigo-300">R</span>,{' '}
                    <span className="font-semibold text-sky-700 dark:text-sky-300">C</span>)
                  </span>
                </div>
              </th>

              {model.colStrategies.map((colStrategy, colIndex) => {
                const domStep = solverHighlights.dominatedCols.get(colIndex)
                const isLastCol = colIndex === colCount - 1

                return (
                  <th
                    key={colStrategy.id}
                    scope="col"
                    title={colStrategy.summary}
                    className={`min-w-40 border-y border-r border-slate-200 p-2.5 align-top dark:border-slate-800 ${
                      isLastCol ? 'rounded-tr-lg' : ''
                    } ${
                      domStep
                        ? 'bg-amber-50/70 dark:bg-amber-950/25'
                        : 'bg-sky-50/45 dark:bg-sky-950/20'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={colStrategy.label}
                        aria-label={`Column strategy ${colIndex + 1} label`}
                        onChange={(event) =>
                          setStrategyLabel('col', colIndex, event.target.value)
                        }
                        placeholder={`Response ${colIndex + 1}`}
                        className={`w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                          domStep ? 'line-through decoration-amber-600/80 dark:decoration-amber-400/80' : ''
                        }`}
                      />
                      {canRemoveCol && (
                        <button
                          type="button"
                          onClick={() => removeCol(colIndex)}
                          aria-label={`Remove column strategy ${colStrategy.label || colIndex + 1}`}
                          title={`Remove ${colStrategy.label || `Column ${colIndex + 1}`}`}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold text-slate-500 transition-colors hover:bg-rose-100 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-slate-400 dark:hover:bg-rose-950 dark:hover:text-rose-300"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {domStep && (
                      <div className="mt-1.5 flex justify-center">
                        <span
                          title={domStep.rationale}
                          className="inline-flex items-center rounded border border-amber-400/80 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200"
                        >
                          Dominated ({domStep.kind})
                        </span>
                      </div>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            {model.rowStrategies.map((rowStrategy, rowIndex) => {
              const rowDomStep = solverHighlights.dominatedRows.get(rowIndex)
              const isMinimaxRow = minimaxRowIndex === rowIndex
              const isLastRow = rowIndex === rowCount - 1

              return (
                <tr key={rowStrategy.id}>
                  <th
                    scope="row"
                    title={rowStrategy.summary}
                    className={`border-x border-b border-slate-200 p-2.5 align-middle dark:border-slate-800 ${
                      isLastRow ? 'rounded-bl-lg' : ''
                    } ${
                      rowDomStep
                        ? 'bg-amber-50/70 dark:bg-amber-950/25'
                        : isMinimaxRow
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/35'
                          : 'bg-indigo-50/35 dark:bg-indigo-950/15'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={rowStrategy.label}
                        aria-label={`Row strategy ${rowIndex + 1} label`}
                        onChange={(event) =>
                          setStrategyLabel('row', rowIndex, event.target.value)
                        }
                        placeholder={`Option ${rowIndex + 1}`}
                        className={`w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                          rowDomStep
                            ? 'line-through decoration-amber-600/80 dark:decoration-amber-400/80'
                            : ''
                        }`}
                      />
                      {canRemoveRow && (
                        <button
                          type="button"
                          onClick={() => removeRow(rowIndex)}
                          aria-label={`Remove row strategy ${rowStrategy.label || rowIndex + 1}`}
                          title={`Remove ${rowStrategy.label || `Row ${rowIndex + 1}`}`}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold text-slate-500 transition-colors hover:bg-rose-100 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-slate-400 dark:hover:bg-rose-950 dark:hover:text-rose-300"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {(rowDomStep || isMinimaxRow) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {isMinimaxRow && (
                          <span
                            title={
                              minimaxRowGuaranteed !== null
                                ? `Highest guaranteed worst-case floor (${formatNum(minimaxRowGuaranteed)})`
                                : 'Highest guaranteed worst-case floor'
                            }
                            className="inline-flex items-center rounded border border-indigo-400/80 bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-950 dark:border-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-200"
                          >
                            Minimax Floor
                          </span>
                        )}
                        {rowDomStep && (
                          <span
                            title={rowDomStep.rationale}
                            className="inline-flex items-center rounded border border-amber-400/80 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200"
                          >
                            Dominated ({rowDomStep.kind})
                          </span>
                        )}
                      </div>
                    )}
                  </th>

                  {model.colStrategies.map((colStrategy, colIndex) => {
                    const baseCell: PayoffCell = model.payoffs[rowIndex]?.[colIndex] ?? {
                      rowPayoff: 0,
                      colPayoff: 0,
                    }
                    const effectiveCell: PayoffCell =
                      effectiveModel.payoffs[rowIndex]?.[colIndex] ?? baseCell

                    const key = cellKey(rowIndex, colIndex)
                    const psneInfo = solverHighlights.psneMap.get(key)
                    const isPsne = psneInfo !== undefined
                    const isBestPsne = psneInfo?.tier === 'best'
                    const isInferiorPsne = psneInfo?.tier === 'inferior'
                    const isPareto = solverHighlights.paretoSet.has(key)
                    const isRowBest = Boolean(
                      solverResult.rowBestResponses[rowIndex]?.[colIndex],
                    )
                    const isColBest = Boolean(
                      solverResult.colBestResponses[rowIndex]?.[colIndex],
                    )
                    const isDominatedCell =
                      rowDomStep !== undefined ||
                      solverHighlights.dominatedCols.has(colIndex)
                    const isLastCell = isLastRow && colIndex === colCount - 1

                    const hasSliderShift =
                      Math.abs(effectiveCell.rowPayoff - baseCell.rowPayoff) > 1e-6 ||
                      Math.abs(effectiveCell.colPayoff - baseCell.colPayoff) > 1e-6

                    const confidence: ConfidenceLevel = baseCell.confidence ?? 'medium'
                    const confidenceMeta = CONFIDENCE_META[confidence]

                    const rowDraft = activeEntries[draftKey(rowIndex, colIndex, 'row')]
                    const useRowDraft =
                      rowDraft !== undefined && rowDraft.committed === baseCell.rowPayoff
                    const rowDisplayValue = useRowDraft
                      ? rowDraft.raw
                      : String(baseCell.rowPayoff)
                    const isRowInvalid = useRowDraft && rowDraft.invalid

                    const colDraft = activeEntries[draftKey(rowIndex, colIndex, 'col')]
                    const useColDraft =
                      colDraft !== undefined && colDraft.committed === baseCell.colPayoff
                    const colDisplayValue = useColDraft
                      ? colDraft.raw
                      : String(baseCell.colPayoff)
                    const isColInvalid = useColDraft && colDraft.invalid

                    const cellHasError = isRowInvalid || isColInvalid

                    const cellBgClass = isPsne
                      ? isInferiorPsne
                        ? 'bg-slate-50/90 ring-1 ring-inset ring-slate-400/80 dark:bg-slate-900/75 dark:ring-slate-600'
                        : 'bg-emerald-50/90 ring-2 ring-inset ring-emerald-600/90 dark:bg-emerald-950/40 dark:ring-emerald-400/85'
                      : isDominatedCell
                        ? 'bg-slate-100/75 dark:bg-slate-950/60'
                        : 'bg-white dark:bg-slate-900'

                    const rowStratLabel = rowStrategy.label || `Row ${rowIndex + 1}`
                    const colStratLabel = colStrategy.label || `Col ${colIndex + 1}`
                    const cellTooltip = buildCellTooltip(
                      baseCell,
                      effectiveCell,
                      rowPlayerDisplayName,
                      colPlayerDisplayName,
                      hasSliderShift,
                    )

                    return (
                      <td
                        key={colStrategy.id}
                        title={cellTooltip}
                        className={`border-r border-b border-slate-200 p-2.5 align-middle transition-colors dark:border-slate-800 ${
                          isLastCell ? 'rounded-br-lg' : ''
                        } ${cellBgClass}`}
                      >
                        <div className="flex flex-col items-center gap-1.5">
                          {/* Top badge row: PSNE, Pareto, Confidence */}
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            {isPsne && (
                              <span
                                title={
                                  isBestPsne
                                    ? 'Highest-payoff Pure Strategy Nash Equilibrium'
                                    : isInferiorPsne
                                      ? 'Lower-payoff equilibrium: technically stable only if this column occurs, but strictly worse than the Best PSNE'
                                      : 'Pure Strategy Nash Equilibrium'
                                }
                                className={
                                  isInferiorPsne
                                    ? 'inline-flex items-center rounded border border-dashed border-slate-400 bg-white px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-600 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-300'
                                    : 'inline-flex items-center rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-emerald-500 dark:text-slate-950'
                                }
                              >
                                {isBestPsne
                                  ? '★ Best PSNE'
                                  : isInferiorPsne
                                    ? 'Lower-Payoff PSNE'
                                    : 'PSNE'}
                              </span>
                            )}
                            {isPareto && (
                              <span className="inline-flex items-center rounded border border-sky-300 bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-200">
                                Pareto
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setCellConfidence(
                                  rowIndex,
                                  colIndex,
                                  getNextConfidence(confidence),
                                )
                              }
                              aria-label={`Confidence for ${rowStratLabel} vs ${colStratLabel}: ${confidenceMeta.label}. Click to cycle confidence.`}
                              title={
                                cellTooltip
                                  ? `Confidence: ${confidenceMeta.label} (click to cycle). ${cellTooltip}`
                                  : `Confidence: ${confidenceMeta.label} (click to cycle)`
                              }
                              className={`inline-flex cursor-pointer items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${confidenceMeta.pillClass}`}
                            >
                              {confidenceMeta.label}
                            </button>
                          </div>

                          {/* Dual numeric payoff inputs */}
                          <div className="flex items-start justify-center gap-1">
                            <div className="relative flex flex-col items-center">
                              <input
                                ref={registerInputRef(inputRefKey(rowIndex, colIndex, 0))}
                                type="text"
                                inputMode="decimal"
                                value={rowDisplayValue}
                                aria-label={`${rowPlayerDisplayName} payoff for ${rowStratLabel} vs ${colStratLabel}`}
                                aria-invalid={isRowInvalid ? 'true' : undefined}
                                title={
                                  isRowBest
                                    ? `Best response for ${rowPlayerDisplayName}`
                                    : undefined
                                }
                                onChange={(event) =>
                                  handlePayoffChange(
                                    rowIndex,
                                    colIndex,
                                    'row',
                                    event.target.value,
                                    baseCell.rowPayoff,
                                  )
                                }
                                onBlur={() => handlePayoffBlur(rowIndex, colIndex, 'row')}
                                onKeyDown={(event) =>
                                  handlePayoffKeyDown(event, rowIndex, colIndex, 0)
                                }
                                className={`w-14 rounded-md border px-1.5 py-1.5 text-center text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 sm:w-16 ${
                                  isRowInvalid
                                    ? 'border-rose-600 bg-rose-50 font-medium text-rose-900 ring-2 ring-rose-200 focus-visible:ring-rose-500 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-900'
                                    : isRowBest
                                      ? 'border-indigo-300 border-b-2 border-b-indigo-700 bg-indigo-50/70 font-bold text-indigo-950 focus-visible:ring-indigo-500 dark:border-indigo-700 dark:border-b-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100'
                                      : 'border-slate-300 bg-white font-medium text-indigo-950 hover:border-indigo-400 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-indigo-200 dark:hover:border-indigo-500'
                                }`}
                              />
                              {isRowBest && !isRowInvalid && (
                                <span
                                  aria-hidden="true"
                                  className="mt-0.5 text-[10px] font-bold tracking-wide text-indigo-700 dark:text-indigo-300"
                                >
                                  BR
                                </span>
                              )}
                            </div>

                            <span
                              aria-hidden="true"
                              className="pt-1.5 select-none text-sm font-semibold text-slate-400 dark:text-slate-600"
                            >
                              ,
                            </span>

                            <div className="relative flex flex-col items-center">
                              <input
                                ref={registerInputRef(inputRefKey(rowIndex, colIndex, 1))}
                                type="text"
                                inputMode="decimal"
                                value={colDisplayValue}
                                aria-label={`${colPlayerDisplayName} payoff for ${rowStratLabel} vs ${colStratLabel}`}
                                aria-invalid={isColInvalid ? 'true' : undefined}
                                title={
                                  isColBest
                                    ? `Best response for ${colPlayerDisplayName}`
                                    : undefined
                                }
                                onChange={(event) =>
                                  handlePayoffChange(
                                    rowIndex,
                                    colIndex,
                                    'col',
                                    event.target.value,
                                    baseCell.colPayoff,
                                  )
                                }
                                onBlur={() => handlePayoffBlur(rowIndex, colIndex, 'col')}
                                onKeyDown={(event) =>
                                  handlePayoffKeyDown(event, rowIndex, colIndex, 1)
                                }
                                className={`w-14 rounded-md border px-1.5 py-1.5 text-center text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 sm:w-16 ${
                                  isColInvalid
                                    ? 'border-rose-600 bg-rose-50 font-medium text-rose-900 ring-2 ring-rose-200 focus-visible:ring-rose-500 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-900'
                                    : isColBest
                                      ? 'border-sky-300 border-b-2 border-b-sky-700 bg-sky-50/70 font-bold text-sky-950 focus-visible:ring-sky-500 dark:border-sky-700 dark:border-b-sky-400 dark:bg-sky-950/50 dark:text-sky-100'
                                      : 'border-slate-300 bg-white font-medium text-sky-950 hover:border-sky-400 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-sky-200 dark:hover:border-sky-500'
                                }`}
                              />
                              {isColBest && !isColInvalid && (
                                <span
                                  aria-hidden="true"
                                  className="mt-0.5 text-[10px] font-bold tracking-wide text-sky-700 dark:text-sky-300"
                                >
                                  BR
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Live Slider-Adjusted Effective Payoff Badge */}
                          {hasSliderShift && (
                            <span
                              className="inline-flex items-center gap-1 rounded-md border border-sky-300/90 bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold text-sky-900 tabular-nums dark:border-sky-700/80 dark:bg-sky-950/70 dark:text-sky-200"
                              title={`Slider-adjusted effective payoffs (base: ${formatNum(baseCell.rowPayoff)} / ${formatNum(baseCell.colPayoff)})`}
                            >
                              Live: {formatNum(effectiveCell.rowPayoff)} /{' '}
                              {formatNum(effectiveCell.colPayoff)}
                            </span>
                          )}

                          {/* Optional Payoff Range Subtitle */}
                          {(effectiveCell.rowRange || effectiveCell.colRange) && (
                            <span
                              className="max-w-full truncate text-[10px] text-slate-500 tabular-nums dark:text-slate-400"
                              title={cellTooltip}
                            >
                              {effectiveCell.rowRange
                                ? `${formatNum(effectiveCell.rowRange.min)}..${formatNum(effectiveCell.rowRange.max)}`
                                : '—'}
                              {' | '}
                              {effectiveCell.colRange
                                ? `${formatNum(effectiveCell.colRange.min)}..${formatNum(effectiveCell.colRange.max)}`
                                : '—'}
                            </span>
                          )}

                          {cellHasError && (
                            <span className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                              Enter a number
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Validation Alert + Legend Footer */}
      <div className="space-y-2 border-t border-slate-200 bg-slate-50/80 px-4 py-3 text-xs sm:px-5 dark:border-slate-800 dark:bg-slate-950/50">
        {invalidCount > 0 && (
          <p
            role="alert"
            className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {invalidCount === 1
              ? '1 payoff input needs a valid finite number (e.g., -15, 0, 12.5).'
              : `${invalidCount} payoff inputs need valid finite numbers (e.g., -15, 0, 12.5).`}{' '}
            Last committed payoffs stay active until corrected.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
              />
              <span>
                Left:{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {rowPlayerDisplayName}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-sky-600 dark:bg-sky-400"
              />
              <span>
                Right:{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {colPlayerDisplayName}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="rounded bg-emerald-700 px-1 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-slate-950">
                {solverHighlights.hasInferiorPsne ? '★ Best PSNE' : 'PSNE'}
              </span>
              <span>{solverHighlights.hasInferiorPsne ? 'Best-payoff equilibrium' : 'Equilibrium'}</span>
            </span>
            {solverHighlights.hasInferiorPsne && (
              <span className="inline-flex items-center gap-1">
                <span className="rounded border border-dashed border-slate-400 bg-white px-1 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-300">
                  Lower-Payoff PSNE
                </span>
                <span>Pareto-inferior</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <span className="border-b-2 border-indigo-700 px-0.5 font-bold text-indigo-800 dark:border-indigo-400 dark:text-indigo-300">
                BR
              </span>
              <span>Best response</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="rounded border border-indigo-400/80 bg-indigo-100 px-1 py-0.5 text-[10px] font-semibold text-indigo-950 dark:border-indigo-600 dark:bg-indigo-950 dark:text-indigo-200">
                Minimax Floor
              </span>
              <span>Maximin safety</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="rounded border border-sky-300 bg-sky-100 px-1 py-0.5 text-[10px] font-semibold text-sky-900 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200">
                Pareto
              </span>
              <span>Efficient</span>
            </span>
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-500">
            Arrows / Enter / Tab to navigate • Click High/Med/Low to adjust confidence
          </span>
        </div>
      </div>
    </section>
  )
}
