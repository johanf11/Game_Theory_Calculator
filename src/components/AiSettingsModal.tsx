import { useEffect, useRef, useState } from 'react'
import { normalizeApiBaseUrl } from '../config/runtimeConfig.ts'
import { DEFAULT_PROVIDER_MODELS } from '../services/aiStrategist.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import type { AiProvider } from '../types/strategy.ts'

interface ProviderOption {
  id: AiProvider
  label: string
  hint: string
}

const PROVIDER_OPTIONS: readonly ProviderOption[] = [
  { id: 'custom-backend', label: 'Custom API', hint: 'AWS / Vercel / Proxy' },
  { id: 'openai', label: 'OpenAI', hint: 'Chat Completions' },
  { id: 'anthropic', label: 'Anthropic', hint: 'Claude Messages' },
  { id: 'gemini', label: 'Gemini', hint: 'Google AI Studio' },
]

export function AiSettingsModal() {
  const isAiSettingsOpen = useWarRoomStore((s) => s.isAiSettingsOpen)
  const setAiSettingsOpen = useWarRoomStore((s) => s.setAiSettingsOpen)
  const aiConfig = useWarRoomStore((s) => s.aiConfig)
  const updateAiConfig = useWarRoomStore((s) => s.updateAiConfig)

  const [showApiKey, setShowApiKey] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isAiSettingsOpen) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setAiSettingsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [isAiSettingsOpen, setAiSettingsOpen])

  if (!isAiSettingsOpen) {
    return null
  }

  const isLive = aiConfig.mode === 'live'
  const isCustomBackend = aiConfig.provider === 'custom-backend'
  const normalizedBackendUrl = normalizeApiBaseUrl(aiConfig.apiBaseUrl ?? '')
  const defaultModelForProvider = DEFAULT_PROVIDER_MODELS[aiConfig.provider]
  const isCustomModel = aiConfig.modelName.trim() !== defaultModelForProvider

  const handleSelectProvider = (provider: AiProvider) => {
    updateAiConfig({
      provider,
      modelName: DEFAULT_PROVIDER_MODELS[provider],
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setAiSettingsOpen(false)}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity"
      />

      {/* Modal Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
        aria-describedby="ai-settings-subtitle"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="space-y-1">
            <h2
              id="ai-settings-title"
              className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              AI Copilot Settings
            </h2>
            <p
              id="ai-settings-subtitle"
              className="text-xs leading-relaxed text-slate-600 dark:text-slate-400"
            >
              Choose between the zero-latency built-in strategic engine, your own AWS/Vercel API
              backend, or a direct LLM provider.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setAiSettingsOpen(false)}
            aria-label="Close AI settings modal"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 dark:focus-visible:ring-sky-400"
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* Mode Toggle */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Copilot Engine Mode
            </legend>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={!isLive}
                onClick={() => updateAiConfig({ mode: 'mock' })}
                className={`flex flex-col rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
                  !isLive
                    ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500/70 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Mock Copilot
                  </span>
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                      !isLive
                        ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-slate-950'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {!isLive && (
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                  </span>
                </div>
                <span className="mt-1 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                  Built-in, No API Key Required
                </span>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Instant deterministic local elicitation, payoff modeling, and Red-Team simulation.
                </p>
              </button>

              <button
                type="button"
                aria-pressed={isLive}
                onClick={() => updateAiConfig({ mode: 'live' })}
                className={`flex flex-col rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
                  isLive
                    ? 'border-sky-500 bg-sky-50/70 dark:border-sky-500/70 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Live Backend / LLM
                  </span>
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                      isLive
                        ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isLive && (
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                  </span>
                </div>
                <span className="mt-1 text-[11px] font-medium text-sky-800 dark:text-sky-300">
                  AWS / Vercel API or Direct Key
                </span>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Point to your own backend gateway (AWS API Gateway/Lambda, Vercel) or call OpenAI,
                  Anthropic, or Gemini directly.
                </p>
              </button>
            </div>
          </fieldset>

          {/* Live Provider Configuration */}
          {isLive && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              {/* Provider Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Provider
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PROVIDER_OPTIONS.map((option) => {
                    const selected = aiConfig.provider === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectProvider(option.id)}
                        className={`rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:focus-visible:ring-sky-400 ${
                          selected
                            ? 'border-sky-500 bg-sky-50 text-sky-950 dark:border-sky-400 dark:bg-sky-950/70 dark:text-sky-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-semibold">{option.label}</div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {option.hint}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Custom Backend Endpoint URL */}
              {isCustomBackend && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-settings-backend-url"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                  >
                    Backend Base URL
                  </label>
                  <input
                    id="ai-settings-backend-url"
                    type="url"
                    spellCheck={false}
                    value={aiConfig.apiBaseUrl ?? ''}
                    onChange={(event) => updateAiConfig({ apiBaseUrl: event.target.value })}
                    placeholder="https://api.your-domain.com (or AWS API Gateway / Vercel URL)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus-visible:ring-sky-400/40"
                  />
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Sends <code className="font-mono">POST /api/ai/complete</code> (or your exact{' '}
                    <code className="font-mono">/chat/completions</code> URL). Can also be set via{' '}
                    <code className="font-mono">API_BASE_URL</code> at runtime without rebuilding.
                  </p>
                  {!normalizedBackendUrl && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                      Enter a valid <code className="font-mono">https://</code> backend URL (or
                      relative path like <code className="font-mono">/api</code>) to route requests
                      to your backend.
                    </p>
                  )}
                </div>
              )}

              {/* API Key / Optional Bearer Token Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-settings-api-key"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                >
                  {isCustomBackend ? 'Bearer Token (Optional)' : 'API Key'}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="ai-settings-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={aiConfig.apiKey}
                    onChange={(event) => updateAiConfig({ apiKey: event.target.value })}
                    placeholder={
                      isCustomBackend
                        ? 'Optional Authorization: Bearer token'
                        : aiConfig.provider === 'openai'
                          ? 'sk-...'
                          : aiConfig.provider === 'anthropic'
                            ? 'sk-ant-...'
                            : 'AIza...'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-16 pl-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus-visible:ring-sky-400/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((prev) => !prev)}
                    aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-2 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-sky-400"
                  >
                    {showApiKey ? 'Hide' : 'Show'}
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {isCustomBackend
                    ? 'Leave blank if your AWS/Vercel gateway uses public or cookie auth; otherwise sent in Authorization: Bearer header (in-memory only).'
                    : 'Your API key stays in browser memory only — it is never written to localStorage or sent anywhere except your chosen provider.'}
                </p>

                {!isCustomBackend && !aiConfig.apiKey.trim() && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    Enter an API key to run live requests, or switch back to Mock Copilot for
                    instant local analysis.
                  </p>
                )}
              </div>

              {/* Model Name Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ai-settings-model-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
                  >
                    Model Name
                  </label>
                  {isCustomModel && (
                    <button
                      type="button"
                      onClick={() => updateAiConfig({ modelName: defaultModelForProvider })}
                      className="text-xs font-medium text-sky-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-400"
                    >
                      Reset to default ({defaultModelForProvider})
                    </button>
                  )}
                </div>
                <input
                  id="ai-settings-model-name"
                  type="text"
                  value={aiConfig.modelName}
                  onChange={(event) => updateAiConfig({ modelName: event.target.value })}
                  placeholder={defaultModelForProvider}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus-visible:ring-sky-400/40"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Active:{' '}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {isLive
                ? `${PROVIDER_OPTIONS.find((p) => p.id === aiConfig.provider)?.label ?? aiConfig.provider} (${aiConfig.modelName || defaultModelForProvider})`
                : 'Mock Copilot (Local)'}
            </strong>
          </span>

          <button
            type="button"
            onClick={() => setAiSettingsOpen(false)}
            className="inline-flex items-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-950"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
