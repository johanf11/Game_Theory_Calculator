import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'

interface QuickTemplate {
  id: string
  tag: string
  label: string
  proposal: string
}

export function RedTeamPanel() {
  const effectiveModel = useWarRoomStore((s) => s.effectiveModel)
  const solverResult = useWarRoomStore((s) => s.solverResult)
  const redTeamHistory = useWarRoomStore((s) => s.redTeamHistory)
  const isRedTeaming = useWarRoomStore((s) => s.isRedTeaming)
  const submitRedTeamProposal = useWarRoomStore((s) => s.submitRedTeamProposal)
  const clearRedTeamHistory = useWarRoomStore((s) => s.clearRedTeamHistory)
  const aiConfig = useWarRoomStore((s) => s.aiConfig)
  const aiError = useWarRoomStore((s) => s.aiError)

  const [proposalDraft, setProposalDraft] = useState('')

  const colPlayerName = effectiveModel.colPlayer.name.trim() || 'Counterpart'
  const rowStrategies = effectiveModel.rowStrategies

  const opponentIncentives = useMemo(
    () =>
      effectiveModel.incentives
        .filter((inc) => inc.player === 'col')
        .sort((a, b) => (a.weight === 'primary' && b.weight !== 'primary' ? -1 : 1)),
    [effectiveModel.incentives],
  )

  const opponentVetoPlayers = useMemo(
    () =>
      effectiveModel.vetoPlayers.filter(
        (vp) => vp.alignedWith === 'col' || vp.alignedWith === 'external',
      ),
    [effectiveModel.vetoPlayers],
  )

  const quickTemplates = useMemo<QuickTemplate[]>(() => {
    const first = rowStrategies[0]?.label || 'Hold Firm'
    const second =
      rowStrategies[1]?.label ||
      solverResult.robustness?.recommendedRowLabel ||
      'Phased Conditional Offer'
    const fallbackLast =
      rowStrategies[rowStrategies.length - 1]?.label || 'Structured Compromise'
    const recommended = solverResult.robustness?.recommendedRowLabel || second
    const firstLever = effectiveModel.levers[0]

    return [
      {
        id: 'hold-firm',
        tag: 'Hard Line',
        label: `Hold firm: "${first}"`,
        proposal: `We are committing to "${first}" unless ${colPlayerName} drops the aggressive demand by end of week. We will not absorb unilateral downside risk.`,
      },
      {
        id: 'phased-milestone',
        tag: 'Conditional',
        label: `Phased offer: "${recommended}"`,
        proposal: firstLever
          ? `We propose "${recommended}": ${firstLever.action} Any long-term commitment is strictly conditional on verified milestone delivery.`
          : `We propose a phased conditional path around "${recommended}" with reciprocal milestones, objective benchmarks, and verifiable step-in protections.`,
      },
      {
        id: 'ultimatum-test',
        tag: 'Ultimatum',
        label: `Take-it-or-leave-it vs. "${fallbackLast}"`,
        proposal: `Take-it-or-leave-it final offer: accept our capped framework today or we immediately trigger our walk-away alternative instead of settling for "${fallbackLast}".`,
      },
    ]
  }, [
    colPlayerName,
    effectiveModel.levers,
    rowStrategies,
    solverResult.robustness?.recommendedRowLabel,
  ])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = proposalDraft.trim()
    if (!trimmed || isRedTeaming) return
    setProposalDraft('')
    await submitRedTeamProposal(trimmed)
  }

  const handleQuickTest = async (proposal: string) => {
    if (isRedTeaming) return
    await submitRedTeamProposal(proposal)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      const trimmed = proposalDraft.trim()
      if (!trimmed || isRedTeaming) return
      setProposalDraft('')
      void submitRedTeamProposal(trimmed)
    }
  }

  const modeLabel =
    aiConfig.mode === 'live'
      ? aiConfig.provider === 'custom-backend'
        ? 'Live Custom API'
        : `Live ${aiConfig.provider.toUpperCase()}`
      : 'Strategic Simulator'

  return (
    <div className="space-y-4">
      {/* Opponent Briefing Header */}
      <section
        aria-labelledby="red-team-briefing-heading"
        className="rounded-xl border border-rose-200/90 bg-rose-50/50 p-4 dark:border-rose-900/70 dark:bg-rose-950/25"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-rose-700 uppercase dark:text-rose-300">
              Adversarial Counterpart Persona
            </p>
            <h3
              id="red-team-briefing-heading"
              className="mt-0.5 text-base font-bold text-slate-950 dark:text-slate-50"
            >
              {colPlayerName}
            </h3>
            {effectiveModel.colPlayer.role && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {effectiveModel.colPlayer.role}
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-300/80 bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-900 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                aiConfig.mode === 'live' ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            {modeLabel}
          </span>
        </div>

        {/* Opponent BATNA */}
        {effectiveModel.colPlayer.batna && (
          <div className="mt-3 rounded-lg border border-rose-200/70 bg-white/90 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-slate-900/80">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Counterpart BATNA:{' '}
            </span>
            <span className="text-slate-700 dark:text-slate-300">
              {effectiveModel.colPlayer.batna}
            </span>
          </div>
        )}

        {/* Opponent Top Incentives & Aligned Veto Players */}
        {(opponentIncentives.length > 0 || opponentVetoPlayers.length > 0) && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {opponentIncentives.length > 0 && (
              <div className="rounded-lg border border-slate-200/90 bg-white/85 p-2.5 dark:border-slate-800 dark:bg-slate-900/75">
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Counterpart Drivers
                </p>
                <ul className="mt-1.5 space-y-1">
                  {opponentIncentives.slice(0, 3).map((inc) => (
                    <li
                      key={inc.id}
                      className="flex items-start gap-1.5 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500 dark:bg-rose-400"
                      />
                      <span>
                        <strong className="font-semibold">{inc.label}</strong>
                        {inc.nonMonetary && (
                          <span className="ml-1 rounded bg-amber-100 px-1 py-0.25 text-[10px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                            Non-monetary
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {opponentVetoPlayers.length > 0 && (
              <div className="rounded-lg border border-slate-200/90 bg-white/85 p-2.5 dark:border-slate-800 dark:bg-slate-900/75">
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Aligned &amp; External Veto Players
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {opponentVetoPlayers.slice(0, 3).map((vp) => (
                    <li key={vp.id} className="text-xs text-slate-800 dark:text-slate-200">
                      <div className="flex flex-wrap items-center gap-1">
                        <strong className="font-semibold">{vp.name}</strong>
                        <span className="rounded border border-slate-200 bg-slate-100 px-1 py-0.25 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {vp.alignedWith === 'col' ? 'Counterpart' : 'External'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        Red line: {vp.redLine}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Quick-Test Proposal Templates */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">
          Quick Stress-Test Moves
        </p>
        <div className="grid grid-cols-1 gap-2">
          {quickTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              disabled={isRedTeaming}
              onClick={() => void handleQuickTest(tpl.proposal)}
              className="group flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-rose-300 hover:bg-rose-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-800 dark:hover:bg-rose-950/25"
            >
              <div className="min-w-0">
                <span className="inline-flex items-center rounded border border-slate-200 bg-slate-100 px-1.5 py-0.25 text-[10px] font-bold tracking-wide text-slate-700 uppercase group-hover:border-rose-300 group-hover:bg-rose-100 group-hover:text-rose-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:border-rose-800 dark:group-hover:bg-rose-950 dark:group-hover:text-rose-200">
                  {tpl.tag}
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {tpl.label}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="mt-1 shrink-0 text-xs font-semibold text-rose-600 group-hover:translate-x-0.5 dark:text-rose-400"
              >
                Test →
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Proposal Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2">
        <label
          htmlFor="red-team-proposal-input"
          className="block text-[11px] font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400"
        >
          Draft Your Opening Offer or Counter-Proposal
        </label>
        <textarea
          id="red-team-proposal-input"
          rows={3}
          value={proposalDraft}
          onChange={(event) => setProposalDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isRedTeaming}
          placeholder={`Write the exact message or terms you plan to put in front of ${colPlayerName}…`}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {aiError && (
          <p
            role="alert"
            className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {aiError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Press Ctrl/⌘ + Enter to submit
          </span>
          <div className="flex items-center gap-2">
            {redTeamHistory.length > 0 && (
              <button
                type="button"
                onClick={clearRedTeamHistory}
                disabled={isRedTeaming}
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Clear Thread
              </button>
            )}
            <button
              type="submit"
              disabled={isRedTeaming || !proposalDraft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-500 dark:text-slate-950 dark:hover:bg-rose-400 dark:focus-visible:ring-offset-slate-900"
            >
              {isRedTeaming ? 'Simulating Pushback…' : 'Stress-Test Proposal'}
            </button>
          </div>
        </div>
      </form>

      {/* Red-Team Message Thread */}
      <section aria-label="Red-team sparring transcript" className="space-y-3">
        {redTeamHistory.length === 0 && !isRedTeaming ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-950/40">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              No proposals stress-tested yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Select a quick move above or draft your own offer to see how{' '}
              {colPlayerName} will attack weak commitments and exploit leverage gaps.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {redTeamHistory.map((msg) =>
              msg.role === 'operator' ? (
                <article
                  key={msg.id}
                  className="ml-6 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900/70 dark:bg-indigo-950/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wide text-indigo-800 uppercase dark:text-indigo-300">
                      Your Proposal
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-900 dark:text-slate-100">
                    {msg.content}
                  </p>
                </article>
              ) : (
                <article
                  key={msg.id}
                  className="rounded-xl border border-rose-200 bg-white p-4 shadow-2xs dark:border-rose-900/70 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-rose-100 pb-2 dark:border-rose-950">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-rose-700 uppercase dark:text-rose-300">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400"
                      />
                      {colPlayerName} — Red-Team Pushback
                    </span>
                  </div>

                  {/* In-character pushback */}
                  <blockquote className="mt-2.5 border-l-2 border-rose-400 pl-3 text-xs leading-relaxed text-slate-900 italic dark:border-rose-600 dark:text-slate-100">
                    {msg.content}
                  </blockquote>

                  {/* Exposed Blind Spots */}
                  {msg.exposedWeaknesses && msg.exposedWeaknesses.length > 0 && (
                    <div className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
                      <h4 className="text-[11px] font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                        Exposed Blind Spots
                      </h4>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                        {msg.exposedWeaknesses.map((weakness, index) => (
                          <li key={`${msg.id}-w-${index}`}>{weakness}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Likely Counter-Move */}
                  {msg.counterMove && (
                    <div className="mt-2.5 rounded-lg border border-rose-200/80 bg-rose-50/60 p-3 dark:border-rose-900/70 dark:bg-rose-950/30">
                      <h4 className="text-[11px] font-bold tracking-wide text-rose-900 uppercase dark:text-rose-300">
                        Likely Counter-Move
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-rose-950 dark:text-rose-100">
                        {msg.counterMove}
                      </p>
                    </div>
                  )}

                  {/* Recommended Counter-Framing */}
                  {msg.recommendedCounter && (
                    <div className="mt-2.5 rounded-lg border border-emerald-200/80 bg-emerald-50/65 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
                      <h4 className="text-[11px] font-bold tracking-wide text-emerald-900 uppercase dark:text-emerald-300">
                        Recommended Counter-Framing
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                        {msg.recommendedCounter}
                      </p>
                    </div>
                  )}
                </article>
              ),
            )}

            {isRedTeaming && (
              <div
                aria-live="polite"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 animate-pulse rounded-full bg-rose-500"
                />
                {colPlayerName} is analyzing your proposal for cheap talk and leverage
                gaps…
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
