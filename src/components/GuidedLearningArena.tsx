import { useMemo, useState } from 'react'
import { getYaleDrillById, YALE_GAME_LIBRARY } from '../data/yaleGameLibrary.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import {
  LEARNING_CATEGORIES,
  STRATEGIC_FACTORS,
  type DrillAttempt,
  type FactorId,
  type LearningCategory,
  type YaleGameDrill,
} from '../types/learning.ts'

type CategoryFilter = 'all' | LearningCategory

const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const

const CATEGORY_SHORT_LABELS: Record<LearningCategory, string> = {
  dominance: 'Dominance',
  nash: 'Nash & Coord',
  mixed: 'Mixed',
  evolutionary: 'Evolutionary',
  sequential: 'Sequential',
  repeated: 'Repeated',
  'asymmetric-info': 'Asymmetric Info',
}

function evaluateFactorDiagnosis(
  selectedFactors: readonly FactorId[],
  expectedChecklist: readonly FactorId[],
) {
  const selectedSet = new Set(selectedFactors)
  const expectedSet = new Set(expectedChecklist)

  const correctlyTagged: FactorId[] = []
  const missedDrivers: FactorId[] = []
  const notActiveHere: FactorId[] = []
  let correctCount = 0

  for (const factor of STRATEGIC_FACTORS) {
    const isSelected = selectedSet.has(factor.id)
    const isExpected = expectedSet.has(factor.id)

    if (isSelected === isExpected) {
      correctCount += 1
    }

    if (isSelected && isExpected) {
      correctlyTagged.push(factor.id)
    } else if (!isSelected && isExpected) {
      missedDrivers.push(factor.id)
    } else if (isSelected && !isExpected) {
      notActiveHere.push(factor.id)
    }
  }

  return {
    correctlyTagged,
    missedDrivers,
    notActiveHere,
    correctCount,
    accuracy: STRATEGIC_FACTORS.length > 0 ? correctCount / STRATEGIC_FACTORS.length : 1,
  }
}

function findNextDrill(
  drills: readonly YaleGameDrill[],
  currentId: string,
  attempts: Record<string, DrillAttempt>,
): YaleGameDrill | undefined {
  if (drills.length === 0) return undefined
  const currentIdx = drills.findIndex((d) => d.id === currentId)
  const startIdx = currentIdx >= 0 ? currentIdx + 1 : 0

  // Prefer the next uncompleted drill wrapping around the list
  for (let offset = 0; offset < drills.length; offset += 1) {
    const candidate = drills[(startIdx + offset) % drills.length]
    if (candidate && candidate.id !== currentId && !attempts[candidate.id]) {
      return candidate
    }
  }

  // Otherwise advance sequentially if there is more than one drill
  if (drills.length > 1) {
    return drills[startIdx % drills.length]
  }

  return drills[0]
}

