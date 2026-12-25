export interface AppRuntimeConfig {
  apiBaseUrl?: string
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

  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env
  const fromEnv = typeof env?.VITE_API_BASE_URL === 'string' ? env.VITE_API_BASE_URL : ''
  return normalizeApiBaseUrl(fromEnv)
}
