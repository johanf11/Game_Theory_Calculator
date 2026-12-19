export function App() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">
            Interactive Game Theory Calculator
          </h1>
          <p className="text-base text-slate-700">
            Model, solve, and visualize normal-form payoff matrices in real time.
          </p>
        </header>

        <section
          aria-label="Project status"
          className="mt-8 rounded-lg border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Environment Ready
          </h2>
          <p className="mt-2 text-sm text-slate-700">
            Vite, React, TypeScript, Tailwind CSS, and Vitest are configured and ready for the
            Week 1–4 prototype milestones.
          </p>
        </section>
      </div>
    </main>
  )
}

export default App
