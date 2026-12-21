import { useMemo, useState, type KeyboardEvent } from 'react'
import {
  solveExtensiveForm,
  type MoveOrderVerdict,
  type PrunedBranch,
} from '../solver/extensiveForm.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import type { PlayerId } from '../types/strategy.ts'

function formatNum(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    return String(Math.round(normalized))
  }
  return String(Number(normalized.toFixed(2)))
}

function truncateLabel(text: string, maxLen: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= maxLen) return trimmed
  return `${trimmed.slice(0, maxLen - 1)}…`
}

const VERDICT_META: Record<
  MoveOrderVerdict,
  { label: string; badgeClass: string }
> = {
  'first-mover-advantage': {
    label: 'First-Mover Advantage',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  'second-mover-advantage': {
    label: 'Second-Mover Advantage',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  },
  'asymmetric-order-effect': {
    label: 'Asymmetric Timing Effect',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  },
  'order-neutral': {
    label: 'Order-Neutral',
    badgeClass:
      'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  },
}

export function GameTreeView() {
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const syncVersion = useWarRoomStore((s) => s.syncVersion)

  const [firstMover, setFirstMover] = useState<PlayerId>('row')
  // Bind pruned branches to (model id + syncVersion + firstMover) so scenario switches/resizes reset cleanly
  const scopeKey = `${effectiveModel.id}:${syncVersion}:${firstMover}`
  const [pruneState, setPruneState] = useState<{
    scope: string
    branches: PrunedBranch[]
  }>({ scope: scopeKey, branches: [] })
  const [guardNotice, setGuardNotice] = useState<string | null>(null)

  const activePrunedBranches = useMemo(
    () => (pruneState.scope === scopeKey ? pruneState.branches : []),
    [pruneState, scopeKey],
  )

  const result = useMemo(
    () =>
      solveExtensiveForm(effectiveModel, {
        firstMover,
        prunedBranches: activePrunedBranches,
      }),
    [effectiveModel, firstMover, activePrunedBranches],
  )

  const rowPlayerName = effectiveModel.rowPlayer.name.trim() || 'Row Player'
  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Column Player'

  const togglePruneBranch = (firstMoveIndex: number, secondMoveIndex: number) => {
    setGuardNotice(null)
    const exists = activePrunedBranches.some(
      (b) => b.firstMoveIndex === firstMoveIndex && b.secondMoveIndex === secondMoveIndex,
    )

    if (exists) {
      const next = activePrunedBranches.filter(
        (b) => !(b.firstMoveIndex === firstMoveIndex && b.secondMoveIndex === secondMoveIndex),
      )
      setPruneState({ scope: scopeKey, branches: next })
      return
    }

    // Prevent pruning the last remaining branch in this subgame
    const subgame = result.subgames[firstMoveIndex]
    const remainingCount = subgame
      ? subgame.branches.filter((b) => !b.isPruned).length
      : 0
    if (remainingCount <= 1) {
      setGuardNotice(
        `At least one response must remain open after "${subgame?.firstMoveLabel ?? 'this move'}".`,
      )
      return
    }

    setPruneState({
      scope: scopeKey,
      branches: [...activePrunedBranches, { firstMoveIndex, secondMoveIndex }],
    })
  }

  const handleBranchKeyDown = (
    event: KeyboardEvent<SVGGElement>,
    firstMoveIndex: number,
    secondMoveIndex: number,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      togglePruneBranch(firstMoveIndex, secondMoveIndex)
    }
  }

  const clearPrunedBranches = () => {
    setGuardNotice(null)
    setPruneState({ scope: scopeKey, branches: [] })
  }

  // Geometry calculation for horizontal Left-to-Right SVG tree
  const SVG_WIDTH = 780
  const X_ROOT = 78
  const X_SUBGAME = 315
  const X_LEAF = 590
  const LEAF_WIDTH = 172
  const LEAF_HEIGHT = 44
  const LEAF_SPACING = 62
  const SUBGAME_GAP = 18
  const TOP_PAD = 42
  const BOTTOM_PAD = 28

  const layout = useMemo(() => {
    let cursorY = TOP_PAD
    const subgameLayouts = result.subgames.map((sg) => {
      const leafYs: number[] = []
      for (let i = 0; i < sg.branches.length; i += 1) {
        leafYs.push(cursorY + LEAF_HEIGHT / 2)
        cursorY += LEAF_SPACING
      }
      const centerY =
        leafYs.length > 0 ? (leafYs[0] + leafYs[leafYs.length - 1]) / 2 : cursorY
      cursorY += SUBGAME_GAP
      return {
        subgame: sg,
        y: centerY,
        leafYs,
      }
    })

    const rootY =
      subgameLayouts.length > 0
        ? (subgameLayouts[0].y + subgameLayouts[subgameLayouts.length - 1].y) / 2
        : TOP_PAD + 40
    const totalHeight = Math.max(240, cursorY - SUBGAME_GAP + BOTTOM_PAD)

    return { rootY, totalHeight, subgameLayouts }
  }, [result.subgames])

  const verdictMeta = VERDICT_META[result.moveOrderComparison.verdict]

  return (
    <section
      aria-labelledby="game-tree-heading"
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top Header & Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2
            id="game-tree-heading"
            className="text-base font-semibold tracking-tight text-slate-950 dark:text-slate-50"
          >
            Extensive-Form Game Tree &amp; Backward Induction
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Click any Stage-2 branch to prune or restore it (&ldquo;Burn the Boats&rdquo;) and watch
            Subgame Perfect Equilibrium recalculate live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Move Order Toggle */}
          <div
            role="group"
            aria-label="Select first mover"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-950"
          >
            <button
              type="button"
              onClick={() => {
                setGuardNotice(null)
                setFirstMover('row')
              }}
              aria-pressed={firstMover === 'row'}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                firstMover === 'row'
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              1st: {truncateLabel(rowPlayerName, 16)}
            </button>
            <button
              type="button"
              onClick={() => {
                setGuardNotice(null)
                setFirstMover('col')
              }}
              aria-pressed={firstMover === 'col'}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                firstMover === 'col'
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              1st: {truncateLabel(colPlayerName, 16)}
            </button>
          </div>

          {activePrunedBranches.length > 0 && (
            <button
              type="button"
              onClick={clearPrunedBranches}
              className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/60"
            >
              Restore {activePrunedBranches.length}{' '}
              {activePrunedBranches.length === 1 ? 'Branch' : 'Branches'}
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-xs bg-emerald-500" />
          SPE Equilibrium Path
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-xs bg-indigo-500" />
          Off-Path Subgame Best Response
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-xs border border-dashed border-amber-500 bg-amber-500/20" />
          Non-Credible Threat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-xs border border-dashed border-rose-500 bg-rose-500/20" />
          Burned Boat (Pruned)
        </span>
      </div>

      {guardNotice && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
        >
          {guardNotice}
        </div>
      )}

      {/* Commitment Shift Callout when user actively pruned branches */}
      {result.commitmentShift && (
        <div
          className={`rounded-lg border p-3 text-xs ${
            result.commitmentShift.flippedEquilibrium
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
              : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200'
          }`}
        >
          <p className="font-bold uppercase tracking-wide text-[11px]">
            {result.commitmentShift.flippedEquilibrium
              ? 'Credible Commitment Shift (Burned Boats Worked!)'
              : 'Commitment Pruning Active'}
          </p>
          <p className="mt-1 leading-relaxed">{result.commitmentShift.summary}</p>
        </div>
      )}

      {/* Interactive SVG Game Tree */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-950/60">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${layout.totalHeight}`}
          className="h-auto w-full min-w-[640px] select-none"
          role="img"
          aria-label={`Extensive-form game tree with ${result.firstMoverName} moving first and ${result.secondMoverName} responding`}
        >
          {/* Column Stage Headers */}
          <text
            x={X_ROOT}
            y={18}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-bold uppercase tracking-wider dark:fill-slate-400"
          >
            Stage 1 · {truncateLabel(result.firstMoverName, 18)}
          </text>
          <text
            x={X_SUBGAME}
            y={18}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-bold uppercase tracking-wider dark:fill-slate-400"
          >
            Stage 2 · {truncateLabel(result.secondMoverName, 18)}
          </text>
          <text
            x={X_LEAF + LEAF_WIDTH / 2}
            y={18}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-bold uppercase tracking-wider dark:fill-slate-400"
          >
            Payoffs ({truncateLabel(rowPlayerName, 8)}, {truncateLabel(colPlayerName, 8)})
          </text>

          {/* Stage 1 Edges: Root -> Subgames */}
          {layout.subgameLayouts.map(({ subgame, y }) => {
            const isSpe = subgame.isSpeFirstMove
            const ctrlOffset = (X_SUBGAME - X_ROOT) * 0.45
            const pathD = `M ${X_ROOT + 18} ${layout.rootY} C ${X_ROOT + 18 + ctrlOffset} ${layout.rootY}, ${X_SUBGAME - 18 - ctrlOffset} ${y}, ${X_SUBGAME - 18} ${y}`
            const labelX = (X_ROOT + X_SUBGAME) / 2
            const labelY = (layout.rootY + y) / 2 - 7

            return (
              <g key={`stage1-${subgame.firstMoveIndex}`}>
                <path
                  d={pathD}
                  fill="none"
                  className={
                    isSpe
                      ? 'stroke-emerald-500 dark:stroke-emerald-400'
                      : 'stroke-slate-300 dark:stroke-slate-700'
                  }
                  strokeWidth={isSpe ? 3.2 : 1.75}
                />
                <rect
                  x={labelX - 76}
                  y={labelY - 12}
                  width={152}
                  height={20}
                  rx={6}
                  className={
                    isSpe
                      ? 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-950 dark:stroke-emerald-600'
                      : 'fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700'
                  }
                  strokeWidth={1}
                />
                <text
                  x={labelX}
                  y={labelY + 1.5}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold ${
                    isSpe
                      ? 'fill-emerald-900 dark:fill-emerald-200'
                      : 'fill-slate-700 dark:fill-slate-300'
                  }`}
                >
                  {truncateLabel(subgame.firstMoveLabel, 21)}
                </text>
              </g>
            )
          })}

          {/* Stage 2 Edges & Terminal Payoff Leaves */}
          {layout.subgameLayouts.map(({ subgame, y: sgY, leafYs }) =>
            subgame.branches.map((branch, bIdx) => {
              const leafY = leafYs[bIdx]
              const ctrlOffset = (X_LEAF - X_SUBGAME) * 0.45
              const pathD = `M ${X_SUBGAME + 16} ${sgY} C ${X_SUBGAME + 16 + ctrlOffset} ${sgY}, ${X_LEAF - ctrlOffset} ${leafY}, ${X_LEAF} ${leafY}`
              const labelX = (X_SUBGAME + X_LEAF) / 2 - 4
              const labelY = (sgY + leafY) / 2 - 6

              const strokeClass = branch.isPruned
                ? 'stroke-rose-400 dark:stroke-rose-500/80'
                : branch.isOnSpePath
                  ? 'stroke-emerald-500 dark:stroke-emerald-400'
                  : branch.isSubgameOptimal
                    ? 'stroke-indigo-500 dark:stroke-indigo-400'
                    : branch.isNonCredibleThreat
                      ? 'stroke-amber-500 dark:stroke-amber-400'
                      : 'stroke-slate-300 dark:stroke-slate-700'

              const strokeWidth = branch.isOnSpePath
                ? 3.2
                : branch.isSubgameOptimal
                  ? 2.2
                  : 1.5

              const strokeDasharray = branch.isPruned
                ? '4 4'
                : branch.isNonCredibleThreat
                  ? '6 3'
                  : undefined

              const pillClass = branch.isPruned
                ? 'fill-rose-50 stroke-rose-300 dark:fill-rose-950/80 dark:stroke-rose-700'
                : branch.isOnSpePath
                  ? 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-950 dark:stroke-emerald-600'
                  : branch.isSubgameOptimal
                    ? 'fill-indigo-50 stroke-indigo-300 dark:fill-indigo-950 dark:stroke-indigo-700'
                    : branch.isNonCredibleThreat
                      ? 'fill-amber-50 stroke-amber-400 dark:fill-amber-950 dark:stroke-amber-700'
                      : 'fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700'

              const labelTextClass = branch.isPruned
                ? 'fill-rose-700 line-through dark:fill-rose-300'
                : branch.isOnSpePath
                  ? 'fill-emerald-900 dark:fill-emerald-200'
                  : branch.isSubgameOptimal
                    ? 'fill-indigo-900 dark:fill-indigo-200'
                    : branch.isNonCredibleThreat
                      ? 'fill-amber-900 dark:fill-amber-200'
                      : 'fill-slate-600 dark:fill-slate-400'

              return (
                <g
                  key={`stage2-${subgame.firstMoveIndex}-${branch.secondMoveIndex}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${branch.isPruned ? 'Restore' : 'Prune'} branch ${subgame.firstMoveLabel} then ${branch.secondMoveLabel}`}
                  onClick={() =>
                    togglePruneBranch(subgame.firstMoveIndex, branch.secondMoveIndex)
                  }
                  onKeyDown={(e) =>
                    handleBranchKeyDown(e, subgame.firstMoveIndex, branch.secondMoveIndex)
                  }
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Invisible wider hit target for effortless clicking */}
                  <path d={pathD} fill="none" stroke="transparent" strokeWidth={14} />

                  <path
                    d={pathD}
                    fill="none"
                    className={strokeClass}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    opacity={branch.isPruned ? 0.55 : branch.isOnSpePath || branch.isSubgameOptimal ? 1 : 0.72}
                  />

                  {/* Stage 2 Branch Label Pill */}
                  <rect
                    x={labelX - 72}
                    y={labelY - 11}
                    width={144}
                    height={20}
                    rx={6}
                    className={pillClass}
                    strokeWidth={1}
                  />
                  <text
                    x={labelX}
                    y={labelY + 2.5}
                    textAnchor="middle"
                    className={`text-[10.5px] font-semibold ${labelTextClass}`}
                  >
                    {branch.isPruned
                      ? `✕ ${truncateLabel(branch.secondMoveLabel, 17)}`
                      : truncateLabel(branch.secondMoveLabel, 20)}
                  </text>

                  {/* Micro-tag for Non-Credible Threat */}
                  {branch.isNonCredibleThreat && !branch.isPruned && (
                    <text
                      x={labelX}
                      y={labelY + 19}
                      textAnchor="middle"
                      className="fill-amber-700 text-[9.5px] font-bold uppercase dark:fill-amber-300"
                    >
                      Non-Credible Threat
                    </text>
                  )}

                  {/* Terminal Payoff Card */}
                  <g opacity={branch.isPruned ? 0.45 : 1}>
                    <rect
                      x={X_LEAF}
                      y={leafY - LEAF_HEIGHT / 2}
                      width={LEAF_WIDTH}
                      height={LEAF_HEIGHT}
                      rx={8}
                      className={
                        branch.isOnSpePath
                          ? 'fill-emerald-50 stroke-emerald-500 dark:fill-emerald-950/90 dark:stroke-emerald-400'
                          : branch.isSubgameOptimal
                            ? 'fill-indigo-50/70 stroke-indigo-300 dark:fill-indigo-950/50 dark:stroke-indigo-700'
                            : 'fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700'
                      }
                      strokeWidth={branch.isOnSpePath ? 2 : 1}
                    />

                    <text
                      x={X_LEAF + 12}
                      y={leafY - 3}
                      className={`font-mono text-[12px] font-bold ${
                        branch.isOnSpePath
                          ? 'fill-emerald-950 dark:fill-emerald-100'
                          : 'fill-slate-900 dark:fill-slate-100'
                      }`}
                    >
                      ({formatNum(branch.rowPayoff)}, {formatNum(branch.colPayoff)})
                    </text>

                    <text
                      x={X_LEAF + 12}
                      y={leafY + 13}
                      className="fill-slate-500 text-[9.5px] font-medium dark:fill-slate-400"
                    >
                      {branch.isPruned
                        ? 'Pruned (click to restore)'
                        : branch.isOnSpePath
                          ? 'SPE Outcome'
                          : branch.isSubgameOptimal
                            ? 'Subgame Best'
                            : 'Click branch to prune'}
                    </text>

                    {branch.isOnSpePath && (
                      <>
                        <rect
                          x={X_LEAF + LEAF_WIDTH - 40}
                          y={leafY - 14}
                          width={32}
                          height={16}
                          rx={4}
                          className="fill-emerald-600 dark:fill-emerald-400"
                        />
                        <text
                          x={X_LEAF + LEAF_WIDTH - 24}
                          y={leafY - 3}
                          textAnchor="middle"
                          className="fill-white text-[9px] font-bold dark:fill-slate-950"
                        >
                          SPE
                        </text>
                      </>
                    )}
                  </g>
                </g>
              )
            }),
          )}

          {/* Stage 2 Decision Nodes */}
          {layout.subgameLayouts.map(({ subgame, y }) => (
            <g key={`node-sg-${subgame.firstMoveIndex}`}>
              <circle
                cx={X_SUBGAME}
                cy={y}
                r={16}
                className={
                  subgame.isSpeFirstMove
                    ? 'fill-emerald-600 stroke-emerald-200 dark:fill-emerald-400 dark:stroke-emerald-900'
                    : 'fill-slate-700 stroke-slate-200 dark:fill-slate-300 dark:stroke-slate-800'
                }
                strokeWidth={2.5}
              />
              <text
                x={X_SUBGAME}
                y={y + 4}
                textAnchor="middle"
                className={`text-[11px] font-bold ${
                  subgame.isSpeFirstMove
                    ? 'fill-white dark:fill-slate-950'
                    : 'fill-white dark:fill-slate-950'
                }`}
              >
                {result.secondMover === 'row' ? 'R' : 'C'}
              </text>
            </g>
          ))}

          {/* Stage 1 Root Node */}
          <g>
            <circle
              cx={X_ROOT}
              cy={layout.rootY}
              r={19}
              className="fill-indigo-600 stroke-indigo-200 dark:fill-indigo-400 dark:stroke-indigo-900"
              strokeWidth={3}
            />
            <text
              x={X_ROOT}
              y={layout.rootY + 4}
              textAnchor="middle"
              className="fill-white text-[12px] font-bold dark:fill-slate-950"
            >
              {result.firstMover === 'row' ? 'R' : 'C'}
            </text>
          </g>
        </svg>
      </div>

      {/* Diagnostic Cards Below Tree */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Move Order & First-Mover Advantage */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
              Timing &amp; First-Mover Advantage
            </h3>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${verdictMeta.badgeClass}`}
            >
              {verdictMeta.label}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {result.moveOrderComparison.summary}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-bold text-slate-500 uppercase dark:text-slate-400">
                {truncateLabel(rowPlayerName, 14)} First
              </p>
              {result.moveOrderComparison.rowFirstPayoff ? (
                <>
                  <p className="mt-0.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                    ({formatNum(result.moveOrderComparison.rowFirstPayoff.row)},{' '}
                    {formatNum(result.moveOrderComparison.rowFirstPayoff.col)})
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
                    {result.moveOrderComparison.rowFirstPayoff.pathLabel}
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-slate-500">—</p>
              )}
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-bold text-slate-500 uppercase dark:text-slate-400">
                {truncateLabel(colPlayerName, 14)} First
              </p>
              {result.moveOrderComparison.colFirstPayoff ? (
                <>
                  <p className="mt-0.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                    ({formatNum(result.moveOrderComparison.colFirstPayoff.row)},{' '}
                    {formatNum(result.moveOrderComparison.colFirstPayoff.col)})
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
                    {result.moveOrderComparison.colFirstPayoff.pathLabel}
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-slate-500">—</p>
              )}
            </div>
          </div>
        </div>

        {/* Non-Credible Threats & Burn-the-Boats Simulation */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
              Threat Credibility Detector
            </h3>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                result.nonCredibleThreats.length > 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {result.nonCredibleThreats.length} flagged
            </span>
          </div>

          {result.nonCredibleThreats.length === 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              No non-credible threats detected on this tree. Try toggling move order or clicking any
              Stage-2 branch to test how pre-commitment shifts the SPE.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2.5">
              {result.nonCredibleThreats.map((threat) => (
                <li
                  key={threat.id}
                  className="rounded-md border border-amber-200 bg-white p-2.5 text-xs dark:border-amber-900/70 dark:bg-slate-900"
                >
                  <p className="leading-relaxed text-slate-800 dark:text-slate-200">
                    {threat.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      togglePruneBranch(
                        threat.burnBoatsBranch.firstMoveIndex,
                        threat.burnBoatsBranch.secondMoveIndex,
                      )
                    }
                    className="mt-2 inline-flex items-center gap-1 rounded-md border border-amber-400 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-950 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60"
                  >
                    Simulate Burning Boats (Prune &ldquo;{threat.rationalSecondLabel}&rdquo;) →
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Step-by-Step Backward Induction Proof */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
        <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
          Step-by-Step Backward Induction Proof
        </h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {result.inductionSteps.map((step, idx) => (
            <li key={`ind-${idx}`}>{step}</li>
          ))}
        </ol>
      </div>
    </section>
  )
}
