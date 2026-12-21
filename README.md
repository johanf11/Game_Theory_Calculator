# AI Strategic Negotiation & Game Theory Copilot

An interactive strategic decision war-room for CEOs, negotiators, and high-stakes operators—combining an AI-guided Strategic Interrogator, deterministic game-theory solver, real-time sensitivity sliders, mechanism-design playbook, adversarial Red-Team simulator, and a collapsible classic game templates drawer.

## Tech Stack

- **Frontend**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, dark/light executive theme, WCAG 2.1 AA)
- **State Management**: Zustand (`src/state/useWarRoomStore.ts`)
- **Solver Engine**: Pure TypeScript deterministic solver in `src/solver/` (PSNE, strict/weak dominance, 2×2 MSNE, Pareto frontier, minimax/downside protection, slider sensitivity sweeps & tipping points, structural trap detector)
- **AI Layer**: Plug-and-play `src/services/aiStrategist.ts` with instant built-in Mock Copilot fallback (works with zero API key) + optional OpenAI / Anthropic / Gemini key via UI Settings or `.env`
- **Testing & Linting**: Vitest & Oxlint

## Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server (default http://localhost:5173)
npm run build      # Typecheck (tsc -b) and production build
npm run typecheck  # TypeScript check only
npm test           # Run Vitest unit tests once
npm run test:watch # Run Vitest in watch mode
npm run lint       # Run Oxlint
npm run preview    # Preview production build
```

## Architecture

```text
src/
  types/strategy.ts                 # Player, VetoPlayer, Incentive, PayoffRange, GameModel, Lever, SolverResult
  types/learning.ts                 # YaleGameDrill, LearningCategory, FactorId, DrillAttempt
  solver/
    psne.ts                         # Pure Strategy Nash Equilibrium & best-response analysis
    dominance.ts                    # Strict & weak dominance + iterated elimination
    msne.ts                         # 2x2 Mixed Strategy Nash Equilibrium & indifference equations
    pareto.ts                       # Pareto optimality & mutual-gain analysis
    robustness.ts                   # Minimax downside protection, slider overrides, tipping-point sweep, trap detector
    extensiveForm.ts                # 2-stage backward induction (SPE), first-mover advantage, threat credibility & commitment pruning
    index.ts                        # Unified solveGame(model, sliderOverrides?) & solveExtensiveForm entrypoint
  services/
    mockScenarios.ts                # Vendor Lock-In, Hostile M&A, Geopolitical Ceasefire + 6 classic templates
    aiStrategist.ts                 # 5-dimension intake interrogator, JSON GameModel generator, Red-Team simulator
  data/
    yaleGameLibrary.ts              # 24 Yale ECON 159 drills across 7 categories with War Room transfer models
  state/
    useWarRoomStore.ts              # Zustand store for intake, model, sliders, solver results, Red Team & learning mastery
  components/
    IntakeInterrogator.tsx          # Stage 1: AI Guided Intake wizard + 1-click executive scenarios
    WarRoomDashboard.tsx            # Stage 2–3: Split-screen war-room, stakeholder brief, sliders & tabs
    MatrixEditor.tsx                # Editable payoff matrix with confidence indicators, slider deltas & highlights
    GameTreeView.tsx                # Interactive SVG extensive-form tree with SPE highlights & Burn-the-Boats pruning
    LeveragePlaybook.tsx            # Mechanism-design detector, downside protection & "How to Change the Game" cards
    RedTeamPanel.tsx                # Adversarial counterpart pushback simulator
    GuidedLearningArena.tsx         # Stage 5: Yale ECON 159 rapid practice runner, factor analysis & War Room transfer
    SaveScenarioButton.tsx          # Save & snapshot custom War Room deals to localStorage
    ExportMenu.tsx                  # Export Markdown executive brief, CSV matrix, JSON state, shareable URL & JSON import
    TemplateDrawer.tsx              # Collapsible drawer for saved deals, executive scenarios & classic templates
    AiSettingsModal.tsx             # Mock Copilot / Live LLM (OpenAI, Anthropic, Gemini) configuration modal
  utils/
    export.ts                       # Markdown brief, RFC 4180 CSV, JSON export/import validation & URL hash codec
  App.tsx                           # Executive shell, stage nav, and dark/light theme toggle
```
