import { describe, expect, it } from 'vitest'
import { createDefaultGame, GAME_PRESETS, getPresetById } from '../../data/presets.ts'
import {
  clampDimension,
  gameReducer,
  MAX_STRATEGIES,
  MIN_STRATEGIES,
} from '../gameReducer.ts'

describe('gameReducer', () => {
  describe('player and strategy renaming', () => {
    it('updates row and column player names immutably', () => {
      const initial = createDefaultGame()
      const afterRow = gameReducer(initial, {
        type: 'SET_PLAYER_NAME',
        player: 'row',
        name: 'Alice',
      })
      const afterCol = gameReducer(afterRow, {
        type: 'SET_PLAYER_NAME',
        player: 'col',
        name: 'Bob',
      })

      expect(afterCol.rowPlayer.name).toBe('Alice')
      expect(afterCol.colPlayer.name).toBe('Bob')
      expect(initial.rowPlayer.name).toBe('Player 1')
      expect(initial.colPlayer.name).toBe('Player 2')
    })

    it('updates row and column strategy labels and ignores out-of-bounds indices', () => {
      const initial = createDefaultGame()
      const updated = gameReducer(
        gameReducer(initial, {
          type: 'SET_STRATEGY_LABEL',
          player: 'row',
          index: 0,
          label: 'Silent',
        }),
        {
          type: 'SET_STRATEGY_LABEL',
          player: 'col',
          index: 1,
          label: 'Confess',
        },
      )

      expect(updated.rowStrategies[0].label).toBe('Silent')
      expect(updated.colStrategies[1].label).toBe('Confess')
      expect(initial.rowStrategies[0].label).toBe('Cooperate')

      expect(
        gameReducer(updated, {
          type: 'SET_STRATEGY_LABEL',
          player: 'row',
          index: 5,
          label: 'Ignored',
        }),
      ).toBe(updated)
      expect(
        gameReducer(updated, {
          type: 'SET_STRATEGY_LABEL',
          player: 'col',
          index: -1,
          label: 'Ignored',
        }),
      ).toBe(updated)
    })
  })

  describe('payoff updates', () => {
    it('updates row and column payoffs including negative and decimal values', () => {
      const initial = createDefaultGame()
      const s1 = gameReducer(initial, {
        type: 'SET_PAYOFF',
        row: 0,
        col: 1,
        player: 'row',
        value: -4.5,
      })
      const s2 = gameReducer(s1, {
        type: 'SET_PAYOFF',
        row: 1,
        col: 0,
        player: 'col',
        value: 7.25,
      })

      expect(s2.payoffs[0][1].rowPayoff).toBe(-4.5)
      expect(s2.payoffs[0][1].colPayoff).toBe(initial.payoffs[0][1].colPayoff)
      expect(s2.payoffs[1][0].colPayoff).toBe(7.25)
      expect(initial.payoffs[0][1].rowPayoff).toBe(-3)
    })

    it('normalizes -0 to 0 and ignores non-finite or out-of-bounds payoff updates', () => {
      const initial = createDefaultGame()
      const zeroed = gameReducer(initial, {
        type: 'SET_PAYOFF',
        row: 0,
        col: 0,
        player: 'row',
        value: -0,
      })
      expect(Object.is(zeroed.payoffs[0][0].rowPayoff, 0)).toBe(true)

      expect(
        gameReducer(initial, {
          type: 'SET_PAYOFF',
          row: 0,
          col: 0,
          player: 'row',
          value: Number.NaN,
        }),
      ).toBe(initial)
      expect(
        gameReducer(initial, {
          type: 'SET_PAYOFF',
          row: 0,
          col: 0,
          player: 'col',
          value: Number.POSITIVE_INFINITY,
        }),
      ).toBe(initial)
      expect(
        gameReducer(initial, {
          type: 'SET_PAYOFF',
          row: 2,
          col: 0,
          player: 'row',
          value: 10,
        }),
      ).toBe(initial)
    })
  })

  describe('dimension resizing and bounds clamping', () => {
    it('clamps dimensions strictly between MIN_STRATEGIES (2) and MAX_STRATEGIES (5)', () => {
      expect(clampDimension(0)).toBe(MIN_STRATEGIES)
      expect(clampDimension(1)).toBe(MIN_STRATEGIES)
      expect(clampDimension(-10)).toBe(MIN_STRATEGIES)
      expect(clampDimension(Number.NaN)).toBe(MIN_STRATEGIES)
      expect(clampDimension(3)).toBe(3)
      expect(clampDimension(5)).toBe(MAX_STRATEGIES)
      expect(clampDimension(9)).toBe(MAX_STRATEGIES)
    })

    it('resizes from 2x2 to 5x5 while preserving existing payoffs and zero-filling new cells', () => {
      const initial = createDefaultGame()
      const expanded = gameReducer(initial, {
        type: 'SET_DIMENSIONS',
        rows: 5,
        cols: 5,
      })

      expect(expanded.rowStrategies).toHaveLength(5)
      expect(expanded.colStrategies).toHaveLength(5)
      expect(expanded.payoffs).toHaveLength(5)
      for (const row of expanded.payoffs) {
        expect(row).toHaveLength(5)
      }

      // Preserved original 2x2 cells
      expect(expanded.payoffs[0][0]).toEqual(initial.payoffs[0][0])
      expect(expanded.payoffs[0][1]).toEqual(initial.payoffs[0][1])
      expect(expanded.payoffs[1][0]).toEqual(initial.payoffs[1][0])
      expect(expanded.payoffs[1][1]).toEqual(initial.payoffs[1][1])

      // Newly initialized cells
      expect(expanded.payoffs[0][2]).toEqual({ rowPayoff: 0, colPayoff: 0 })
      expect(expanded.payoffs[4][4]).toEqual({ rowPayoff: 0, colPayoff: 0 })

      // Clamped above 5
      const overClamped = gameReducer(expanded, {
        type: 'SET_DIMENSIONS',
        rows: 10,
        cols: 8,
      })
      expect(overClamped).toBe(expanded)

      // Shrinking back preserves remaining cells and clamps below 2
      const shrunk = gameReducer(expanded, {
        type: 'SET_DIMENSIONS',
        rows: 1,
        cols: 3,
      })
      expect(shrunk.rowStrategies).toHaveLength(2)
      expect(shrunk.colStrategies).toHaveLength(3)
      expect(shrunk.payoffs[1][1]).toEqual(initial.payoffs[1][1])
      expect(shrunk.payoffs[1][2]).toEqual({ rowPayoff: 0, colPayoff: 0 })
    })

    it('adds and removes rows and columns within [2, 5] and supports index removal', () => {
      let state = createDefaultGame()

      // Cannot remove below 2
      expect(gameReducer(state, { type: 'REMOVE_ROW' })).toBe(state)
      expect(gameReducer(state, { type: 'REMOVE_COL' })).toBe(state)

      // Add up to 5 rows and 5 cols
      state = gameReducer(state, { type: 'ADD_ROW', label: 'Row C' })
      state = gameReducer(state, { type: 'ADD_ROW' })
      state = gameReducer(state, { type: 'ADD_ROW' })
      expect(state.rowStrategies).toHaveLength(5)
      expect(state.rowStrategies[2].label).toBe('Row C')
      // Clamped at 5
      expect(gameReducer(state, { type: 'ADD_ROW' })).toBe(state)

      state = gameReducer(state, { type: 'ADD_COL', label: 'Col C' })
      state = gameReducer(state, { type: 'ADD_COL' })
      state = gameReducer(state, { type: 'ADD_COL' })
      expect(state.colStrategies).toHaveLength(5)
      expect(state.colStrategies[2].label).toBe('Col C')
      expect(gameReducer(state, { type: 'ADD_COL' })).toBe(state)

      // Mark a specific cell to verify index deletion shifts accurately
      state = gameReducer(state, {
        type: 'SET_PAYOFF',
        row: 2,
        col: 2,
        player: 'row',
        value: 42,
      })

      // Remove row 1 and col 1
      const afterRemoveRow = gameReducer(state, { type: 'REMOVE_ROW', index: 1 })
      expect(afterRemoveRow.rowStrategies).toHaveLength(4)
      expect(afterRemoveRow.payoffs[1][2].rowPayoff).toBe(42)

      const afterRemoveCol = gameReducer(afterRemoveRow, { type: 'REMOVE_COL', index: 1 })
      expect(afterRemoveCol.colStrategies).toHaveLength(4)
      expect(afterRemoveCol.payoffs[1][1].rowPayoff).toBe(42)

      // Adding a new row after removing middle index must produce unique strategy IDs
      const afterReAdd = gameReducer(afterRemoveCol, { type: 'ADD_ROW' })
      const rowIds = afterReAdd.rowStrategies.map((s) => s.id)
      expect(new Set(rowIds).size).toBe(rowIds.length)
    })
  })

  describe('preset loading and immutability', () => {
    it('loads presets via deep clone so edits never mutate GAME_PRESETS', () => {
      const rpsPreset = getPresetById('rock-paper-scissors')
      expect(rpsPreset).toBeDefined()
      if (!rpsPreset) return

      const snapshot = structuredClone(GAME_PRESETS)

      let state = gameReducer(createDefaultGame(), {
        type: 'LOAD_GAME',
        game: rpsPreset.game,
      })

      expect(state.rowStrategies).toHaveLength(3)
      expect(state.colStrategies).toHaveLength(3)
      expect(state.payoffs[0][2]).toEqual({ rowPayoff: 1, colPayoff: -1 })

      // Mutate loaded state through reducer actions
      state = gameReducer(state, {
        type: 'SET_PAYOFF',
        row: 0,
        col: 0,
        player: 'row',
        value: 99,
      })
      state = gameReducer(state, {
        type: 'SET_PLAYER_NAME',
        player: 'row',
        name: 'Modified Player',
      })
      state = gameReducer(state, {
        type: 'SET_STRATEGY_LABEL',
        player: 'col',
        index: 0,
        label: 'Boulder',
      })

      expect(state.payoffs[0][0].rowPayoff).toBe(99)
      expect(GAME_PRESETS).toEqual(snapshot)
    })

    it('resets back to the default 2x2 game cleanly', () => {
      const expanded = gameReducer(createDefaultGame(), {
        type: 'SET_DIMENSIONS',
        rows: 4,
        cols: 4,
      })
      const modified = gameReducer(expanded, {
        type: 'SET_PAYOFF',
        row: 0,
        col: 0,
        player: 'row',
        value: 123,
      })

      const reset = gameReducer(modified, { type: 'RESET_GAME' })
      expect(reset).toEqual(createDefaultGame())
    })
  })
})
