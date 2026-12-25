import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuthStore } from '../state/useAuthStore.ts'
import { useWarRoomStore } from '../state/useWarRoomStore.ts'
import { YALE_DRILL_COUNT } from '../types/learning.ts'

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim() || 'S'
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Not yet synced'
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return 'Synced'
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  } catch {
    return 'Synced'
  }
}

const VIEW_LABELS = {
  intake: 'AI Interrogator',
  'war-room': 'Executive War Room',
  learning: 'Learning Arena',
} as const

export function AuthModal() {
  const isOpen = useAuthStore((s) => s.isAuthModalOpen)
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal)
  const tab = useAuthStore((s) => s.authModalTab)
  const setTab = useAuthStore((s) => s.setAuthModalTab)
  const user = useAuthStore((s) => s.user)
  const cloudConfigured = useAuthStore((s) => s.cloudConfigured)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const lastSyncedAt = useAuthStore((s) => s.lastSyncedAt)
  const syncError = useAuthStore((s) => s.syncError)
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset)
  const signOut = useAuthStore((s) => s.signOut)
  const updateDisplayName = useAuthStore((s) => s.updateDisplayName)
  const syncNow = useAuthStore((s) => s.syncNow)

  const activeView = useWarRoomStore((s) => s.activeView)
  const currentModelTitle = useWarRoomStore((s) => s.model.title)
  const savedScenariosCount = useWarRoomStore((s) => s.savedScenarios.length)
  const learningAttempts = useWarRoomStore((s) => s.learningAttempts)
  const setActiveView = useWarRoomStore((s) => s.setActiveView)
  const setTemplateDrawerOpen = useWarRoomStore((s) => s.setTemplateDrawerOpen)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formNotice, setFormNotice] = useState<string | null>(null)

  const [profileNameDraft, setProfileNameDraft] = useState('')
  const [editingProfileName, setEditingProfileName] = useState(false)

  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeAuthModal()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [isOpen, closeAuthModal])

  if (!isOpen) {
    return null
  }

  const attemptsList = Object.values(learningAttempts)
  const completedDrills = attemptsList.length
  const correctDrills = attemptsList.filter((a) => a.choiceCorrect).length
  const learningPct = Math.round((completedDrills / YALE_DRILL_COUNT) * 100)

  const switchTab = (nextTab: 'signin' | 'signup' | 'reset') => {
    setTab(nextTab)
    setFormError(null)
    setFormNotice(null)
  }

  const handleAuthSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setFormNotice(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Please enter a valid email address.')
      return
    }

    if (tab === 'reset') {
      setIsSubmitting(true)
      const res = await sendPasswordReset(trimmedEmail)
      setIsSubmitting(false)
      if (!res.ok) {
        setFormError(res.error ?? 'Could not send reset email.')
      } else {
        setFormNotice(res.message ?? 'Password reset link sent.')
      }
      return
    }

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.')
      return
    }

    if (tab === 'signup' && password !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const res =
      tab === 'signin'
        ? await signIn(trimmedEmail, password)
        : await signUp(trimmedEmail, password, displayName)
    setIsSubmitting(false)

    if (!res.ok) {
      setFormError(res.error ?? 'Authentication failed. Please try again.')
      return
    }

    if (res.needsEmailConfirmation) {
      setFormNotice(
        res.message ??
          'Account created! Check your inbox to confirm your email, then sign in.',
      )
      setPassword('')
      setConfirmPassword('')
      return
    }

    setPassword('')
    setConfirmPassword('')
    closeAuthModal()
  }

  const handleSaveProfileName = async (event: FormEvent) => {
    event.preventDefault()
    if (!profileNameDraft.trim()) return
    await updateDisplayName(profileNameDraft)
    setEditingProfileName(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={closeAuthModal}
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px] transition-opacity"
      />

      {/* Modal Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="space-y-1">
            <h2
              id="auth-modal-title"
              className="text-lg font-semibold tracking-tight text-slate-950 dark:text-slate-50"
            >
              {user
                ? 'Your Strategist Account'
                : tab === 'signin'
                  ? 'Sign In to Save & Sync'
                  : tab === 'signup'
                    ? 'Create Free Account'
                    : 'Reset Your Password'}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {user
                ? 'Your active workspace, saved War-Room games, and Learning Arena progress stay synced automatically.'
                : 'Save where you left off, access past games, and keep Learning Arena progress across devices.'}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeAuthModal}
            aria-label="Close account dialog"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">
          {user ? (
            <div className="space-y-5">
              {/* Account Identity Card */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white dark:bg-emerald-500 dark:text-slate-950"
                  >
                    {getInitials(user.displayName, user.email)}
                  </div>
                  <div className="min-w-0">
                    {editingProfileName ? (
                      <form onSubmit={handleSaveProfileName} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={profileNameDraft}
                          onChange={(e) => setProfileNameDraft(e.target.value)}
                          maxLength={120}
                          aria-label="Display name"
                          className="w-36 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-slate-50">
                          {user.displayName}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileNameDraft(user.displayName)
                            setEditingProfileName(true)
                          }}
                          className="text-[11px] font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    syncStatus === 'error'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                      : syncStatus === 'syncing'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      syncStatus === 'error'
                        ? 'bg-rose-500'
                        : syncStatus === 'syncing'
                          ? 'animate-pulse bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                  {syncStatus === 'syncing'
                    ? 'Saving…'
                    : syncStatus === 'error'
                      ? 'Sync issue'
                      : 'Cloud Synced'}
                </span>
              </div>

              {syncError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  {syncError}
                </p>
              )}

              {/* Synced Progress Overview */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Synced Progress
                </h3>

                {/* Current Session ("Where You Left Off") */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Current Position
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatSyncTime(lastSyncedAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Stage: <strong>{VIEW_LABELS[activeView]}</strong> • Active game:{' '}
                    <strong>{currentModelTitle}</strong>
                  </p>
                </div>

                {/* Saved / Past Games */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Saved &amp; Past Games
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {savedScenariosCount === 0
                        ? 'No saved scenarios yet — use Save Deal in the War Room.'
                        : `${savedScenariosCount} saved ${savedScenariosCount === 1 ? 'scenario' : 'scenarios'} synced to your account.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      closeAuthModal()
                      setTemplateDrawerOpen(true)
                    }}
                    className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    Open Library
                  </button>
                </div>

                {/* Learning Arena Progress */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Yale ECON 159 Learning Arena
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {completedDrills} / {YALE_DRILL_COUNT} drills completed
                        {completedDrills > 0
                          ? ` • ${Math.round((correctDrills / completedDrills) * 100)}% answer accuracy`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('learning')
                        closeAuthModal()
                      }}
                      className="shrink-0 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                    >
                      Resume Arena
                    </button>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={learningPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Learning Arena completion percentage"
                    className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                  >
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
                      style={{ width: `${learningPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => void syncNow()}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {syncStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-900/60"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!cloudConfigured && (
                <div
                  role="status"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  <p className="font-semibold">Cloud accounts are waiting on env configuration</p>
                  <p className="mt-1">
                    Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> in your
                    deployment environment to enable email/password sign-in. Until then, Guest Mode
                    still saves your work locally in this browser.
                  </p>
                </div>
              )}

              {/* Sign In / Create Account Switcher */}
              {tab !== 'reset' && (
                <div
                  role="tablist"
                  aria-label="Account mode"
                  className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-slate-950"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'signin'}
                    onClick={() => switchTab('signin')}
                    className={`rounded-lg py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      tab === 'signin'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'signup'}
                    onClick={() => switchTab('signup')}
                    className={`rounded-lg py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      tab === 'signup'
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3.5" noValidate>
                {tab === 'signup' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-display-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Display Name <span className="font-normal text-slate-500">(optional)</span>
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Alex Chen"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {tab !== 'reset' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Password
                      </label>
                      {tab === 'signin' && (
                        <button
                          type="button"
                          onClick={() => switchTab('reset')}
                          className="text-xs font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={tab === 'signup' ? 'At least 8 characters' : 'Enter password'}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-14 pl-3 text-sm text-slate-950 placeholder:text-slate-400 focus:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'signup' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                )}

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    {formError}
                  </p>
                )}

                {formNotice && (
                  <p
                    role="status"
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    {formNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !cloudConfigured}
                  className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300"
                >
                  {isSubmitting
                    ? 'Please wait…'
                    : tab === 'signin'
                      ? 'Sign In'
                      : tab === 'signup'
                        ? 'Create Account'
                        : 'Send Password Reset Link'}
                </button>
              </form>

              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                {tab === 'reset' ? (
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() => switchTab('signin')}
                      className="font-medium text-indigo-700 hover:underline dark:text-indigo-300"
                    >
                      ← Back to Sign In
                    </button>
                    <button
                      type="button"
                      onClick={closeAuthModal}
                      className="shrink-0 font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    >
                      Continue as Guest
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={closeAuthModal}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      Continue as Guest
                    </button>
                    <p className="text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Local guest progress syncs automatically when you sign in.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
