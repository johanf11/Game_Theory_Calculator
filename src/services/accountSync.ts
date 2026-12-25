import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { getSupabaseRuntimeConfig } from '../config/runtimeConfig.ts'
import type { DrillAttempt, FactorId } from '../types/learning.ts'
import type { GameModel, RedTeamMessage, SavedScenarioRecord } from '../types/strategy.ts'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

export interface AccountUser {
  id: string
  email: string
  displayName: string
}

export interface WorkspaceSnapshot {
  activeView: 'intake' | 'war-room' | 'learning'
  theme: 'dark' | 'light'
  rawScenario: string
  currentModel: GameModel
  sliderOverrides: Record<string, number>
  redTeamHistory: RedTeamMessage[]
  activeSavedScenarioId: string | null
  updatedAt: string
}

export interface CloudUserData {
  profile: { displayName: string } | null
  workspace: WorkspaceSnapshot | null
  savedScenarios: SavedScenarioRecord[]
  learningAttempts: Record<string, DrillAttempt>
}

export interface AuthActionResult {
  ok: boolean
  user?: AccountUser | null
  needsEmailConfirmation?: boolean
  message?: string
  error?: string
}

let cachedClient: SupabaseClient | null | undefined

export function isCloudAuthConfigured(): boolean {
  return getSupabaseRuntimeConfig() !== null
}

function getClient(): SupabaseClient | null {
  if (cachedClient !== undefined) {
    return cachedClient
  }

  const config = getSupabaseRuntimeConfig()
  if (!config) {
    cachedClient = null
    return null
  }

  cachedClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  return cachedClient
}

function mapSupabaseUser(user: User | null, overrideDisplayName?: string): AccountUser | null {
  if (!user) return null
  const metaName =
    typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : ''
  const email = user.email ?? ''
  const fallbackName = email.includes('@') ? email.split('@')[0] : 'Strategist'
  const displayName = (overrideDisplayName ?? metaName).trim() || fallbackName
  return {
    id: user.id,
    email,
    displayName,
  }
}

