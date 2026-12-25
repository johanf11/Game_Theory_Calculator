import { Component, Suspense, lazy, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { AiSettingsModal } from './components/AiSettingsModal.tsx'
import { AuthModal } from './components/AuthModal.tsx'
import { IntakeInterrogator } from './components/IntakeInterrogator.tsx'
import { TemplateDrawer } from './components/TemplateDrawer.tsx'
import { isLiveAiConfigured } from './services/aiStrategist.ts'
import { useAuthStore } from './state/useAuthStore.ts'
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

interface StageErrorBoundaryProps {
  children: ReactNode
}

interface StageErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

class StageErrorBoundary extends Component<StageErrorBoundaryProps, StageErrorBoundaryState> {
  state: StageErrorBoundaryState = { hasError: false, errorMessage: '' }

  static getDerivedStateFromError(error: Error): StageErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred while loading this view.',
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured cleanly by state boundary
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-sm text-rose-950 shadow-xs dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
        >
          <h2 className="text-base font-semibold">Unable to load this workspace view</h2>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{this.state.errorMessage}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 dark:bg-rose-500 dark:text-slate-950 dark:hover:bg-rose-400"
            >
              Retry View
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 dark:border-rose-700 dark:bg-slate-900 dark:text-rose-200 dark:hover:bg-slate-800"
            >
              Reload App
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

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

  const authUser = useAuthStore((s) => s.user)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const initAuth = useAuthStore((s) => s.initAuth)
  const openAuthModal = useAuthStore((s) => s.openAuthModal)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const shared = decodeShareableHash(window.location.hash)
    if (shared) {
      loadCustomModel(shared.model, shared.sliderOverrides)
    }
    void initAuth({ hasSharedHashModel: Boolean(shared) })
  }, [loadCustomModel, initAuth])

  const isLiveAi = isLiveAiConfigured(aiConfig)
  const completedDrills = Object.keys(learningAttempts).length
  const liveProviderLabel =
    aiConfig.provider === 'custom-backend' ? 'Custom API' : aiConfig.provider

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
            className="grid w-full grid-cols-3 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 sm:flex sm:w-auto sm:items-center dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setActiveView('intake')}
              aria-current={activeView === 'intake' ? 'page' : undefined}
              className={`rounded-md px-2 py-1.5 text-center text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-3 sm:text-sm ${
                activeView === 'intake'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span className="sm:hidden">1. Intake</span>
              <span className="hidden sm:inline">1. AI Interrogator</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('war-room')}
              aria-current={activeView === 'war-room' ? 'page' : undefined}
              className={`flex items-center justify-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-3 sm:text-sm ${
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
              className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:gap-1.5 sm:px-3 sm:text-sm ${
                activeView === 'learning'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span className="sm:hidden">3. Arena</span>
              <span className="hidden sm:inline">3. Learning Arena</span>
              <span className="rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-semibold text-emerald-800 sm:px-1.5 sm:text-[11px] dark:bg-emerald-500/20 dark:text-emerald-300">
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
              title="Configure AI Provider, Custom Backend, or Mock Mode"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isLiveAi ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
              />
              <span>{isLiveAi ? `Live · ${liveProviderLabel}` : 'Mock AI'}</span>
            </button>

            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className={
                authUser
                  ? 'inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                  : 'inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300'
              }
              title={
                authUser
                  ? `Signed in as ${authUser.email} (${syncStatus})`
                  : 'Sign in or create an account to save games and learning progress'
              }
            >
              {authUser ? (
                <>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      syncStatus === 'error'
                        ? 'bg-rose-500'
                        : syncStatus === 'syncing'
                          ? 'animate-pulse bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                  <span className="max-w-28 truncate">{authUser.displayName}</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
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
        <StageErrorBoundary key={activeView}>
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
        </StageErrorBoundary>
      </main>

      <TemplateDrawer />
      <AiSettingsModal />
      <AuthModal />
    </div>
  )
}

export default App