export function GuidedLearningArena() {
  const learningAttempts = useWarRoomStore((s) => s.learningAttempts)
  const recordDrillAttempt = useWarRoomStore((s) => s.recordDrillAttempt)
  const resetLearningProgress = useWarRoomStore((s) => s.resetLearningProgress)
  const loadCustomModel = useWarRoomStore((s) => s.loadCustomModel)

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all')
  const [activeDrillId, setActiveDrillId] = useState<string>(() => {
    const firstUncompleted = YALE_GAME_LIBRARY.find((drill) => !learningAttempts[drill.id])
    return firstUncompleted?.id ?? YALE_GAME_LIBRARY[0]?.id ?? ''
  })
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null)
  const [selectedFactors, setSelectedFactors] = useState<FactorId[]>([])
  const [retryModeDrillId, setRetryModeDrillId] = useState<string | null>(null)
  const [showFactorBreakdown, setShowFactorBreakdown] = useState<boolean>(true)

  const totalDrills = YALE_GAME_LIBRARY.length

  const filteredDrills = useMemo(() => {
    if (activeCategory === 'all') return YALE_GAME_LIBRARY
    return YALE_GAME_LIBRARY.filter((drill) => drill.category === activeCategory)
  }, [activeCategory])

  const activeDrill = useMemo<YaleGameDrill | undefined>(() => {
    const inFiltered = filteredDrills.find((drill) => drill.id === activeDrillId)
    if (inFiltered) return inFiltered
    const byId = activeDrillId ? getYaleDrillById(activeDrillId) : undefined
    if (byId && (activeCategory === 'all' || byId.category === activeCategory)) {
      return byId
    }
    return filteredDrills[0] ?? YALE_GAME_LIBRARY[0]
  }, [activeCategory, activeDrillId, filteredDrills])

  const categoryStats = useMemo(() => {
    const counts: Record<LearningCategory, { completed: number; total: number }> = {
      dominance: { completed: 0, total: 0 },
      nash: { completed: 0, total: 0 },
      mixed: { completed: 0, total: 0 },
      evolutionary: { completed: 0, total: 0 },
      sequential: { completed: 0, total: 0 },
      repeated: { completed: 0, total: 0 },
      'asymmetric-info': { completed: 0, total: 0 },
    }
    for (const drill of YALE_GAME_LIBRARY) {
      counts[drill.category].total += 1
      if (learningAttempts[drill.id]) {
        counts[drill.category].completed += 1
      }
    }
    return counts
  }, [learningAttempts])

  const masteryStats = useMemo(() => {
    let completedCount = 0
    let moveCorrectCount = 0
    let factorAccuracySum = 0

    for (const drill of YALE_GAME_LIBRARY) {
      const attempt = learningAttempts[drill.id]
      if (attempt) {
        completedCount += 1
        if (attempt.choiceCorrect) {
          moveCorrectCount += 1
        }
        factorAccuracySum += attempt.factorAccuracy
      }
    }

    const completionPct = totalDrills > 0 ? Math.round((completedCount / totalDrills) * 100) : 0
    const moveAccuracyPct =
      completedCount > 0 ? Math.round((moveCorrectCount / completedCount) * 100) : null
    const avgFactorPct =
      completedCount > 0 ? Math.round((factorAccuracySum / completedCount) * 100) : null

    return {
      completedCount,
      completionPct,
      moveAccuracyPct,
      avgFactorPct,
    }
  }, [learningAttempts, totalDrills])

  const nextUncompletedDrill = useMemo(() => {
    const currentId = activeDrill?.id ?? ''
    const inFiltered = filteredDrills.find(
      (drill) => drill.id !== currentId && !learningAttempts[drill.id],
    )
    if (inFiltered) return inFiltered
    const anyInFiltered = filteredDrills.find((drill) => !learningAttempts[drill.id])
    if (anyInFiltered) return anyInFiltered
    return YALE_GAME_LIBRARY.find((drill) => !learningAttempts[drill.id])
  }, [activeDrill, filteredDrills, learningAttempts])

  const savedAttempt: DrillAttempt | undefined = activeDrill
    ? learningAttempts[activeDrill.id]
    : undefined

  const isDebriefMode = Boolean(
    activeDrill && savedAttempt && retryModeDrillId !== activeDrill.id,
  )

  const factorLabelMap = useMemo(() => {
    const map = new Map<FactorId, string>()
    for (const factor of STRATEGIC_FACTORS) {
      map.set(factor.id, factor.label)
    }
    return map
  }, [])

  const handleSelectDrill = (drillId: string) => {
    setActiveDrillId(drillId)
    setSelectedChoiceId(null)
    setSelectedFactors([])
    setRetryModeDrillId(null)
  }

  const handleSelectCategory = (category: CategoryFilter) => {
    setActiveCategory(category)
    const nextList =
      category === 'all'
        ? YALE_GAME_LIBRARY
        : YALE_GAME_LIBRARY.filter((drill) => drill.category === category)

    if (activeDrill && nextList.some((drill) => drill.id === activeDrill.id)) {
      return
    }

    const nextTarget =
      nextList.find((drill) => !learningAttempts[drill.id]) ?? nextList[0] ?? YALE_GAME_LIBRARY[0]

    if (nextTarget) {
      setActiveDrillId(nextTarget.id)
      setSelectedChoiceId(null)
      setSelectedFactors([])
      setRetryModeDrillId(null)
    }
  }

  const handleJumpToNextUncompleted = () => {
    if (!nextUncompletedDrill) return
    if (activeCategory !== 'all' && nextUncompletedDrill.category !== activeCategory) {
      setActiveCategory('all')
    }
    setActiveDrillId(nextUncompletedDrill.id)
    setSelectedChoiceId(null)
    setSelectedFactors([])
    setRetryModeDrillId(null)
  }

  const handleToggleFactor = (factorId: FactorId) => {
    setSelectedFactors((prev) =>
      prev.includes(factorId) ? prev.filter((id) => id !== factorId) : [...prev, factorId],
    )
  }

  const handleLockInFeedback = () => {
    if (!activeDrill || !selectedChoiceId) return

    const choiceCorrect = selectedChoiceId === activeDrill.idealAnswer.choiceId
    const evaluation = evaluateFactorDiagnosis(selectedFactors, activeDrill.factorChecklist)

    recordDrillAttempt({
      drillId: activeDrill.id,
      selectedChoiceId,
      selectedFactors: [...selectedFactors],
      choiceCorrect,
      factorAccuracy: evaluation.accuracy,
      completedAt: new Date().toISOString(),
    })

    setRetryModeDrillId(null)
  }

  const handlePracticeAgain = () => {
    if (!activeDrill) return
    setSelectedChoiceId(null)
    setSelectedFactors([])
    setRetryModeDrillId(activeDrill.id)
  }

  const handleNextDrill = () => {
    if (!activeDrill) return
    const nextInFilter = findNextDrill(filteredDrills, activeDrill.id, learningAttempts)
    if (nextInFilter && nextInFilter.id !== activeDrill.id) {
      handleSelectDrill(nextInFilter.id)
      return
    }
    const nextGlobal = findNextDrill(YALE_GAME_LIBRARY, activeDrill.id, learningAttempts)
    if (nextGlobal) {
      if (activeCategory !== 'all' && nextGlobal.category !== activeCategory) {
        setActiveCategory('all')
      }
      handleSelectDrill(nextGlobal.id)
    }
  }

  const handleResetProgress = () => {
    resetLearningProgress()
    setSelectedChoiceId(null)
    setSelectedFactors([])
    setRetryModeDrillId(null)
  }

  const activeCategoryMeta =
    activeCategory === 'all'
      ? null
      : LEARNING_CATEGORIES.find((category) => category.id === activeCategory) ?? null

  const debriefEvaluation =
    activeDrill && savedAttempt
      ? evaluateFactorDiagnosis(savedAttempt.selectedFactors, activeDrill.factorChecklist)
      : null

  const selectedChoiceObj =
    activeDrill && savedAttempt
      ? activeDrill.choices.find((choice) => choice.id === savedAttempt.selectedChoiceId)
      : undefined

  const idealChoiceObj = activeDrill
    ? activeDrill.choices.find((choice) => choice.id === activeDrill.idealAnswer.choiceId)
    : undefined

  return (
    <div className="space-y-6">
      {/* Top Mastery & Progression Tracker */}
      <section
        aria-labelledby="learning-arena-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 items-center rounded-md bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white dark:bg-slate-100 dark:text-slate-950">
                YALE ECON 159
              </span>
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2–5 Minute Blind Rapid Practice Loop
              </span>
            </div>
            <h1
              id="learning-arena-heading"
              className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Guided Learning Arena — Yale ECON 159
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Train strategic intuition without textbook priming: read a plain-English briefing,
              diagnose the active game-theoretic drivers, compare your reasoning against the
              canonical proof, and transfer the live matrix straight into the War Room.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            {nextUncompletedDrill ? (
              <button
                type="button"
                onClick={handleJumpToNextUncompleted}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-900"
              >
                <span>Next Uncompleted Drill</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200">
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>All {totalDrills} Drills Completed</span>
              </span>
            )}

            {masteryStats.completedCount > 0 && (
              <button
                type="button"
                onClick={handleResetProgress}
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900"
              >
                Reset Progress
              </button>
            )}
          </div>
        </div>

        {/* Mastery Progress Bar + KPI Strip */}
        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 md:grid-cols-12 md:items-center">
          <div className="space-y-2 md:col-span-6">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="text-slate-700 dark:text-slate-300">
                Overall Curriculum Mastery
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {masteryStats.completedCount} / {totalDrills} ({masteryStats.completionPct}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Overall curriculum completion"
              aria-valuenow={masteryStats.completedCount}
              aria-valuemin={0}
              aria-valuemax={totalDrills}
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-400"
                style={{ width: `${masteryStats.completionPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-6 md:border-l md:border-slate-200 md:pl-4 dark:md:border-slate-800">
            <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Move Accuracy
              </p>
              <p className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                {masteryStats.moveAccuracyPct !== null ? `${masteryStats.moveAccuracyPct}%` : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Avg Factor Diagnosis
              </p>
              <p className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                {masteryStats.avgFactorPct !== null ? `${masteryStats.avgFactorPct}%` : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* 7-Category Filter Bar */}
        <div
          role="group"
          aria-label="Filter drills by Yale ECON 159 category"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={activeCategory === 'all'}
            onClick={() => handleSelectCategory('all')}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
              activeCategory === 'all'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
            }`}
          >
            <span>All</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                activeCategory === 'all'
                  ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {masteryStats.completedCount}/{totalDrills}
            </span>
          </button>

          {LEARNING_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category.id
            const stat = categoryStats[category.id]
            const isMastered = stat.total > 0 && stat.completed === stat.total

            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isSelected}
                title={`${category.label} (${category.lectures})`}
                onClick={() => handleSelectCategory(category.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                }`}
              >
                <span>{category.shortLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    isSelected
                      ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950'
                      : isMastered
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {stat.completed}/{stat.total}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Main Split Layout */}
      {!activeDrill ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No drills are available in this category yet.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Queue / Drill Selector */}
          <aside
            aria-label="Drill queue"
            className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
          >
            <div className="border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeCategoryMeta ? activeCategoryMeta.label : 'All Yale ECON 159 Drills'}
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {filteredDrills.length} {filteredDrills.length === 1 ? 'drill' : 'drills'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {activeCategoryMeta
                  ? `${activeCategoryMeta.lectures} · Canonical titles stay hidden until solved.`
                  : 'Canonical titles stay hidden until you lock in your diagnosis.'}
              </p>
            </div>

            <ul className="max-h-[34rem] divide-y divide-slate-100 overflow-y-auto p-2 dark:divide-slate-800/80 lg:max-h-[48rem]">
              {filteredDrills.map((drill) => {
                const attempt = learningAttempts[drill.id]
                const isSelected = drill.id === activeDrill.id
                const isCompleted = Boolean(attempt)
                const factorScorePct = attempt ? Math.round(attempt.factorAccuracy * 100) : null

                return (
                  <li key={drill.id} className="py-1 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => handleSelectDrill(drill.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`group flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 dark:focus-visible:ring-sky-400 ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/70 shadow-2xs dark:border-sky-500/70 dark:bg-sky-950/35'
                          : 'border-transparent bg-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-semibold leading-snug ${
                              isSelected
                                ? 'text-slate-950 dark:text-white'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {isCompleted ? drill.title : drill.blindTitle}
                          </p>
                        </div>

                        {isCompleted && attempt ? (
                          attempt.choiceCorrect ? (
                            <span
                              title="Matched ideal strategy"
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300"
                            >
                              <svg
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              <span className="sr-only">Matched ideal strategy</span>
                            </span>
                          ) : (
                            <span
                              title="Completed — review proof"
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300"
                            >
                              <svg
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              <span className="sr-only">Missed ideal strategy — review proof</span>
                            </span>
                          )
                        ) : (
                          <span
                            title="Uncompleted blind drill"
                            className="inline-flex h-6 shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            Blind
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100/80 px-1.5 py-0.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {drill.lectureRef}
                        </span>
                        <span className="inline-flex items-center rounded-md border border-sky-200/80 bg-sky-50/70 px-1.5 py-0.5 font-medium text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-200">
                          {CATEGORY_SHORT_LABELS[drill.category]}
                        </span>
                        {factorScorePct !== null && (
                          <span
                            className={`ml-auto inline-flex items-center rounded-md px-1.5 py-0.5 font-semibold ${
                              factorScorePct >= 80
                                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {factorScorePct}% factors
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>

          {/* Right Rapid Practice Runner */}
          <section
            aria-label={isDebriefMode ? 'Drill debrief and transfer' : 'Blind strategic drill'}
            className="space-y-5 lg:col-span-8"
          >
            {!isDebriefMode ? (
              /* STEPS 1 & 2: ACTIVE BLIND DRILL MODE */
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
                {/* Runner Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-md bg-sky-700 px-2.5 py-1 text-xs font-semibold tracking-wide text-white dark:bg-sky-400 dark:text-slate-950">
                      Step 1–2 · Blind Briefing &amp; Factor Diagnosis
                    </span>
                    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {activeDrill.lectureRef}
                    </span>
                    <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-900 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-200">
                      {activeDrill.categoryLabel}
                    </span>
                  </div>

                  {savedAttempt && retryModeDrillId === activeDrill.id && (
                    <button
                      type="button"
                      onClick={() => setRetryModeDrillId(null)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      View Saved Debrief
                    </button>
                  )}
                </div>

                {/* Blind Scenario Briefing */}
                <div className="mt-5 space-y-3">
                  <h2 className="text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50 sm:text-2xl">
                    {activeDrill.blindTitle}
                  </h2>
                  <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 sm:p-5">
                    {activeDrill.prompt}
                  </div>
                </div>

                {/* Step 1: Move Selection */}
                <fieldset className="mt-6 space-y-3">
                  <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Step 1 · Select Your Strategic Move
                  </legend>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Commit to the move you would advise before seeing the formal equilibrium proof.
                  </p>

                  <div className="grid grid-cols-1 gap-3 pt-1">
                    {activeDrill.choices.map((choice, idx) => {
                      const isChecked = selectedChoiceId === choice.id
                      const letter = CHOICE_LETTERS[idx] ?? String(idx + 1)

                      return (
                        <label
                          key={choice.id}
                          className={`relative flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-sky-500 focus-within:ring-offset-2 focus-within:ring-offset-white dark:focus-within:ring-sky-400 dark:focus-within:ring-offset-slate-900 ${
                            isChecked
                              ? 'border-emerald-600 bg-emerald-50/60 shadow-2xs dark:border-emerald-400 dark:bg-emerald-950/35'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`drill-choice-${activeDrill.id}`}
                            value={choice.id}
                            checked={isChecked}
                            onChange={() => setSelectedChoiceId(choice.id)}
                            className="sr-only"
                          />

                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition ${
                              isChecked
                                ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-slate-950'
                                : 'border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {letter}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1">
                            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {choice.label}
                            </span>
                            <span className="block text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {choice.description}
                            </span>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>

                {/* Step 2: 5-Factor Diagnosis */}
                <div className="mt-7 border-t border-slate-200 pt-6 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Step 2 · Tag Active Strategic Drivers
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        Select every structural factor actively shaping this game. Leaving a factor
                        unselected signals that it is not active here.
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {selectedFactors.length} of {STRATEGIC_FACTORS.length} tagged
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {STRATEGIC_FACTORS.map((factor) => {
                      const isPressed = selectedFactors.includes(factor.id)
                      return (
                        <button
                          key={factor.id}
                          type="button"
                          aria-pressed={isPressed}
                          title={factor.prompt}
                          onClick={() => handleToggleFactor(factor.id)}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
                            isPressed
                              ? 'border-sky-600 bg-sky-50/80 dark:border-sky-400 dark:bg-sky-950/45'
                              : 'border-slate-200 bg-slate-50/40 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              isPressed
                                ? 'border-sky-700 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                                : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                            }`}
                          >
                            {isPressed && (
                              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                <path
                                  fillRule="evenodd"
                                  d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {factor.label}
                            </span>
                            <span className="block text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                              {factor.prompt}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {selectedChoiceId
                      ? 'Your move and 5-factor diagnosis will be scored against Yale ECON 159.'
                      : 'Select a strategic move in Step 1 to unlock the canonical debrief.'}
                  </p>

                  <button
                    type="button"
                    disabled={!selectedChoiceId}
                    onClick={handleLockInFeedback}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-900"
                  >
                    <span>Lock In &amp; Reveal Feedback &rarr;</span>
                  </button>
                </div>
              </div>
            ) : (
              /* STEPS 3 & 4: REVEALED DEBRIEF & EXECUTIVE TRANSFER MODE */
              savedAttempt &&
              debriefEvaluation && (
                <>
                  {/* Canonical Reveal Banner */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold tracking-wide text-white dark:bg-slate-100 dark:text-slate-950">
                        Step 3–4 · Canonical Proof &amp; Transfer
                      </span>
                      <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-900 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-200">
                        {activeDrill.solutionConcept}
                      </span>
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {activeDrill.lectureRef}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-2xl">
                          {activeDrill.title}
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Blind briefing: {activeDrill.blindTitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {savedAttempt.choiceCorrect ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-200">
                            <svg
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span>Matched Ideal Strategy</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-200">
                            <svg
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span>Classic Trap — Review Proof</span>
                          </span>
                        )}

                        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200">
                          {debriefEvaluation.correctCount}/{STRATEGIC_FACTORS.length} factors (
                          {Math.round(savedAttempt.factorAccuracy * 100)}%)
                        </span>
                      </div>
                    </div>

                    {/* Side-by-Side Comparison Card */}
                    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {/* Left: Your Reasoning */}
                      <div className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Your Reasoning
                          </p>
                          <div
                            className={`mt-2 rounded-lg border p-3 ${
                              savedAttempt.choiceCorrect
                                ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/70 dark:bg-emerald-950/40'
                                : 'border-amber-200 bg-amber-50/80 dark:border-amber-800/70 dark:bg-amber-950/40'
                            }`}
                          >
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                              Selected Move
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-slate-950 dark:text-slate-50">
                              {selectedChoiceObj?.label ?? savedAttempt.selectedChoiceId}
                            </p>
                            {selectedChoiceObj && (
                              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                {selectedChoiceObj.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Your Factor Diagnosis
                          </p>

                          {debriefEvaluation.correctlyTagged.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                Correctly Tagged
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {debriefEvaluation.correctlyTagged.map((factorId) => (
                                  <span
                                    key={factorId}
                                    className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200"
                                  >
                                    {factorLabelMap.get(factorId) ?? factorId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {debriefEvaluation.missedDrivers.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                                Missed Driver
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {debriefEvaluation.missedDrivers.map((factorId) => (
                                  <span
                                    key={factorId}
                                    className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200"
                                  >
                                    {factorLabelMap.get(factorId) ?? factorId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {debriefEvaluation.notActiveHere.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                                Not Active Here
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {debriefEvaluation.notActiveHere.map((factorId) => (
                                  <span
                                    key={factorId}
                                    className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200"
                                  >
                                    {factorLabelMap.get(factorId) ?? factorId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {debriefEvaluation.correctlyTagged.length === 0 &&
                            debriefEvaluation.missedDrivers.length === 0 &&
                            debriefEvaluation.notActiveHere.length === 0 && (
                              <p className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                                Correctly identified that none of the 5 special drivers override
                                this baseline structure.
                              </p>
                            )}
                        </div>
                      </div>

                      {/* Right: Yale ECON 159 Ideal Response */}
                      <div className="flex flex-col gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/90">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Yale ECON 159 Ideal Response
                            </p>
                            {idealChoiceObj && (
                              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200">
                                {idealChoiceObj.label}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                            {activeDrill.idealAnswer.summary}
                          </p>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
                          <span className="mb-1 block font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Equilibrium Proof
                          </span>
                          {activeDrill.idealAnswer.proof}
                        </div>

                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100">
                          <span className="mb-0.5 block font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            Key Lesson
                          </span>
                          {activeDrill.keyLesson}
                        </div>

                        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
                          <span className="mb-0.5 block font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            Common Trap
                          </span>
                          {activeDrill.commonTrap}
                        </div>
                      </div>
                    </div>

                    {/* 5-Factor Diagnostic Breakdown */}
                    <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        aria-expanded={showFactorBreakdown}
                        onClick={() => setShowFactorBreakdown((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:hover:bg-slate-800/60 dark:focus-visible:ring-sky-400"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            5-Factor Diagnostic Breakdown
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Why each structural driver applies—or does not apply—here
                          </span>
                        </div>
                        <svg
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
                            showFactorBreakdown ? 'rotate-180' : ''
                          }`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>

                      {showFactorBreakdown && (
                        <div className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                          {STRATEGIC_FACTORS.map((factor) => {
                            const isActiveInGame = activeDrill.factorChecklist.includes(factor.id)
                            const wasTagged = savedAttempt.selectedFactors.includes(factor.id)
                            const isAccurate = isActiveInGame === wasTagged

                            return (
                              <div
                                key={factor.id}
                                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                              >
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                      {factor.label}
                                    </span>
                                    <span
                                      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                        isActiveInGame
                                          ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200'
                                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                      }`}
                                    >
                                      {isActiveInGame ? 'Active Driver' : 'Not Active'}
                                    </span>
                                  </div>
                                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                    {activeDrill.factorExplanations[factor.id]}
                                  </p>
                                </div>

                                <span
                                  className={`inline-flex shrink-0 items-center self-start rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                    isAccurate
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200'
                                      : isActiveInGame
                                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200'
                                        : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200'
                                  }`}
                                >
                                  {wasTagged
                                    ? isActiveInGame
                                      ? 'You Tagged · Correct'
                                      : 'You Tagged · Not Active'
                                    : isActiveInGame
                                      ? 'Missed Driver'
                                      : 'Ruled Out · Correct'}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 4: Executive Transfer Card */}
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-sm dark:border-indigo-900/70 dark:bg-indigo-950/25 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-indigo-700 px-2.5 py-1 text-xs font-semibold tracking-wide text-white dark:bg-indigo-400 dark:text-slate-950">
                        Step 4 · Executive Transfer
                      </span>
                      <span className="text-xs font-medium text-indigo-900/80 dark:text-indigo-200/80">
                        War Room Model: {activeDrill.warRoomModel.rowStrategies.length}&times;
                        {activeDrill.warRoomModel.colStrategies.length} Matrix
                        {activeDrill.warRoomModel.sliders.length > 0
                          ? ` · ${activeDrill.warRoomModel.sliders.length} Sensitivity ${
                              activeDrill.warRoomModel.sliders.length === 1 ? 'Slider' : 'Sliders'
                            }`
                          : ''}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-slate-50">
                      Boardroom &amp; Real-World Parallel
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {activeDrill.executiveAnalogy}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-indigo-200/70 pt-4 dark:border-indigo-900/60">
                      <button
                        type="button"
                        onClick={() => loadCustomModel(activeDrill.warRoomModel)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-50 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-950"
                      >
                        <span>Send to War Room &rarr;</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNextDrill}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-950"
                      >
                        <span>Next Drill &rarr;</span>
                      </button>

                      <button
                        type="button"
                        onClick={handlePracticeAgain}
                        className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-950"
                      >
                        Practice Again
                      </button>
                    </div>
                  </div>
                </>
              )
            )}
          </section>
        </div>
      )}
    </div>
  )
}
