# Interactive Game Theory Calculator

Web-based educational and analytical tool for modeling, solving, and visualizing normal-form games in real time.

## Tech Stack

- **Framework**: React 19 + TypeScript (Vite 8)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Testing**: Vitest
- **Linting**: Oxlint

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

## Planned Structure

```text
src/
  types/game.ts           # Core MatrixGame and SolverResult types
  solver/                 # PSNE, dominance, 2x2 MSNE, Pareto solvers & tests
  components/             # MatrixEditor, PresetSelector, SolutionPanel, ExportMenu
  utils/                  # JSON, CSV, and Markdown export serializers
```
