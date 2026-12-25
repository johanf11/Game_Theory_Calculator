import type { KeyboardEvent } from 'react'
import { isLiveAiConfigured, SAMPLE_INTAKE_PROMPTS } from '../services/aiStrategist.ts'
import { EXECUTIVE_SCENARIOS } from '../services/mockScenarios.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import type { AiProvider, InterviewDimension } from '../types/strategy.ts'

const DIMENSION_LABELS: Record<InterviewDimension, string> = {
  'veto-players': 'Hidden & Veto Players',
  incentives: 'Real Incentives',
  batna: 'Stakes & BATNA',
  credibility: 'Credibility vs. Cheap Talk',
  'time-horizon': 'Time Horizon',
}

const PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
  'custom-backend': 'Custom API',
}

export function IntakeInterrogator() {
  const rawScenario = useWarRoomStore((s) => s.rawScenario)
  const setRawScenario = useWarRoomStore((s) => s.setRawScenario)
  const interviewQuestions = useWarRoomStore((s) => s.interviewQuestions)
  const interviewAnswers = useWarRoomStore((s) => s.interviewAnswers)
  const setInterviewAnswer = useWarRoomStore((s) => s.setInterviewAnswer)
  const startInterview = useWarRoomStore((s) => s.startInterview)
  const generateModelFromInterview = useWarRoomStore((s) => s.generateModelFromInterview)
  const resetInterview = useWarRoomStore((s) => s.resetInterview)
  const isAskingQuestions = useWarRoomStore((s) => s.isAskingQuestions)
  const isGeneratingModel = useWarRoomStore((s) => s.isGeneratingModel)
  const aiError = useWarRoomStore((s) => s.aiError)
  const clearAiError = useWarRoomStore((s) => s.clearAiError)
  const aiConfig = useWarRoomStore((s) => s.aiConfig)
  const loadScenario = useWarRoomStore((s) => s.loadScenario)
  const setTemplateDrawerOpen = useWarRoomStore((s) => s.setTemplateDrawerOpen)
  const setAiSettingsOpen = useWarRoomStore((s) => s.setAiSettingsOpen)

  const hasQuestions = interviewQuestions.length > 0
  const isBusy = isAskingQuestions || isGeneratingModel
  const answeredCount = interviewQuestions.reduce(
    (count, question) => (interviewAnswers[question.id]?.trim() ? count + 1 : count),
    0,
  )

  const handleScenarioKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !isBusy) {
      event.preventDefault()
      void startInterview()
    }
  }

  const isLiveMode = aiConfig.mode === 'live'
  const liveReady = isLiveAiConfigured(aiConfig)

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      {/* Step 1 Card: Describe the Strategic Situation */}
      <section
        aria-labelledby="intake-step1-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 items-center rounded-md bg-slate-900 px-2 text-xs font-semibold tracking-wide text-white dark:bg-slate-100 dark:text-slate-950">
                STEP 1
              </span>
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                AI Strategic Interrogator
              </span>
            </div>
            <h1
              id="intake-step1-heading"
              className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Describe the Strategic Situation
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Summarize your negotiation, standoff, or competitive conflict in plain English. The
              interrogator extracts hidden veto players, true incentives, and BATNA constraints to
              build an interactive game-theory model.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAiSettingsOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900"
            title="Configure Copilot engine (Mock vs. Live LLM)"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                !isLiveMode
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : liveReady
                    ? 'bg-sky-500 dark:bg-sky-400'
                    : 'bg-amber-500 dark:bg-amber-400'
              }`}
            />
            <span>
              {isLiveMode
                ? `Live LLM · ${PROVIDER_LABELS[aiConfig.provider]}`
                : 'Mock Copilot'}
            </span>
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M7.84 1.804A1 1 0 0 1 8.82 1h2.36a1 1 0 0 1 .98.804l.331 1.652a6.993 6.993 0 0 1 1.929 1.115l1.598-.54a1 1 0 0 1 1.186.447l1.18 2.044a1 1 0 0 1-.205 1.251l-1.267 1.113a7.047 7.047 0 0 1 0 2.228l1.267 1.113a1 1 0 0 1 .206 1.25l-1.18 2.045a1 1 0 0 1-1.187.447l-1.598-.54a6.993 6.993 0 0 1-1.929 1.115l-.33 1.652a1 1 0 0 1-.98.804H8.82a1 1 0 0 1-.98-.804l-.331-1.652a6.993 6.993 0 0 1-1.929-1.115l-1.598.54a1 1 0 0 1-1.186-.447l-1.18-2.044a1 1 0 0 1 .205-1.251l1.267-1.114a7.05 7.05 0 0 1 0-2.227L1.821 7.773a1 1 0 0 1-.206-1.25l1.18-2.045a1 1 0 0 1 1.187-.447l1.598.54A6.992 6.992 0 0 1 7.51 3.456l.33-1.652ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {aiError && (
          <div
            role="alert"
            className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <svg
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{aiError}</span>
            </div>
            <button
              type="button"
              onClick={clearAiError}
              aria-label="Dismiss error message"
              className="rounded-md p-1 text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-rose-300 dark:hover:bg-rose-900/60"
            >
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          </div>
        )}

        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="strategic-scenario-input"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Situation brief (2–5 sentences)
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Press Ctrl/⌘ + Enter to interrogate
            </span>
          </div>

          <textarea
            id="strategic-scenario-input"
            rows={4}
            value={rawScenario}
            onChange={(event) => setRawScenario(event.target.value)}
            onKeyDown={handleScenarioKeyDown}
            disabled={isBusy}
            placeholder="Example: Our sole-source supplier just demanded a 35% price hike tied to a 3-year exclusive contract, knowing our factory stops in 14 days without parts..."
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-sky-500 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-950 dark:focus-visible:ring-sky-400/40"
          />

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Starter briefs:
            </span>
            {SAMPLE_INTAKE_PROMPTS.map((sample) => {
              const isSelected = rawScenario.trim() === sample.text.trim()
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setRawScenario(sample.text)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900 ${
                    isSelected
                      ? 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                  }`}
                >
                  {sample.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void startInterview()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-900"
            >
              {isAskingQuestions ? (
                <>
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
                    />
                  </svg>
                  <span>Interrogating Scenario…</span>
                </>
              ) : (
                <span>
                  {hasQuestions ? 'Re-run Strategic Interrogation' : 'Start Strategic Interrogation'}
                </span>
              )}
            </button>

            {hasQuestions && (
              <button
                type="button"
                disabled={isBusy}
                onClick={resetInterview}
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900"
              >
                Reset
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generates 5 diagnostic prompts before structuring payoffs.
          </p>
        </div>
      </section>

      {/* Step 2 Card: Targeted Follow-Up Interrogation */}
      {hasQuestions && (
        <section
          aria-labelledby="intake-step2-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-md bg-sky-700 px-2 text-xs font-semibold tracking-wide text-white dark:bg-sky-400 dark:text-slate-950">
                  STEP 2
                </span>
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Strategic Elicitation
                </span>
              </div>
              <h2
                id="intake-step2-heading"
                className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
              >
                Sharpen Hidden Incentives &amp; Constraints
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              <span>
                {answeredCount} of {interviewQuestions.length} answered
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {interviewQuestions.map((question, index) => {
              const inputId = `interview-question-${question.id}`
              const hintId = `interview-hint-${question.id}`
              const dimensionText =
                DIMENSION_LABELS[question.dimension] ?? question.dimensionLabel

              return (
                <div
                  key={question.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-semibold text-white dark:bg-slate-800 dark:text-slate-100"
                    >
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                          {dimensionText}
                        </span>
                      </div>

                      <label
                        htmlFor={inputId}
                        className="block text-sm font-medium leading-snug text-slate-900 dark:text-slate-100"
                      >
                        {question.prompt}
                      </label>

                      <p
                        id={hintId}
                        className="text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                      >
                        {question.hint}
                      </p>

                      <textarea
                        id={inputId}
                        aria-describedby={hintId}
                        rows={2}
                        disabled={isBusy}
                        value={interviewAnswers[question.id] ?? ''}
                        onChange={(event) => setInterviewAnswer(question.id, event.target.value)}
                        placeholder={question.placeholder}
                        className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus-visible:ring-sky-400/40"
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Unanswered fields are gracefully inferred from your brief and can be refined in the
              War Room.
            </p>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void generateModelFromInterview()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-slate-900"
            >
              {isGeneratingModel ? (
                <>
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
                    />
                  </svg>
                  <span>Building Strategic Model…</span>
                </>
              ) : (
                <span>Generate Strategic Model &rarr;</span>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Quick-Start Executive Scenarios */}
      <section aria-labelledby="quick-start-scenarios-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="quick-start-scenarios-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Quick-Start Executive Scenarios
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Jump directly into pre-modeled boardroom, M&amp;A, and geopolitical standoffs with
              sensitivity levers and veto players.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTemplateDrawerOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-950"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4 text-slate-500 dark:text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M2 4.5A2.5 2.5 0 0 1 4.5 2h11A2.5 2.5 0 0 1 18 4.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 2 15.5v-11ZM4.5 3.5a1 1 0 0 0-1 1v2h13v-2a1 1 0 0 0-1-1h-11Zm12 4.5h-13v7.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8Z" />
            </svg>
            <span>Classic Sandbox Drawer</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {EXECUTIVE_SCENARIOS.map((scenario) => (
            <article
              key={scenario.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300">
                    {scenario.archetypeLabel}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {scenario.rowStrategies.length}&times;{scenario.colStrategies.length}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {scenario.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {scenario.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500"
                  />
                  {scenario.vetoPlayers.length}{' '}
                  {scenario.vetoPlayers.length === 1 ? 'veto player' : 'veto players'}
                </span>

                <button
                  type="button"
                  onClick={() => loadScenario(scenario.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-900"
                >
                  <span>Open in War Room &rarr;</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