function parseTimestampMs(iso?: string | null): number {
  if (!iso) return 0
  const parsed = Date.parse(iso)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Pure merge helper: combines local guest saved scenarios with cloud records,
 * keeping the newest updatedAt version when the same ID exists on both sides.
 */
export function mergeSavedScenarios(
  localRecords: SavedScenarioRecord[],
  cloudRecords: SavedScenarioRecord[],
): {
  merged: SavedScenarioRecord[]
  toUpload: SavedScenarioRecord[]
} {
  const cloudById = new Map<string, SavedScenarioRecord>()
  for (const record of cloudRecords) {
    cloudById.set(record.id, record)
  }

  const mergedById = new Map<string, SavedScenarioRecord>(cloudById)
  const toUpload: SavedScenarioRecord[] = []

  for (const local of localRecords) {
    const cloud = cloudById.get(local.id)
    if (!cloud) {
      mergedById.set(local.id, local)
      toUpload.push(local)
    } else if (parseTimestampMs(local.updatedAt) > parseTimestampMs(cloud.updatedAt)) {
      mergedById.set(local.id, local)
      toUpload.push(local)
    }
  }

  const merged = Array.from(mergedById.values()).sort(
    (a, b) => parseTimestampMs(b.updatedAt) - parseTimestampMs(a.updatedAt),
  )

  return { merged, toUpload }
}

/**
 * Pure merge helper: combines local guest Learning Arena attempts with cloud attempts,
 * keeping the most recent completedAt attempt per drill.
 */
export function mergeLearningAttempts(
  localAttempts: Record<string, DrillAttempt>,
  cloudAttempts: Record<string, DrillAttempt>,
): {
  merged: Record<string, DrillAttempt>
  toUpload: DrillAttempt[]
} {
  const merged: Record<string, DrillAttempt> = { ...cloudAttempts }
  const toUpload: DrillAttempt[] = []

  for (const [drillId, local] of Object.entries(localAttempts)) {
    const cloud = cloudAttempts[drillId]
    if (!cloud) {
      merged[drillId] = local
      toUpload.push(local)
    } else if (parseTimestampMs(local.completedAt) > parseTimestampMs(cloud.completedAt)) {
      merged[drillId] = local
      toUpload.push(local)
    }
  }

  return { merged, toUpload }
}

export async function getCurrentAccountUser(): Promise<AccountUser | null> {
  const client = getClient()
  if (!client) return null

  const { data, error } = await client.auth.getSession()
  if (error || !data.session?.user) {
    return null
  }
  return mapSupabaseUser(data.session.user)
}

export function subscribeToAuthChanges(
  onChange: (user: AccountUser | null) => void,
): () => void {
  const client = getClient()
  if (!client) {
    return () => {}
  }

  const { data } = client.auth.onAuthStateChange((_event, session) => {
    onChange(mapSupabaseUser(session?.user ?? null))
  })

  return () => {
    data.subscription.unsubscribe()
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const client = getClient()
  if (!client) {
    return {
      ok: false,
      error: 'Cloud accounts are not configured yet (missing Supabase URL / Publishable Key).',
    }
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  return {
    ok: true,
    user: mapSupabaseUser(data.user),
  }
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName?: string,
): Promise<AuthActionResult> {
  const client = getClient()
  if (!client) {
    return {
      ok: false,
      error: 'Cloud accounts are not configured yet (missing Supabase URL / Publishable Key).',
    }
  }

  const cleanName = (displayName ?? '').trim()
  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined

  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: cleanName ? { display_name: cleanName } : undefined,
    },
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  if (data.session && data.user) {
    const accountUser = mapSupabaseUser(data.user, cleanName || undefined)
    if (accountUser && cleanName) {
      await upsertUserProfile(accountUser.id, cleanName)
    }
    return { ok: true, user: accountUser }
  }

  return {
    ok: true,
    user: null,
    needsEmailConfirmation: true,
    message:
      'Account created! Check your email inbox for a confirmation link, then sign in with your password.',
  }
}

export async function sendPasswordResetEmail(email: string): Promise<AuthActionResult> {
  const client = getClient()
  if (!client) {
    return {
      ok: false,
      error: 'Cloud accounts are not configured yet (missing Supabase URL / Publishable Key).',
    }
  }

  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  return {
    ok: true,
    message: 'Password reset instructions sent. Check your email inbox.',
  }
}

export async function signOutAccount(): Promise<void> {
  const client = getClient()
  if (!client) return
  await client.auth.signOut()
}

export async function upsertUserProfile(userId: string, displayName: string): Promise<void> {
  const client = getClient()
  if (!client) return

  const trimmed = displayName.trim().slice(0, 120)
  const { error } = await client.from('user_profiles').upsert(
    {
      user_id: userId,
      display_name: trimmed,
    },
    { onConflict: 'user_id' },
  )
  if (error) {
    throw new Error(error.message)
  }
}

export async function loadCloudUserData(userId: string): Promise<CloudUserData> {
  const client = getClient()
  if (!client) {
    return {
      profile: null,
      workspace: null,
      savedScenarios: [],
      learningAttempts: {},
    }
  }

  const [profileRes, workspaceRes, scenariosRes, attemptsRes] = await Promise.all([
    client
      .from('user_profiles')
      .select('display_name')
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('user_workspace_state')
      .select(
        'active_view, theme, raw_scenario, current_model, slider_overrides, red_team_history, active_saved_scenario_id, updated_at',
      )
      .eq('user_id', userId)
      .maybeSingle(),
    client
      .from('saved_scenarios')
      .select('id, name, model, slider_overrides, red_team_history, saved_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    client
      .from('learning_attempts')
      .select(
        'drill_id, selected_choice_id, selected_factors, choice_correct, factor_accuracy, completed_at',
      )
      .eq('user_id', userId),
  ])

  if (profileRes.error) throw new Error(`Profile load failed: ${profileRes.error.message}`)
  if (workspaceRes.error) throw new Error(`Workspace load failed: ${workspaceRes.error.message}`)
  if (scenariosRes.error) throw new Error(`Saved games load failed: ${scenariosRes.error.message}`)
  if (attemptsRes.error) throw new Error(`Learning progress load failed: ${attemptsRes.error.message}`)

  const profile =
    profileRes.data && typeof profileRes.data.display_name === 'string'
      ? { displayName: profileRes.data.display_name }
      : null

  const workspaceRow = workspaceRes.data
  const workspace: WorkspaceSnapshot | null =
    workspaceRow &&
    workspaceRow.current_model &&
    typeof workspaceRow.current_model === 'object'
      ? {
          activeView:
            workspaceRow.active_view === 'war-room' || workspaceRow.active_view === 'learning'
              ? workspaceRow.active_view
              : 'intake',
          theme: workspaceRow.theme === 'light' ? 'light' : 'dark',
          rawScenario: typeof workspaceRow.raw_scenario === 'string' ? workspaceRow.raw_scenario : '',
          currentModel: workspaceRow.current_model as GameModel,
          sliderOverrides:
            workspaceRow.slider_overrides && typeof workspaceRow.slider_overrides === 'object'
              ? (workspaceRow.slider_overrides as Record<string, number>)
              : {},
          redTeamHistory: Array.isArray(workspaceRow.red_team_history)
            ? (workspaceRow.red_team_history as RedTeamMessage[])
            : [],
          activeSavedScenarioId:
            typeof workspaceRow.active_saved_scenario_id === 'string'
              ? workspaceRow.active_saved_scenario_id
              : null,
          updatedAt:
            typeof workspaceRow.updated_at === 'string'
              ? workspaceRow.updated_at
              : new Date().toISOString(),
        }
      : null

  const savedScenarios: SavedScenarioRecord[] = (scenariosRes.data ?? [])
    .filter((row) => row && typeof row.id === 'string' && row.model && typeof row.model === 'object')
    .map((row) => ({
      id: row.id as string,
      name: String(row.name ?? 'Untitled Scenario'),
      model: row.model as GameModel,
      sliderOverrides:
        row.slider_overrides && typeof row.slider_overrides === 'object'
          ? (row.slider_overrides as Record<string, number>)
          : {},
      redTeamHistory: Array.isArray(row.red_team_history)
        ? (row.red_team_history as RedTeamMessage[])
        : [],
      savedAt:
        typeof row.saved_at === 'string' ? row.saved_at : new Date().toISOString(),
      updatedAt:
        typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
    }))

  const learningAttempts: Record<string, DrillAttempt> = {}
  for (const row of attemptsRes.data ?? []) {
    if (!row || typeof row.drill_id !== 'string') continue
    learningAttempts[row.drill_id] = {
      drillId: row.drill_id,
      selectedChoiceId: String(row.selected_choice_id ?? ''),
      selectedFactors: Array.isArray(row.selected_factors)
        ? (row.selected_factors as FactorId[])
        : [],
      choiceCorrect: Boolean(row.choice_correct),
      factorAccuracy:
        typeof row.factor_accuracy === 'number' && Number.isFinite(row.factor_accuracy)
          ? row.factor_accuracy
          : 0,
      completedAt:
        typeof row.completed_at === 'string' ? row.completed_at : new Date().toISOString(),
    }
  }

  return { profile, workspace, savedScenarios, learningAttempts }
}

export async function saveCloudWorkspaceState(
  userId: string,
  snapshot: WorkspaceSnapshot,
): Promise<void> {
  const client = getClient()
  if (!client) return

  const { error } = await client.from('user_workspace_state').upsert(
    {
      user_id: userId,
      active_view: snapshot.activeView,
      theme: snapshot.theme,
      raw_scenario: snapshot.rawScenario.slice(0, 20000),
      current_model: snapshot.currentModel,
      slider_overrides: snapshot.sliderOverrides,
      red_team_history: snapshot.redTeamHistory,
      active_saved_scenario_id: snapshot.activeSavedScenarioId,
      updated_at: snapshot.updatedAt,
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    throw new Error(`Workspace save failed: ${error.message}`)
  }
}

export async function upsertCloudSavedScenarios(
  userId: string,
  records: SavedScenarioRecord[],
): Promise<void> {
  const client = getClient()
  if (!client || records.length === 0) return

  const rows = records.map((record) => ({
    id: record.id,
    user_id: userId,
    name: record.name.trim().slice(0, 200) || 'Untitled Scenario',
    model: record.model,
    slider_overrides: record.sliderOverrides,
    red_team_history: record.redTeamHistory,
    saved_at: record.savedAt,
    updated_at: record.updatedAt,
  }))

  const { error } = await client
    .from('saved_scenarios')
    .upsert(rows, { onConflict: 'user_id,id' })

  if (error) {
    throw new Error(`Saved scenario sync failed: ${error.message}`)
  }
}

export async function deleteCloudSavedScenario(
  userId: string,
  scenarioId: string,
): Promise<void> {
  const client = getClient()
  if (!client) return

  const { error } = await client
    .from('saved_scenarios')
    .delete()
    .eq('user_id', userId)
    .eq('id', scenarioId)

  if (error) {
    throw new Error(`Saved scenario delete failed: ${error.message}`)
  }
}

export async function upsertCloudLearningAttempts(
  userId: string,
  attempts: DrillAttempt[],
): Promise<void> {
  const client = getClient()
  if (!client || attempts.length === 0) return

  const rows = attempts.map((attempt) => ({
    user_id: userId,
    drill_id: attempt.drillId,
    selected_choice_id: attempt.selectedChoiceId,
    selected_factors: attempt.selectedFactors,
    choice_correct: attempt.choiceCorrect,
    factor_accuracy: attempt.factorAccuracy,
    completed_at: attempt.completedAt,
  }))

  const { error } = await client
    .from('learning_attempts')
    .upsert(rows, { onConflict: 'user_id,drill_id' })

  if (error) {
    throw new Error(`Learning progress sync failed: ${error.message}`)
  }
}

export async function clearCloudLearningAttempts(userId: string): Promise<void> {
  const client = getClient()
  if (!client) return

  const { error } = await client.from('learning_attempts').delete().eq('user_id', userId)
  if (error) {
    throw new Error(`Learning progress reset failed: ${error.message}`)
  }
}
