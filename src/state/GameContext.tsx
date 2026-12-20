import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import {
  cloneMatrixGame,
  createDefaultGame,
  createPresetGame,
  GAME_PRESETS,
} from '../data/presets.ts'
import type { MatrixGame } from '../types/game.ts'
import { gameReducer, type GameAction } from './gameReducer.ts'

export interface GameContextValue {
  game: MatrixGame
  dispatch: Dispatch<GameAction>
  activePresetId: string | null
  loadPreset: (presetId: string) => void
  resetGame: () => void
  /** Increments on structural changes or full game loads so editors can reset drafts */
  syncVersion: number
}

interface InternalGameState {
  game: MatrixGame
  syncVersion: number
}

const STRUCTURAL_ACTIONS = new Set<GameAction['type']>([
  'LOAD_GAME',
  'RESET_GAME',
  'SET_DIMENSIONS',
  'ADD_ROW',
  'REMOVE_ROW',
  'ADD_COL',
  'REMOVE_COL',
])

function internalReducer(state: InternalGameState, action: GameAction): InternalGameState {
  const nextGame = gameReducer(state.game, action)
  if (STRUCTURAL_ACTIONS.has(action.type)) {
    return {
      game: nextGame,
      syncVersion: state.syncVersion + 1,
    }
  }
  if (nextGame === state.game) {
    return state
  }
  return {
    game: nextGame,
    syncVersion: state.syncVersion,
  }
}

function areGamesEqual(a: MatrixGame, b: MatrixGame): boolean {
  if (
    a.rowPlayer.name !== b.rowPlayer.name ||
    a.colPlayer.name !== b.colPlayer.name ||
    a.rowStrategies.length !== b.rowStrategies.length ||
    a.colStrategies.length !== b.colStrategies.length
  ) {
    return false
  }

  for (let r = 0; r < a.rowStrategies.length; r += 1) {
    if (a.rowStrategies[r].label !== b.rowStrategies[r].label) {
      return false
    }
  }

  for (let c = 0; c < a.colStrategies.length; c += 1) {
    if (a.colStrategies[c].label !== b.colStrategies[c].label) {
      return false
    }
  }

  for (let r = 0; r < a.rowStrategies.length; r += 1) {
    for (let c = 0; c < a.colStrategies.length; c += 1) {
      const cellA = a.payoffs[r]?.[c]
      const cellB = b.payoffs[r]?.[c]
      if (!cellA || !cellB) {
        return false
      }
      if (cellA.rowPayoff !== cellB.rowPayoff || cellA.colPayoff !== cellB.colPayoff) {
        return false
      }
    }
  }

  return true
}

function findMatchingPresetId(game: MatrixGame): string | null {
  for (const preset of GAME_PRESETS) {
    if (areGamesEqual(game, preset.game)) {
      return preset.id
    }
  }
  return null
}

const GameContext = createContext<GameContextValue | null>(null)

export interface GameProviderProps {
  children: ReactNode
  initialGame?: MatrixGame
}

export function GameProvider({ children, initialGame }: GameProviderProps) {
  const [state, rawDispatch] = useReducer(
    internalReducer,
    initialGame,
    (provided): InternalGameState => ({
      game: provided ? cloneMatrixGame(provided) : createDefaultGame(),
      syncVersion: 0,
    }),
  )

  const loadPreset = useCallback((presetId: string) => {
    const presetGame = createPresetGame(presetId)
    if (presetGame) {
      rawDispatch({ type: 'LOAD_GAME', game: presetGame })
    }
  }, [])

  const resetGame = useCallback(() => {
    rawDispatch({ type: 'RESET_GAME' })
  }, [])

  const activePresetId = useMemo(() => findMatchingPresetId(state.game), [state.game])

  const value = useMemo<GameContextValue>(
    () => ({
      game: state.game,
      dispatch: rawDispatch,
      activePresetId,
      loadPreset,
      resetGame,
      syncVersion: state.syncVersion,
    }),
    [state.game, state.syncVersion, activePresetId, loadPreset, resetGame],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useGame(): GameContextValue {
  const context = useContext(GameContext)
  if (!context) {
    throw new Error('useGame must be used within a GameProvider')
  }
  return context
}
