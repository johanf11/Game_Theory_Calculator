import { GAME_PRESETS, type GamePreset } from '../data/presets.ts'
import { useGame } from '../state/GameContext.tsx'

export interface PresetSelectorProps {
  presets?: readonly GamePreset[]
  className?: string
}

export function PresetSelector({
  presets = GAME_PRESETS,
  className = '',
}: PresetSelectorProps) {
  const { activePresetId, dispatch } = useGame()

  return (
    <section
      aria-labelledby="preset-selector-heading"
      className={`rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="preset-selector-heading"
            className="text-sm font-semibold tracking-wide text-slate-900 uppercase"
          >
            Classic Game Presets
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Load a textbook normal-form game or customize the matrix directly below.
          </p>
        </div>

        {activePresetId === null && (
          <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            Custom matrix
          </span>
        )}
      </div>

      <div
        role="group"
        aria-label="Classic normal-form game presets"
        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id
          const rows = preset.game.rowStrategies.length
          const cols = preset.game.colStrategies.length

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => dispatch({ type: 'LOAD_GAME', game: preset.game })}
              className={`group flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isActive
                  ? 'border-blue-800 bg-blue-800 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-blue-400 hover:bg-blue-50/60'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold leading-snug">{preset.name}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums ${
                    isActive
                      ? 'bg-blue-950/60 text-blue-100'
                      : 'bg-slate-200 text-slate-800 group-hover:bg-blue-100 group-hover:text-blue-900'
                  }`}
                >
                  {rows}×{cols}
                </span>
              </div>
              <span
                className={`mt-1 line-clamp-2 text-xs leading-relaxed ${
                  isActive ? 'text-blue-100' : 'text-slate-600'
                }`}
              >
                {preset.description}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
