import { create } from 'zustand'
import {
  clearCloudLearningAttempts,
  deleteCloudSavedScenario,
  getCurrentAccountUser,
  isCloudAuthConfigured,
  loadCloudUserData,
  mergeLearningAttempts,
  mergeSavedScenarios,
  saveCloudWorkspaceState,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signOutAccount,
  signUpWithEmailPassword,
  subscribeToAuthChanges,
  upsertCloudLearningAttempts,
  upsertCloudSavedScenarios,
  upsertUserProfile,
  type AccountUser,
  type AuthActionResult,
  type SyncStatus,
} from '../services/accountSync.ts'
import { savePersistedWorkspace, useWarRoomStore } from './useWarRoomStore.ts'

export type AuthModalTab = 'signin' | 'signup' | 'reset'

export interface AuthState {
  user: AccountUser | null
  cloudConfigured: boolean
  isInitializing: boolean
  isAuthModalOpen: boolean
  authModalTab: AuthModalTab
  syncStatus: SyncStatus
  lastSyncedAt: string | null
  syncError: string | null

  initAuth: (options?: { hasSharedHashModel?: boolean }) => Promise<void>
  openAuthModal: (tab?: AuthModalTab) => void
  closeAuthModal: () => void
  setAuthModalTab: (tab: AuthModalTab) => void

  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (email: string, password: string, displayName?: string) => Promise<AuthActionResult>
  sendPasswordReset: (email: string) => Promise<AuthActionResult>
  signOut: () => Promise<void>
  updateDisplayName: (displayName: string) => Promise<void>
  syncNow: () => Promise<void>
}

let isHydratingFromCloud = false
let authInitialized = false
let workspaceDebounceTimer: ReturnType<typeof setTimeout> | null = null
let activeSyncedUserId: string | null = null

function clearDebounceTimer(): void {
  if (workspaceDebounceTimer !== null) {
    clearTimeout(workspaceDebounceTimer)
    workspaceDebounceTimer = null
  }
}

