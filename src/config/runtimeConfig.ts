export interface AppRuntimeConfig {
  apiBaseUrl?: string
  supabaseUrl?: string
  supabasePublishableKey?: string
}

declare global {
  interface Window {
    __APP_CONFIG__?: AppRuntimeConfig
  }
}

/**
 * Validates and normalizes an API base URL (absolute http/https URL or relative "/..." path).
 * Returns an empty string when unset or invalid.
 */
export function normalizeApiBaseUrl(raw?: string | null): string {
  if (typeof raw !== 'string') {
    return ''
  }

  const trimmed = raw.trim()
  if (!trimmed) {
    return ''
  }

  if (trimmed.startsWith('/')) {
    return trimmed.replace(/\/+$/, '') || '/'
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return ''
    }
    return trimmed.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

function readViteEnv(key: string): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env
  const val = env?.[key]
  return typeof val === 'string' ? val.trim() : ''
}

/**
 * Reads the backend API base URL from runtime-injected config (window.__APP_CONFIG__,
 * served dynamically by server.mjs from API_BASE_URL without rebuilding) first,
 * then falls back to build-time VITE_API_BASE_URL (for static hosts like Vercel / AWS S3).
 */
export function getRuntimeApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.__APP_CONFIG__?.apiBaseUrl) {
    const fromWindow = normalizeApiBaseUrl(window.__APP_CONFIG__.apiBaseUrl)
    if (fromWindow) {
      return fromWindow
    }
  }

  return normalizeApiBaseUrl(readViteEnv('VITE_API_BASE_URL'))
}

export interface SupabaseRuntimeConfig {
  url: string
  publishableKey: string
}

/**
 * Reads public Supabase connection config (URL + publishable/anon key) from
 * runtime-injected window.__APP_CONFIG__ first, falling back to Vite build-time env vars.
 * Returns null if unconfigured so the app degrades cleanly to guest/localStorage mode.
 */
export function getSupabaseRuntimeConfig(): SupabaseRuntimeConfig | null {
  const rawUrl =
    (typeof window !== 'undefined' ? window.__APP_CONFIG__?.supabaseUrl : undefined) ||
    readViteEnv('VITE_SUPABASE_URL')
  const rawKey =
    (typeof window !== 'undefined' ? window.__APP_CONFIG__?.supabasePublishableKey : undefined) ||
    readViteEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
    readViteEnv('VITE_SUPABASE_ANON_KEY')

  const url = normalizeApiBaseUrl(rawUrl)
  const publishableKey = rawKey.trim()

  if (!url || !publishableKey) {
    return null
  }

  return { url, publishableKey }
}
