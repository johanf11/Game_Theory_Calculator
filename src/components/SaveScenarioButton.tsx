import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'

export function SaveScenarioButton() {
  const model = useWarRoomStore((s) => s.model)
  const activeSavedScenarioId = useWarRoomStore((s) => s.activeSavedScenarioId)
  const saveCurrentScenario = useWarRoomStore((s) => s.saveCurrentScenario)

  const [isPopoverOpen, setIsPopoverOpen] = useState(false)
  const [saveAsNew, setSaveAsNew] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isPopoverOpen) return
    inputRef.current?.focus()
    inputRef.current?.select()

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsPopoverOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPopoverOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPopoverOpen])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const openPopover = (asNew: boolean) => {
    setSaveAsNew(asNew)
    setDraftName(asNew && activeSavedScenarioId ? `${model.title} (Copy)` : model.title)
    setIsPopoverOpen(true)
  }

  const handlePrimaryClick = () => {
    if (activeSavedScenarioId) {
      const updated = saveCurrentScenario(undefined, false)
      setToast(`Updated "${updated.name}" in Saved Scenarios.`)
      return
    }
    openPopover(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = draftName.trim() || model.title || 'Untitled Negotiation'
    const record = saveCurrentScenario(trimmed, saveAsNew)
    setIsPopoverOpen(false)
    setToast(`Saved "${record.name}" to Scenario Library.`)
  }

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1">
      <button
        type="button"
        onClick={handlePrimaryClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
          activeSavedScenarioId
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-3.5 w-3.5"
        >
          <path d="M5 3.75A1.75 1.75 0 0 1 6.75 2h6.5A1.75 1.75 0 0 1 15 3.75v13.5a.75.75 0 0 1-1.17.62L10 15.27l-3.83 2.6A.75.75 0 0 1 5 17.25V3.75Z" />
        </svg>
        <span>{activeSavedScenarioId ? 'Save Changes' : 'Save Scenario'}</span>
      </button>

      {activeSavedScenarioId && (
        <button
          type="button"
          onClick={() => openPopover(true)}
          title="Save as a separate named copy"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Save As…
        </button>
      )}

      {isPopoverOpen && (
        <form
          onSubmit={handleSubmit}
          className="fixed inset-x-4 bottom-4 z-50 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-auto sm:top-full sm:mt-1.5 sm:w-72 sm:shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <label
            htmlFor="save-scenario-name"
            className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
          >
            {saveAsNew ? 'Save Scenario to Library' : 'Update Saved Scenario'}
          </label>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Stores matrix payoffs, slider settings, and Red-Team notes locally in your browser.
          </p>
          <input
            ref={inputRef}
            id="save-scenario-name"
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="e.g., Q4 Vendor Negotiation"
            className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPopoverOpen(false)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 max-w-sm rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-950 shadow-lg dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
