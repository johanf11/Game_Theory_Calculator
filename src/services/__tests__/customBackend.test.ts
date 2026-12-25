import { afterEach, describe, expect, it, vi } from 'vitest'
import { normalizeApiBaseUrl } from '../../config/runtimeConfig.ts'
import type { AiConfig } from '../../types/strategy.ts'
import {
  generateIntakeQuestions,
  isLiveAiConfigured,
  resolveCustomBackendEndpoint,
} from '../aiStrategist.ts'

describe('Cloud-agnostic custom backend configuration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('normalizes valid http/https and relative API base URLs and rejects invalid values', () => {
    expect(normalizeApiBaseUrl('https://api.example.aws/prod///')).toBe(
      'https://api.example.aws/prod',
    )
    expect(normalizeApiBaseUrl('http://localhost:4000/')).toBe('http://localhost:4000')
    expect(normalizeApiBaseUrl('/api/')).toBe('/api')
    expect(normalizeApiBaseUrl('/')).toBe('/')
    expect(normalizeApiBaseUrl('javascript:alert(1)')).toBe('')
    expect(normalizeApiBaseUrl('not-a-url')).toBe('')
    expect(normalizeApiBaseUrl('')).toBe('')
  })

  it('resolves custom backend endpoints for base URLs and explicit completion routes', () => {
    expect(resolveCustomBackendEndpoint('https://abc.execute-api.us-east-1.amazonaws.com')).toBe(
      'https://abc.execute-api.us-east-1.amazonaws.com/api/ai/complete',
    )
    expect(resolveCustomBackendEndpoint('https://my-app.vercel.app/api/ai/complete')).toBe(
      'https://my-app.vercel.app/api/ai/complete',
    )
    expect(resolveCustomBackendEndpoint('https://gateway.example.com/v1/chat/completions')).toBe(
      'https://gateway.example.com/v1/chat/completions',
    )
    expect(resolveCustomBackendEndpoint('/')).toBe('/api/ai/complete')
  })

  it('considers custom-backend live-configured with only apiBaseUrl (no browser API key required)', () => {
    const customReady: AiConfig = {
      mode: 'live',
      provider: 'custom-backend',
      apiKey: '',
      apiBaseUrl: 'https://api.example.com',
      modelName: 'default',
    }
    const customMissingUrl: AiConfig = {
      mode: 'live',
      provider: 'custom-backend',
      apiKey: '',
      apiBaseUrl: '',
      modelName: 'default',
    }

    expect(isLiveAiConfigured(customReady)).toBe(true)
    expect(isLiveAiConfigured(customMissingUrl)).toBe(false)
  })

  it('routes live requests through a custom AWS/Vercel backend and parses JSON responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            questions: [
              {
                dimension: 'veto-players',
                prompt: 'Which AWS/board stakeholders can block this deal?',
                placeholder: 'CFO, security review...',
                hint: 'Name hidden veto holders.',
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    const config: AiConfig = {
      mode: 'live',
      provider: 'custom-backend',
      apiKey: 'optional-token-123',
      apiBaseUrl: 'https://abc.execute-api.us-east-1.amazonaws.com',
      modelName: 'claude-sonnet-bedrock',
    }

    const questions = await generateIntakeQuestions(
      'Negotiating a multi-year enterprise cloud contract renewal.',
      config,
    )

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://abc.execute-api.us-east-1.amazonaws.com/api/ai/complete')
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>)?.Authorization).toBe(
      'Bearer optional-token-123',
    )
    expect(questions.some((q) => q.prompt.includes('AWS/board stakeholders'))).toBe(true)
  })
})
