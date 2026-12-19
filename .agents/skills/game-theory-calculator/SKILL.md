---
name: game-theory-calculator
description: Conventions, commands, and PRD architecture for the Interactive Game Theory Calculator (React + TypeScript + Vite + Tailwind CSS + Vitest).
---

# Interactive Game Theory Calculator — Project Guide

## Tech Stack

- **Framework**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) — target WCAG 2.1 AA contrast and full keyboard navigation
- **State Management**: React Context/`useReducer` (or Zustand if added)
- **Testing**: Vitest (`npm test`)
- **Linting**: Oxlint (`npm run lint`)

## Verification Commands

Run from the repository root:

```bash
npm run typecheck   # tsc -b
npm run lint        # oxlint
npm test            # vitest run
npm run build       # tsc -b && vite build
npm run dev         # Vite dev server on http://localhost:5173
```

## Planned Architecture (PRD)

```text
src/
  types/game.ts                  # Player, Strategy, PayoffCell, MatrixGame, SolverResult
  solver/
    psne.ts                      # Pure Strategy Nash Equilibrium & best-response flags
    dominance.ts                 # Strict & weak dominance + iterated elimination steps
    msne.ts                      # 2x2 Mixed Strategy Nash Equilibrium & expected utility
    pareto.ts                    # Pareto efficiency analysis
    index.ts                     # Unified solveGame(game) entrypoint
    __tests__/solver.test.ts     # Classic game suites (Prisoner's Dilemma, Matching Pennies, Battle of the Sexes)
  components/
    MatrixEditor.tsx             # Dynamic n x m payoff matrix editor (default 2x2, up to 5x5)
    PresetSelector.tsx           # Quick-load classic games
    SolutionPanel.tsx            # Step-by-step breakdown panel
    ExportMenu.tsx               # Export to JSON, CSV, or Markdown
  utils/export.ts                # Serializers for JSON, CSV, and Markdown
```

## Acceptance Criteria

- Instant recalculation (`< 50ms`) for matrices up to `5x5`.
- Unit tests cover Prisoner's Dilemma (dominant strategies, unique PSNE, Pareto-inferior outcome), Matching Pennies (0 PSNE, 50/50 MSNE, expected payoff 0), and Battle of the Sexes (both PSNEs + MSNE).
- Zero TypeScript or Oxlint errors before committing.
