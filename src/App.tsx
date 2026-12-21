import { Suspense, lazy, useEffect } from 'react'
import { AiSettingsModal } from './components/AiSettingsModal.tsx'
import { IntakeInterrogator } from './components/IntakeInterrogator.tsx'
import { TemplateDrawer } from './components/TemplateDrawer.tsx'
import { useWarRoomStore } from './state/useWarRoomStore.ts'
import { YALE_DRILL_COUNT } from './types/learning.ts'
import { decodeShareableHash } from './utils/export.ts'

const WarRoomDashboard = lazy(() =>
  import('./components/WarRoomDashboard.tsx').then((m) => ({
    default: m.WarRoomDashboard,
  })),
)

const GuidedLearningArena = lazy(() =>
  import('./components/GuidedLearningArena.tsx').then((m) => ({
    default: m.GuidedLearningArena,
  })),
)

function StageFallback({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-72 items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-sm font-medium text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
    >
      {label}
    </div>
  )
}

export function App() {
  const activeView = useWarRoomStore((s) => s.activeView)
  const setActiveView = useWarRoomStore((s) => s.setActiveView)
  const theme = useWarRoomStore((s) => s.theme)
  const toggleTheme = useWarRoomStore((s) => s.toggleTheme)
  const model = useWarRoomStore((s) => s.model)
  const aiConfig = useWarRoomStore((s) => s.aiConfig)
  const learningAttempts = useWarRoomStore((s) => s.learningAttempts)
  const savedScenariosCount = useWarRoomStore((s) => s.savedScenarios.length)
  const loadCustomModel = useWarRoomStore((s) => s.loadCustomModel)
  const setTemplateDrawerOpen = useWarRoomStore((s) => s.setTemplateDrawerOpen)
  const setAiSettingsOpen = useWarRoomStore((s) => s.setAiSettingsOpen)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const shared = decodeShareableHash(window.location.hash)
    if (shared) {
      loadCustomModel(shared.model, shared.sliderOverrides)
    }
  }, [loadCustomModel])

  const isLiveAi = aiConfig.mode === 'live' && aiConfig.apiKey.trim().length > 0
  const completedDrills = Object.keys(learningAttempts).length

  return (
    <div
      className={
        theme === 'dark'
          ? 'dark min-h-screen bg-slate-950 text-slate-100 transition-colors'
          : 'min-h-screen bg-slate-50 text-slate-900 transition-colors'
      }
    >
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-wider text-emerald-400 shadow-xs dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/30"
            >
              GT
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-950 dark:text-white">
                AI Strategic Negotiation Copilot
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Game Theory War-Room &amp; ECON 159 Arena
              </p>
            </div>
          </div>

          <nav
            aria-label="Primary stages"
            className="flex max-w-full items-center overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setActiveView('intake')}
              aria-current={activeView === 'intake' ? 'page' : undefined}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:text-sm ${
                activeView === 'intake'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              1. AI Interrogator
            </button>
            <button
              type="button"
              onClick={() => setActiveView('war-room')}
              aria-current={activeView === 'war-room' ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:text-sm ${
                activeView === 'war-room'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span>2. War Room</span>
              <span className="hidden max-w-36 truncate rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-normal text-slate-700 md:inline dark:bg-slate-700/80 dark:text-slate-200">
                {model.title}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('learning')}
              aria-current={activeView === 'learning' ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:text-sm ${
                activeView === 'learning'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span>3. Learning Arena</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                {completedDrills}/{YALE_DRILL_COUNT}
              </span>
            </button>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTemplateDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Scenarios &amp; Templates</span>
              {savedScenariosCount > 0 && (
                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  {savedScenariosCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAiSettingsOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              title="Configure AI Provider or Mock Mode"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isLiveAi ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
              />
              <span>{isLiveAi ? `Live · ${aiConfig.provider}` : 'Mock AI'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeView === 'intake' && <IntakeInterrogator />}
        {activeView === 'war-room' && (
          <Suspense fallback={<StageFallback label="Loading Executive War Room…" />}>
            <WarRoomDashboard />
          </Suspense>
        )}
        {activeView === 'learning' && (
          <Suspense
            fallback={<StageFallback label="Loading Yale ECON 159 Guided Learning Arena…" />}
          >
            <GuidedLearningArena />
          </Suspense>
        )}
      </main>

      <TemplateDrawer />
      <AiSettingsModal />
    </div>
  )
}

export default App