async function hydrateAndSyncAccount(
  user: AccountUser,
  preserveCurrentModel: boolean,
): Promise<void> {
  if (activeSyncedUserId === user.id && useAuthStore.getState().syncStatus === 'synced') {
    return
  }

  useAuthStore.setState({ syncStatus: 'syncing', syncError: null })

  try {
    const cloud = await loadCloudUserData(user.id)
    const warRoom = useWarRoomStore.getState()

    const { merged: mergedScenarios, toUpload: scenariosToUpload } = mergeSavedScenarios(
      warRoom.savedScenarios,
      cloud.savedScenarios,
    )
    const { merged: mergedAttempts, toUpload: attemptsToUpload } = mergeLearningAttempts(
      warRoom.learningAttempts,
      cloud.learningAttempts,
    )

    isHydratingFromCloud = true
    try {
      warRoom.hydrateFromCloud({
        workspace: cloud.workspace,
        savedScenarios: mergedScenarios,
        learningAttempts: mergedAttempts,
        preserveCurrentModel,
      })
    } finally {
      isHydratingFromCloud = false
    }

    const resolvedDisplayName = cloud.profile?.displayName.trim() || user.displayName
    const uploadTasks: Promise<void>[] = []

    if (!cloud.profile) {
      uploadTasks.push(upsertUserProfile(user.id, resolvedDisplayName))
    }
    if (scenariosToUpload.length > 0) {
      uploadTasks.push(upsertCloudSavedScenarios(user.id, scenariosToUpload))
    }
    if (attemptsToUpload.length > 0) {
      uploadTasks.push(upsertCloudLearningAttempts(user.id, attemptsToUpload))
    }
    if (!cloud.workspace || preserveCurrentModel) {
      const snapshot = useWarRoomStore.getState().getWorkspaceSnapshot()
      savePersistedWorkspace(snapshot)
      uploadTasks.push(saveCloudWorkspaceState(user.id, snapshot))
    }

    if (uploadTasks.length > 0) {
      await Promise.all(uploadTasks)
    }

    activeSyncedUserId = user.id
    useAuthStore.setState({
      user: { ...user, displayName: resolvedDisplayName },
      syncStatus: 'synced',
      lastSyncedAt: new Date().toISOString(),
      syncError: null,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to sync account data.'
    useAuthStore.setState({
      syncStatus: 'error',
      syncError: message,
    })
  }
}

async function flushWorkspaceSnapshot(): Promise<void> {
  const snapshot = useWarRoomStore.getState().getWorkspaceSnapshot()
  savePersistedWorkspace(snapshot)

  const user = useAuthStore.getState().user
  if (!user) return

  useAuthStore.setState({ syncStatus: 'syncing', syncError: null })
  try {
    await saveCloudWorkspaceState(user.id, snapshot)
    useAuthStore.setState({
      syncStatus: 'synced',
      lastSyncedAt: new Date().toISOString(),
      syncError: null,
    })
  } catch (err) {
    useAuthStore.setState({
      syncStatus: 'error',
      syncError: err instanceof Error ? err.message : 'Workspace sync failed.',
    })
  }
}

function scheduleWorkspaceSync(): void {
  clearDebounceTimer()
  workspaceDebounceTimer = setTimeout(() => {
    workspaceDebounceTimer = null
    void flushWorkspaceSnapshot()
  }, 1100)
}

function attachWarRoomSyncListeners(): void {
  useWarRoomStore.subscribe((state, prevState) => {
    if (isHydratingFromCloud) return

    const workspaceChanged =
      state.activeView !== prevState.activeView ||
      state.theme !== prevState.theme ||
      state.rawScenario !== prevState.rawScenario ||
      state.model !== prevState.model ||
      state.sliderOverrides !== prevState.sliderOverrides ||
      state.redTeamHistory !== prevState.redTeamHistory ||
      state.activeSavedScenarioId !== prevState.activeSavedScenarioId

    if (workspaceChanged) {
      scheduleWorkspaceSync()
    }

    const user = useAuthStore.getState().user
    if (!user) return

    // Sync Saved / Past Scenarios immediately
    if (state.savedScenarios !== prevState.savedScenarios) {
      const prevById = new Map(prevState.savedScenarios.map((r) => [r.id, r]))
      const currById = new Map(state.savedScenarios.map((r) => [r.id, r]))

      const upserts = state.savedScenarios.filter((record) => {
        const previous = prevById.get(record.id)
        return !previous || previous.updatedAt !== record.updatedAt || previous.name !== record.name
      })
      const deletedIds = prevState.savedScenarios
        .filter((record) => !currById.has(record.id))
        .map((record) => record.id)

      if (upserts.length > 0 || deletedIds.length > 0) {
        useAuthStore.setState({ syncStatus: 'syncing', syncError: null })
        void Promise.all([
          upserts.length > 0 ? upsertCloudSavedScenarios(user.id, upserts) : Promise.resolve(),
          ...deletedIds.map((id) => deleteCloudSavedScenario(user.id, id)),
        ])
          .then(() => {
            useAuthStore.setState({
              syncStatus: 'synced',
              lastSyncedAt: new Date().toISOString(),
              syncError: null,
            })
          })
          .catch((err: unknown) => {
            useAuthStore.setState({
              syncStatus: 'error',
              syncError: err instanceof Error ? err.message : 'Saved games sync failed.',
            })
          })
      }
    }

    // Sync Learning Arena attempts immediately
    if (state.learningAttempts !== prevState.learningAttempts) {
      const currEntries = Object.entries(state.learningAttempts)
      const prevEntries = Object.entries(prevState.learningAttempts)

      if (currEntries.length === 0 && prevEntries.length > 0) {
        useAuthStore.setState({ syncStatus: 'syncing', syncError: null })
        void clearCloudLearningAttempts(user.id)
          .then(() => {
            useAuthStore.setState({
              syncStatus: 'synced',
              lastSyncedAt: new Date().toISOString(),
              syncError: null,
            })
          })
          .catch((err: unknown) => {
            useAuthStore.setState({
              syncStatus: 'error',
              syncError: err instanceof Error ? err.message : 'Learning progress sync failed.',
            })
          })
      } else {
        const changedAttempts = currEntries
          .filter(([drillId, attempt]) => prevState.learningAttempts[drillId] !== attempt)
          .map(([, attempt]) => attempt)

        if (changedAttempts.length > 0) {
          useAuthStore.setState({ syncStatus: 'syncing', syncError: null })
          void upsertCloudLearningAttempts(user.id, changedAttempts)
            .then(() => {
              useAuthStore.setState({
                syncStatus: 'synced',
                lastSyncedAt: new Date().toISOString(),
                syncError: null,
              })
            })
            .catch((err: unknown) => {
              useAuthStore.setState({
                syncStatus: 'error',
                syncError: err instanceof Error ? err.message : 'Learning progress sync failed.',
              })
            })
        }
      }
    }
  })

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && workspaceDebounceTimer !== null) {
        clearDebounceTimer()
        void flushWorkspaceSnapshot()
      }
    })
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  cloudConfigured: isCloudAuthConfigured(),
  isInitializing: true,
  isAuthModalOpen: false,
  authModalTab: 'signin',
  syncStatus: 'idle',
  lastSyncedAt: null,
  syncError: null,

  initAuth: async (options) => {
    if (authInitialized) return
    authInitialized = true

    attachWarRoomSyncListeners()

    const configured = isCloudAuthConfigured()
    set({ cloudConfigured: configured })

    if (!configured) {
      set({ isInitializing: false })
      return
    }

    const preserveCurrentModel = Boolean(options?.hasSharedHashModel)

    try {
      const existingUser = await getCurrentAccountUser()
      set({ user: existingUser, isInitializing: false })
      if (existingUser) {
        await hydrateAndSyncAccount(existingUser, preserveCurrentModel)
      }
    } catch {
      set({ isInitializing: false })
    }

    subscribeToAuthChanges((nextUser) => {
      const prevUser = get().user
      set({ user: nextUser })
      if (nextUser && nextUser.id !== prevUser?.id) {
        void hydrateAndSyncAccount(nextUser, false)
      } else if (!nextUser) {
        activeSyncedUserId = null
        set({ syncStatus: 'idle', lastSyncedAt: null, syncError: null })
      }
    })
  },

  openAuthModal: (tab = 'signin') => set({ isAuthModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  setAuthModalTab: (tab) => set({ authModalTab: tab }),

  signIn: async (email, password) => {
    const result = await signInWithEmailPassword(email, password)
    if (result.ok && result.user) {
      set({ user: result.user })
      await hydrateAndSyncAccount(result.user, false)
    }
    return result
  },

  signUp: async (email, password, displayName) => {
    const result = await signUpWithEmailPassword(email, password, displayName)
    if (result.ok && result.user) {
      set({ user: result.user })
      await hydrateAndSyncAccount(result.user, false)
    }
    return result
  },

  sendPasswordReset: async (email) => sendPasswordResetEmail(email),

  signOut: async () => {
    clearDebounceTimer()
    await signOutAccount()
    activeSyncedUserId = null
    isHydratingFromCloud = true
    try {
      useWarRoomStore.getState().resetUserSessionState()
    } finally {
      isHydratingFromCloud = false
    }
    set({
      user: null,
      syncStatus: 'idle',
      lastSyncedAt: null,
      syncError: null,
      isAuthModalOpen: false,
    })
  },

  updateDisplayName: async (displayName) => {
    const user = get().user
    if (!user) return
    const trimmed = displayName.trim()
    if (!trimmed) return
    set({ syncStatus: 'syncing', syncError: null })
    try {
      await upsertUserProfile(user.id, trimmed)
      set({
        user: { ...user, displayName: trimmed },
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
      })
    } catch (err) {
      set({
        syncStatus: 'error',
        syncError: err instanceof Error ? err.message : 'Unable to update display name.',
      })
    }
  },

  syncNow: async () => {
    const user = get().user
    if (!user) return
    clearDebounceTimer()
    set({ syncStatus: 'syncing', syncError: null })
    try {
      const warRoom = useWarRoomStore.getState()
      const snapshot = warRoom.getWorkspaceSnapshot()
      savePersistedWorkspace(snapshot)
      await Promise.all([
        saveCloudWorkspaceState(user.id, snapshot),
        upsertCloudSavedScenarios(user.id, warRoom.savedScenarios),
        upsertCloudLearningAttempts(user.id, Object.values(warRoom.learningAttempts)),
      ])
      set({
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
        syncError: null,
      })
    } catch (err) {
      set({
        syncStatus: 'error',
        syncError: err instanceof Error ? err.message : 'Sync failed.',
      })
    }
  },
}))
