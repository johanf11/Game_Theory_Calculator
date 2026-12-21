---
name: game-theory-calculator
description: Conventions, commands, and PRD v2 architecture for the AI Strategic Negotiation & Game Theory Copilot (React + TypeScript + Vite + Tailwind CSS + Zustand + Vitest).
---

# AI Strategic Negotiation & Game Theory Copilot — Project Guide

## Tech Stack

- **Framework**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, class-based dark/light theme via `@custom-variant dark`) — target WCAG 2.1 AA contrast and full keyboard navigation
- **State Management**: Zustand (`src/state/useWarRoomStore.ts`)
- **Solver Engine**: Pure TypeScript deterministic solver (`src/solver/`)
- **AI Layer**: Plug-and-play LLM service (`src/services/aiStrategist.ts`) with zero-key mock fallback + live OpenAI/Anthropic/Gemini support
- **Testing & Linting**: Vitest (`npm test`) and Oxlint (`npm run lint`)

## Verification Commands

Run from the repository root:

```bash
npm run typecheck   # tsc -b
npm run lint        # oxlint
npm test            # vitest run
npm run build       # tsc -b && vite build
npm run dev         # Vite dev server on http://localhost:5173
```

## Architecture (PRD v2)

```text
src/
  types/strategy.ts            # Core GameModel, VetoPlayer, Incentive, PayoffRange, Lever, SolverResult types
  types/learning.ts            # YaleGameDrill, LearningCategory, FactorId, DrillAttempt types
  solver/                      # psne.ts, dominance.ts, msne.ts, pareto.ts, robustness.ts, extensiveForm.ts, index.ts
  services/                    # mockScenarios.ts (Vendor Lock-In, M&A, Ceasefire + classics), aiStrategist.ts
  data/                        # yaleGameLibrary.ts (24 Yale ECON 159 drills across 7 categories)
  state/                       # useWarRoomStore.ts (Zustand + localStorage saved deals & mastery)
  utils/                       # export.ts (Markdown Executive Brief, CSV, JSON import/export, #model= URL sharing)
  components/                  # IntakeInterrogator, WarRoomDashboard, MatrixEditor, GameTreeView, LeveragePlaybook, RedTeamPanel, GuidedLearningArena, SaveScenarioButton, ExportMenu, TemplateDrawer, AiSettingsModal
  App.tsx                      # Executive war-room shell, stage nav, dark/light theme toggle
```

## Acceptance Criteria

- Works end-to-end out of the box in Mock AI mode without an API key, with a clear UI toggle for live LLM API keys.
- Instant deterministic recalculation (`< 50ms` for 5×5 matrices) on payoff edits and sensitivity slider drags.
- Unit tests cover Prisoner's Dilemma, Matching Pennies, Battle of the Sexes, Chicken/Brinkmanship, Pascal's Wager, minimax downside protection, slider tipping points, mock AI intake, and Red-Team simulation.
- Zero TypeScript or Oxlint errors before committing.
