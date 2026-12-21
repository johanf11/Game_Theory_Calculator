import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import {
  buildExportFilename,
  encodeShareableUrl,
  parseImportedGameJson,
  serializeGameJson,
  serializeMarkdownBrief,
  serializePayoffCsv,
  triggerFileDownload,
} from '../utils/export.ts'

interface FeedbackNotice {
  kind: 'success' | 'error'
  message: string
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export function ExportMenu() {
  const model = useWarRoomStore((s) => s.model)
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const sliderOverrides = useWarRoomStore((s) => s.sliderOverrides)
  const solverResult = useWarRoomStore((s) => s.solverResult)
  const loadCustomModel = useWarRoomStore((s) => s.loadCustomModel)

  const [isOpen, setIsOpen] = useState(false)
  const [notice, setNotice] = useState<FeedbackNotice | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const showNotice = (kind: FeedbackNotice['kind'], message: string) => {
    setNotice({ kind, message })
  }

  const handleCopyMarkdown = async () => {
    const md = serializeMarkdownBrief(model, effectiveModel, sliderOverrides, solverResult)
    const copied = await copyTextToClipboard(md)
    setIsOpen(false)
    if (copied) {
      showNotice('success', 'Executive Markdown brief copied to clipboard.')
    } else {
      showNotice('error', 'Clipboard unavailable—use Download .md Brief instead.')
    }
  }

  const handleDownloadMarkdown = () => {
    const md = serializeMarkdownBrief(model, effectiveModel, sliderOverrides, solverResult)
    triggerFileDownload(md, buildExportFilename(model.title, 'md'), 'text/markdown;charset=utf-8')
    setIsOpen(false)
    showNotice('success', `Downloaded ${buildExportFilename(model.title, 'md')}.`)
  }

  const handleDownloadCsv = () => {
    const csv = serializePayoffCsv(effectiveModel, solverResult)
    triggerFileDownload(csv, buildExportFilename(model.title, 'csv'), 'text/csv;charset=utf-8')
    setIsOpen(false)
    showNotice('success', `Downloaded ${buildExportFilename(model.title, 'csv')}.`)
  }

  const handleDownloadJson = () => {
    const json = serializeGameJson(model, sliderOverrides)
    triggerFileDownload(
      json,
      buildExportFilename(model.title, 'json'),
      'application/json;charset=utf-8',
    )
    setIsOpen(false)
    showNotice('success', `Downloaded ${buildExportFilename(model.title, 'json')}.`)
  }

  const handleCopyShareLink = async () => {
    const url = encodeShareableUrl(model, sliderOverrides)
    const copied = await copyTextToClipboard(url)
    setIsOpen(false)
    if (copied) {
      showNotice('success', 'Shareable model link copied to clipboard.')
    } else {
      showNotice('error', 'Could not copy link—use Download .json Model instead.')
    }
  }

  const handleTriggerImport = () => {
    setIsOpen(false)
    fileInputRef.current?.click()
  }

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const imported = parseImportedGameJson(text)
      loadCustomModel(imported.model, imported.sliderOverrides)
      showNotice('success', `Loaded "${imported.model.title}" from ${file.name}.`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to import JSON file.'
      showNotice('error', msg)
    }
  }

  return (
    <div ref={menuRef} className="relative inline-flex items-center">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label="Import strategic model JSON file"
      />

      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300"
        >
          <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
          <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
        </svg>
        <span>Export / Share</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            fillRule="evenodd"
            d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Export and sharing options"
          className="fixed inset-x-4 bottom-4 z-50 max-h-[80vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-auto sm:top-full sm:mt-1.5 sm:max-h-none sm:w-64 sm:shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Executive Memo (Markdown)
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleCopyMarkdown()}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Copy Markdown Brief
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Full memo: matrix, equilibria, sliders &amp; playbook
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadMarkdown}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Download .md Brief
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Save shareable boardroom memo file
            </span>
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Data &amp; Spreadsheets
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadCsv}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Download .csv Matrix
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Payoffs, equilibrium tags &amp; minimax floors
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadJson}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Download .json Model
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Full reloadable GameModel &amp; slider state
            </span>
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Share &amp; Reload
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleCopyShareLink()}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Copy Shareable URL
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Encodes model + slider state in link hash
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleTriggerImport}
            className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
          >
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Import .json Model…
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Load a saved scenario from disk
            </span>
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 bottom-5 z-50 max-w-sm rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-lg ${
            notice.kind === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
              : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
          }`}
        >
          {notice.message}
        </div>
      )}
    </div>
  )
}
