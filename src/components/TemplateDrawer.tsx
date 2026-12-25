import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CLASSIC_TEMPLATES, EXECUTIVE_SCENARIOS } from '../services/mockScenarios.ts'
import { useAuthStore } from '../state/useAuthStore.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import type { GameModel, SavedScenarioRecord } from '../types/strategy.ts'

function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export function TemplateDrawer() {
  const isTemplateDrawerOpen = useWarRoomStore((s) => s.isTemplateDrawerOpen)
  const setTemplateDrawerOpen = useWarRoomStore((s) => s.setTemplateDrawerOpen)
  const loadScenario = useWarRoomStore((s) => s.loadScenario)
  const currentModel = useWarRoomStore((s) => s.model)
  const savedScenarios = useWarRoomStore((s) => s.savedScenarios)
  const activeSavedScenarioId = useWarRoomStore((s) => s.activeSavedScenarioId)
  const loadSavedScenario = useWarRoomStore((s) => s.loadSavedScenario)
  const renameSavedScenario = useWarRoomStore((s) => s.renameSavedScenario)
  const duplicateSavedScenario = useWarRoomStore((s) => s.duplicateSavedScenario)
  const deleteSavedScenario = useWarRoomStore((s) => s.deleteSavedScenario)
  const authUser = useAuthStore((s) => s.user)
  const openAuthModal = useAuthStore((s) => s.openAuthModal)

  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')

  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isTemplateDrawerOpen) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (renamingId) {
          setRenamingId(null)
        } else {
          setTemplateDrawerOpen(false)
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [isTemplateDrawerOpen, renamingId, setTemplateDrawerOpen])

  if (!isTemplateDrawerOpen) {
    return null
  }

  const startRename = (record: SavedScenarioRecord) => {
    setRenamingId(record.id)
    setRenameDraft(record.name)
  }

  const submitRename = (event: FormEvent, savedId: string) => {
    event.preventDefault()
    if (renameDraft.trim()) {
      renameSavedScenario(savedId, renameDraft.trim())
    }
    setRenamingId(null)
  }

  const renderSavedCard = (record: SavedScenarioRecord) => {
    const isActive = activeSavedScenarioId === record.id
    const dims = `${record.model.rowStrategies.length}×${record.model.colStrategies.length}`
    const isRenaming = renamingId === record.id
    const redTeamTurns = Math.floor(record.redTeamHistory.length / 2)

    return (
      <div
        key={record.id}
        className={`rounded-xl border p-4 transition ${
          isActive
            ? 'border-emerald-500 bg-emerald-50/70 shadow-xs dark:border-emerald-500/70 dark:bg-emerald-950/30'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-900 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-200">
              {record.model.archetypeLabel}
            </span>
            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {dims}
            </span>
            {redTeamTurns > 0 && (
              <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                {redTeamTurns} Red-Team {redTeamTurns === 1 ? 'round' : 'rounds'}
              </span>
            )}
          </div>

          {isActive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-emerald-400 dark:text-slate-950">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              Loaded
            </span>
          )}
        </div>

        {isRenaming ? (
          <form
            onSubmit={(e) => submitRename(e, record.id)}
            className="mt-2.5 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              aria-label="Rename saved scenario"
              autoFocus
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setRenamingId(null)}
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => loadSavedScenario(record.id)}
            aria-current={isActive ? 'true' : undefined}
            className="mt-2.5 block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <h4 className="text-sm font-semibold text-slate-900 hover:text-indigo-700 dark:text-slate-100 dark:hover:text-indigo-300">
              {record.name}
            </h4>
            {record.model.summary && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {record.model.summary}
              </p>
            )}
          </button>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Updated {formatRelativeDate(record.updatedAt)}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => loadSavedScenario(record.id)}
              className="rounded-md bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => startRename(record)}
              className="rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => duplicateSavedScenario(record.id)}
              className="rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => deleteSavedScenario(record.id)}
              className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-300 dark:hover:bg-rose-950/60"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    )
  }

  const renderScenarioCard = (scenario: GameModel) => {
    const isActive = !activeSavedScenarioId && currentModel.id === scenario.id
    const dims = `${scenario.rowStrategies.length}×${scenario.colStrategies.length}`

    return (
      <button
        key={scenario.id}
        type="button"
        onClick={() => loadScenario(scenario.id)}
        aria-current={isActive ? 'true' : undefined}
        className={`group w-full rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
          isActive
            ? 'border-emerald-500 bg-emerald-50/70 shadow-xs dark:border-emerald-500/70 dark:bg-emerald-950/30'
            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                scenario.isClassicTemplate
                  ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300'
              }`}
            >
              {scenario.archetypeLabel}
            </span>
            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {dims}
            </span>
          </div>

          {isActive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-emerald-400 dark:text-slate-950">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              Loaded
            </span>
          )}
        </div>

        <h4 className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-slate-950 dark:text-slate-100 dark:group-hover:text-white">
          {scenario.title}
        </h4>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {scenario.summary}
        </p>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setTemplateDrawerOpen(false)}
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity"
      />

      {/* Slide-over Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-drawer-title"
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="space-y-1">
            <h2
              id="template-drawer-title"
              className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Scenario &amp; Template Library
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Resume a saved negotiation, load an executive brief, or explore classic game-theory
              archetypes.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setTemplateDrawerOpen(false)}
            aria-label="Close scenario drawer"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 dark:focus-visible:ring-sky-400"
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-5">
          {/* Section 0: Saved War-Room Scenarios */}
          <section aria-labelledby="drawer-saved-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id="drawer-saved-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Saved War-Room Scenarios
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {savedScenarios.length} saved
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              {authUser ? (
                <span className="text-emerald-800 dark:text-emerald-300">
                  Synced to <strong>{authUser.email}</strong>
                </span>
              ) : (
                <>
                  <span className="text-slate-600 dark:text-slate-400">
                    Saved in this browser only (Guest Mode)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplateDrawerOpen(false)
                      openAuthModal('signin')
                    }}
                    className="shrink-0 font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                  >
                    Sign in to sync
                  </button>
                </>
              )}
            </div>
            {savedScenarios.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-400">
                No saved negotiations yet. Click <strong>Save Scenario</strong> in the War Room
                header to snapshot edited payoffs, sensitivity sliders, and Red-Team transcripts.
              </p>
            ) : (
              <div className="space-y-2.5">{savedScenarios.map(renderSavedCard)}</div>
            )}
          </section>

          {/* Section 1: Executive & Geopolitical Scenarios */}
          <section aria-labelledby="drawer-executive-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id="drawer-executive-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Executive &amp; Geopolitical Scenarios
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {EXECUTIVE_SCENARIOS.length} briefs
              </span>
            </div>
            <div className="space-y-2.5">{EXECUTIVE_SCENARIOS.map(renderScenarioCard)}</div>
          </section>

          {/* Section 2: Classic Sandbox / Classroom Templates */}
          <section aria-labelledby="drawer-classic-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id="drawer-classic-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Classic Sandbox / Classroom Templates
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {CLASSIC_TEMPLATES.length} archetypes
              </span>
            </div>
            <div className="space-y-2.5">{CLASSIC_TEMPLATES.map(renderScenarioCard)}</div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <span>Saved deals persist locally in your browser.</span>
          <span className="hidden font-mono text-[11px] text-slate-500 sm:inline dark:text-slate-400">
            ESC to close
          </span>
        </div>
      </div>
    </div>
  )
}
