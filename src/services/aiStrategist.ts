import type {
  AiConfig,
  AiProvider,
  ConfidenceLevel,
  GameArchetype,
  GameModel,
  Incentive,
  InterviewDimension,
  InterviewQuestion,
  Lever,
  LeverCategory,
  PayoffCell,
  PayoffRange,
  RedTeamMessage,
  SensitivitySlider,
  SliderImpact,
  SolverResult,
  Strategy,
  TimeHorizon,
  VetoPlayer,
} from '../types/strategy.ts'
import { getRuntimeApiBaseUrl, normalizeApiBaseUrl } from '../config/runtimeConfig.ts'
import { cloneGameModel, getScenarioById } from './mockScenarios.ts'

export interface SampleIntakePrompt {
  id: string
  label: string
  text: string
}

export const SAMPLE_INTAKE_PROMPTS: readonly SampleIntakePrompt[] = [
  {
    id: 'sample-vendor-crisis',
    label: 'Sole-Source Vendor Lock-In',
    text: 'Our sole-source specialty component supplier just demanded a 35% price hike tied to a 3-year exclusive contract, knowing our flagship assembly line stops in 14 days without shipments. They are backed by a PE firm preparing an exit later this year, and qualifying a backup supplier will take us 9 weeks.',
  },
  {
    id: 'sample-ma-standoff',
    label: 'Activist M&A Bid Standoff',
    text: 'We want to acquire a $1.4B public competitor whose stock has underperformed for 18 months. A 9% activist hedge fund wants a quick sale, but the target CEO is threatening a poison pill and white-knight auction while antitrust regulators scrutinize overlapping product lines.',
  },
  {
    id: 'sample-ceasefire-treaty',
    label: 'Phased Ceasefire & Verification',
    text: 'Two rival states locked in a costly war of attrition are exploring a phased front-line ceasefire backed by external security guarantors. Both capitals face domestic political red lines, and our side fears the adversary will exploit an unverified pause to rearm and escalate once coalition attention fades.',
  },
]

export const DEFAULT_PROVIDER_MODELS: Readonly<Record<AiProvider, string>> = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
  gemini: 'gemini-2.0-flash',
  'custom-backend': 'default',
}

function readEnvVar(name: string): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env
  const raw = env?.[name]
  return typeof raw === 'string' ? raw.trim() : ''
}

function buildDefaultAiConfig(): AiConfig {
  const runtimeApiBaseUrl = getRuntimeApiBaseUrl()
  if (runtimeApiBaseUrl) {
    return {
      mode: 'live',
      provider: 'custom-backend',
      apiKey: '',
      apiBaseUrl: runtimeApiBaseUrl,
      modelName: DEFAULT_PROVIDER_MODELS['custom-backend'],
    }
  }

  const openaiKey = readEnvVar('VITE_OPENAI_API_KEY')
  if (openaiKey) {
    return {
      mode: 'live',
      provider: 'openai',
      apiKey: openaiKey,
      apiBaseUrl: '',
      modelName: DEFAULT_PROVIDER_MODELS.openai,
    }
  }

  const anthropicKey = readEnvVar('VITE_ANTHROPIC_API_KEY')
  if (anthropicKey) {
    return {
      mode: 'live',
      provider: 'anthropic',
      apiKey: anthropicKey,
      apiBaseUrl: '',
      modelName: DEFAULT_PROVIDER_MODELS.anthropic,
    }
  }

  const geminiKey = readEnvVar('VITE_GEMINI_API_KEY')
  if (geminiKey) {
    return {
      mode: 'live',
      provider: 'gemini',
      apiKey: geminiKey,
      apiBaseUrl: '',
      modelName: DEFAULT_PROVIDER_MODELS.gemini,
    }
  }

  return {
    mode: 'mock',
    provider: 'openai',
    apiKey: '',
    apiBaseUrl: '',
    modelName: DEFAULT_PROVIDER_MODELS.openai,
  }
}

export const DEFAULT_AI_CONFIG: AiConfig = buildDefaultAiConfig()

type ScenarioDomain = 'vendor' | 'ma' | 'geopolitical' | 'labor' | 'executive'

const DIMENSION_ORDER: readonly {
  dimension: InterviewDimension
  label: string
}[] = [
  { dimension: 'veto-players', label: 'Veto Players & Hidden Stakeholders' },
  { dimension: 'incentives', label: 'Monetary & Non-Monetary Incentives' },
  { dimension: 'batna', label: 'BATNA & Cost of Delay' },
  { dimension: 'credibility', label: 'Credibility vs. Cheap Talk' },
  { dimension: 'time-horizon', label: 'Time Horizon & Repeat Play' },
]

function detectScenarioDomain(text: string): ScenarioDomain {
  const lower = text.toLowerCase()

  const geopoliticalHits = [
    'ceasefire',
    'treaty',
    'geopolitical',
    'sanction',
    'military',
    'sovereign',
    'coalition',
    'truce',
    'diplomat',
    'border',
    'ukraine',
    'russia',
    'war',
    'rearm',
    'nato',
    'peace',
  ]
  if (geopoliticalHits.some((kw) => lower.includes(kw))) {
    return 'geopolitical'
  }

  const maHits = [
    'm&a',
    'acquir',
    'acquisition',
    'merger',
    'buyout',
    'hostile',
    'tender offer',
    'poison pill',
    'activist',
    'shareholder',
    'white knight',
    'antitrust',
    'target board',
    'term sheet',
    'investor',
  ]
  if (maHits.some((kw) => lower.includes(kw))) {
    return 'ma'
  }

  const vendorHits = [
    'vendor',
    'supplier',
    'supply chain',
    'sole-source',
    'sole source',
    'factory',
    'exclusiv',
    'procurement',
    'manufacturing',
    'shipment',
    'price hike',
    'component',
    'oem',
    'renewal',
  ]
  if (vendorHits.some((kw) => lower.includes(kw))) {
    return 'vendor'
  }

  const laborHits = [
    'union',
    'strike',
    'labor',
    'labour',
    'hiring',
    'compensation',
    'salary',
    'collective bargaining',
    'retention',
    'workforce',
    'layoff',
    'equity package',
    'executive hire',
  ]
  if (laborHits.some((kw) => lower.includes(kw))) {
    return 'labor'
  }

  return 'executive'
}

function buildDomainQuestions(domain: ScenarioDomain, rawScenario: string): InterviewQuestion[] {
  const excerpt = rawScenario.trim().slice(0, 80)
  const hasContext = excerpt.length > 0

  switch (domain) {
    case 'vendor':
      return [
        {
          id: 'q-veto-players',
          dimension: 'veto-players',
          dimensionLabel: 'Veto Players & Hidden Stakeholders',
          prompt:
            'Beyond the sales rep at the table, who holds veto power over this supply deal (e.g., vendor PE board, your OEM customers, working-capital lenders)?',
          placeholder:
            'e.g., Vendor PE sponsor preparing a Q4 exit; our Tier-1 OEM customers who levy $650K/day late penalties.',
          hint: 'Hidden veto players often constrain the opponent far more than their public negotiator admits.',
        },
        {
          id: 'q-incentives',
          dimension: 'incentives',
          dimensionLabel: 'Monetary & Non-Monetary Incentives',
          prompt:
            'What do both sides care about beyond unit price—such as contracted EBITDA multiple for an exit, factory uptime, executive face-saving, or reference letters?',
          placeholder:
            'e.g., We need zero line stoppage and preserved margin; they need bankable multi-year recurring revenue for an 11x PE multiple.',
          hint: 'Non-monetary and multiple-driven incentives unlock positive-sum side payments.',
        },
        {
          id: 'q-batna',
          dimension: 'batna',
          dimensionLabel: 'BATNA & Cost of Delay',
          prompt:
            'If talks collapse tomorrow, what is your exact walk-away cost per week (inventory runway, expediting cost) versus the vendor’s ability to replace your volume?',
          placeholder:
            'e.g., Our factory halts in 14 days ($2.8M expediting + 9-week backup qualification); they lose 38% of revenue right before Q4 audit.',
          hint: 'Asymmetric bleeding rates determine who holds the real leverage clock.',
        },
        {
          id: 'q-credibility',
          dimension: 'credibility',
          dimensionLabel: 'Credibility vs. Cheap Talk',
          prompt:
            'Which threats or promises are actually verifiable today (funded dual-source deposits, inventory buffers) versus cheap talk the vendor will discount?',
          placeholder:
            'e.g., Threatening to switch tomorrow is a bluff, but wiring a $350K engineering deposit to our Japanese backup supplier is verifiable.',
          hint: 'Only costly, observable commitments shift an opponent’s equilibrium best response.',
        },
        {
          id: 'q-time-horizon',
          dimension: 'time-horizon',
          dimensionLabel: 'Time Horizon & Repeat Play',
          prompt:
            'Is this a one-shot final break or a repeated relationship across multiple quarters/product generations where reputation and staged milestones matter?',
          placeholder:
            'e.g., Repeated multi-year relationship—we can break this into a 6-month bridge before negotiating long-term volume.',
          hint: 'Repeated play enables phased bridges, escrow holdbacks, and reciprocal enforcement.',
        },
      ]

    case 'ma':
      return [
        {
          id: 'q-veto-players',
          dimension: 'veto-players',
          dimensionLabel: 'Veto Players & Hidden Stakeholders',
          prompt:
            'Which external or internal veto players can derail this transaction (antitrust regulators, activist funds, debt underwriters, founder-CEO)?',
          placeholder:
            'e.g., FTC/DOJ scrutinizing 8% SKU overlap, 9.4% activist hedge fund demanding >$45/sh, and Target Founder-CEO.',
          hint: 'M&A deals fail when acquirers negotiate only with the banker while ignoring regulatory or governance vetoes.',
        },
        {
          id: 'q-incentives',
          dimension: 'incentives',
          dimensionLabel: 'Monetary & Non-Monetary Incentives',
          prompt:
            'Beyond headline price per share, what drives the Target Board and CEO (legacy, board seats, closing certainty, brand continuity, avoiding proxy humiliation)?',
          placeholder:
            'e.g., Target CEO cares deeply about legacy and a Vice Chair seat; Board fears a blocked deal leaving the stock damaged.',
          hint: 'Face-saving governance and certainty protections often buy $2–$4/sh of price relief.',
        },
        {
          id: 'q-batna',
          dimension: 'batna',
          dimensionLabel: 'BATNA & Cost of Delay',
          prompt:
            'What is your capital reallocation BATNA if you walk away, and how realistic is a rival white-knight bidder for the target?',
          placeholder:
            'e.g., We can pivot $420M to private tuck-ins (+14% IRR); target stock drops back from $41 to $31 if no white knight appears.',
          hint: 'A credible walk-away ceiling prevents winner’s curse in defensive auctions.',
        },
        {
          id: 'q-credibility',
          dimension: 'credibility',
          dimensionLabel: 'Credibility vs. Cheap Talk',
          prompt:
            'What verifiable proof backs each side’s stance—committed debt financing, pre-cooked antitrust divestiture buyers, or an active rival diligence room?',
          placeholder:
            'e.g., Our committed bridge debt and pre-identified divestiture buyer are binding; their poison pill is weak if the activist backs us.',
          hint: 'Separate funded commitments from press-leak posturing.',
        },
        {
          id: 'q-time-horizon',
          dimension: 'time-horizon',
          dimensionLabel: 'Time Horizon & Repeat Play',
          prompt:
            'Is this a one-shot winner-take-all acquisition or a staged/repeated strategic partnership with post-close earnouts and multi-year integration milestones?',
          placeholder:
            'e.g., One-shot transaction close, though a 18-month Contingent Value Right (CVR) can stage valuation risk.',
          hint: 'One-shot games require ironclad upfront closing covenants and reverse breakup fees.',
        },
      ]

    case 'geopolitical':
      return [
        {
          id: 'q-veto-players',
          dimension: 'veto-players',
          dimensionLabel: 'Veto Players & Hidden Stakeholders',
          prompt:
            'Which domestic coalitions, external security guarantors, or regional blocs hold veto power over ratifying or sustaining this agreement?',
          placeholder:
            'e.g., Domestic political stability in both capitals, Western coalition funding parliaments, and neutral border monitoring states.',
          hint: 'International deals collapse when negotiators agree at the summit but fail domestic or guarantor ratification.',
        },
        {
          id: 'q-incentives',
          dimension: 'incentives',
          dimensionLabel: 'Monetary & Non-Monetary Incentives',
          prompt:
            'What non-monetary imperatives dominate each side—regime survival, territorial sovereignty, binding security deterrence, sanctions relief, or domestic narrative?',
          placeholder:
            'e.g., Defender requires binding security guarantees and sovereign legitimacy; Adversary prioritizes regime survival and sequenced sanctions relief.',
          hint: 'Never reduce geopolitical payoffs to pure GDP when survival and legitimacy dominate utility.',
        },
        {
          id: 'q-batna',
          dimension: 'batna',
          dimensionLabel: 'BATNA & Cost of Delay',
          prompt:
            'What is each side’s tolerance for continued high-intensity attrition if talks fail, and whose external support or war economy degrades faster?',
          placeholder:
            'e.g., Mutual attrition bleeds both sides heavily, but coalition munitions funding vs. adversary mobilization sets the endurance clock.',
          hint: 'Attrition tolerance defines the disagreement point inside the payoff matrix.',
        },
        {
          id: 'q-credibility',
          dimension: 'credibility',
          dimensionLabel: 'Credibility vs. Cheap Talk',
          prompt:
            'What enforcement mechanisms can make compliance self-enforcing (neutral satellite verification, automatic snap-back sanctions, pre-authorized defense triggers) rather than paper promises?',
          placeholder:
            'e.g., Continuous neutral monitoring paired with pre-legislated defense resupply and escrowed sanctions snap-back upon breach.',
          hint: 'Commitment problems can only be solved by mechanisms that automatically punish defection.',
        },
        {
          id: 'q-time-horizon',
          dimension: 'time-horizon',
          dimensionLabel: 'Time Horizon & Repeat Play',
          prompt:
            'Can the settlement be structured as repeated, reversible 90-day verification tranches rather than an all-or-nothing one-shot grand bargain?',
          placeholder:
            'e.g., Repeated phased 90-day milestones (energy truce -> buffer zone -> escrowed relief) so each tranche is reversible.',
          hint: 'Iterated reversible tranches dramatically reduce existential cheating exposure.',
        },
      ]

    case 'labor':
      return [
        {
          id: 'q-veto-players',
          dimension: 'veto-players',
          dimensionLabel: 'Veto Players & Hidden Stakeholders',
          prompt:
            'Who must ratify or approve the final package beyond the lead negotiators (union rank-and-file vote, Compensation Committee, key customers)?',
          placeholder:
            'e.g., Union membership ratification vote, our Board Compensation Committee, and major enterprise clients watching delivery risk.',
          hint: 'Negotiators often reach tentative deals that get voted down by rank-and-file or board committees.',
        },
        {
          id: 'q-incentives',
          dimension: 'incentives',
          dimensionLabel: 'Monetary & Non-Monetary Incentives',
          prompt:
            'Beyond base wages/cash, what non-monetary terms matter most—scheduling flexibility, job security, career progression, equity upside, or leadership respect?',
          placeholder:
            'e.g., Workforce prioritizes schedule predictability and automation safeguards; management prioritizes productivity flexibility and fixed-cost discipline.',
          hint: 'Trading low-cost operational rights for high-value workforce security breaks deadlocks.',
        },
        {
          id: 'q-batna',
          dimension: 'batna',
          dimensionLabel: 'BATNA & Cost of Delay',
          prompt:
            'What is the weekly financial and reputational cost of a strike or vacancy for your organization versus the counterpart’s strike fund or competing offers?',
          placeholder:
            'e.g., A work stoppage costs $1.8M/week in lost output; union strike fund sustains full benefits for 6 weeks.',
          hint: 'Quantifying both sides’ runway reveals the real zone of possible agreement.',
        },
        {
          id: 'q-credibility',
          dimension: 'credibility',
          dimensionLabel: 'Credibility vs. Cheap Talk',
          prompt:
            'Which signals are credible (strike authorization votes, contingency outsourcing contracts, signed competing offers) versus rhetorical posturing?',
          placeholder:
            'e.g., 88% strike authorization vote is credible; unpriced threats to relocate entire operations overnight are not.',
          hint: 'Focus the payoff matrix on actions backed by real operational readiness.',
        },
        {
          id: 'q-time-horizon',
          dimension: 'time-horizon',
          dimensionLabel: 'Time Horizon & Repeat Play',
          prompt:
            'Will you work alongside these same counterparties for years after signing (repeated play), or is this a one-shot exit/separation?',
          placeholder:
            'e.g., Repeated multi-year operating relationship—a pyrrhic victory that poisons morale will hurt output for 3 years.',
          hint: 'In repeated employment relationships, post-deal morale and trust directly affect realized payoffs.',
        },
      ]

    default:
      return [
        {
          id: 'q-veto-players',
          dimension: 'veto-players',
          dimensionLabel: 'Veto Players & Hidden Stakeholders',
          prompt: hasContext
            ? `In this situation ("${excerpt}${rawScenario.trim().length > 80 ? '...' : ''}"), who outside the immediate table holds veto power over an agreement?`
            : 'Who outside the immediate negotiating table holds veto power over an agreement (boards, regulators, lenders, key customers)?',
          placeholder:
            'e.g., Our Board Risk Committee, the counterparty’s major investor, and an industry regulator.',
          hint: 'Mapping veto players prevents drafting deals that fail ratification.',
        },
        {
          id: 'q-incentives',
          dimension: 'incentives',
          dimensionLabel: 'Monetary & Non-Monetary Incentives',
          prompt:
            'What monetary AND non-monetary incentives actually drive both sides (cash margin, reputation, face-saving optics, certainty, autonomy)?',
          placeholder:
            'e.g., We care about downside protection and margin; they care about headline optics, predictable revenue, and avoiding public loss of face.',
          hint: 'Asymmetric preferences across monetary and non-monetary dimensions create room for value-expanding trades.',
        },
        {
          id: 'q-batna',
          dimension: 'batna',
          dimensionLabel: 'BATNA & Cost of Delay',
          prompt:
            'What happens to each side if no agreement is reached (walk-away alternatives, weekly cost of delay, and deadline clocks)?',
          placeholder:
            'e.g., Delay costs us $500K/month in lost momentum; their fallback alternative is weak but they assume we face an immovable Q3 deadline.',
          hint: 'Your BATNA sets the minimax floor; their BATNA sets the maximum concession they will tolerate.',
        },
        {
          id: 'q-credibility',
          dimension: 'credibility',
          dimensionLabel: 'Credibility vs. Cheap Talk',
          prompt:
            'Which threats or offers are backed by verifiable commitments (escrow, signed alternatives, public mandates) versus cheap talk?',
          placeholder:
            'e.g., Our funded backup option is credible if shared transparently; their threat to walk permanently is weak without an alternate partner.',
          hint: 'Game theory only rewards commitments the opponent believes you will actually execute.',
        },
        {
          id: 'q-time-horizon',
          dimension: 'time-horizon',
          dimensionLabel: 'Time Horizon & Repeat Play',
          prompt:
            'Is this a one-shot transaction or a repeated interaction where phased milestones, reciprocity, and long-term reputation govern behavior?',
          placeholder:
            'e.g., Repeated multi-year partnership where we can sequence commitments into verifiable quarterly milestones.',
          hint: 'Repeated play unlocks conditional concessions and staged escrow mechanisms.',
        },
      ]
  }
}

export function isLiveAiConfigured(aiConfig: AiConfig): boolean {
  if (aiConfig.mode !== 'live') {
    return false
  }
  if (aiConfig.provider === 'custom-backend') {
    return normalizeApiBaseUrl(aiConfig.apiBaseUrl ?? '').length > 0
  }
  return aiConfig.apiKey.trim().length > 0
}

function isLiveConfigured(aiConfig: AiConfig): boolean {
  return isLiveAiConfigured(aiConfig)
}

export function resolveCustomBackendEndpoint(apiBaseUrl: string): string {
  const normalized = normalizeApiBaseUrl(apiBaseUrl)
  if (!normalized) {
    throw new Error('Backend endpoint URL is required for Custom Backend mode.')
  }
  if (/\/(?:complete|chat\/completions)$/i.test(normalized)) {
    return normalized
  }
  return normalized === '/' ? '/api/ai/complete' : `${normalized}/api/ai/complete`
}

function extractJsonPayload(rawText: string): unknown {
  const trimmed = rawText.trim()
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed

  try {
    return JSON.parse(candidate)
  } catch {
    const firstObj = candidate.indexOf('{')
    const lastObj = candidate.lastIndexOf('}')
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1))
    }
    const firstArr = candidate.indexOf('[')
    const lastArr = candidate.lastIndexOf(']')
    if (firstArr !== -1 && lastArr > firstArr) {
      return JSON.parse(candidate.slice(firstArr, lastArr + 1))
    }
    throw new Error('Model response did not contain valid JSON.')
  }
}

async function callLiveLlmJson(
  aiConfig: AiConfig,
  systemPrompt: string,
  userPrompt: string,
): Promise<unknown> {
  const apiKey = aiConfig.apiKey.trim()
  const model = aiConfig.modelName.trim() || DEFAULT_PROVIDER_MODELS[aiConfig.provider]

  try {
    if (aiConfig.provider === 'custom-backend') {
      const endpoint = resolveCustomBackendEndpoint(aiConfig.apiBaseUrl ?? '')
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.35,
          responseFormat: 'json',
          systemPrompt,
          userPrompt,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      })

      if (!response.ok) {
        const detail = await response.text().catch(() => response.statusText)
        throw new Error(`Custom Backend HTTP ${response.status}: ${detail.slice(0, 180)}`)
      }

      const data = (await response.json()) as {
        data?: unknown
        result?: unknown
        content?: unknown
        choices?: Array<{ message?: { content?: string } }>
      }

      if (data && typeof data === 'object') {
        if (data.data !== undefined) {
          return typeof data.data === 'string' ? extractJsonPayload(data.data) : data.data
        }
        if (data.result !== undefined) {
          return typeof data.result === 'string' ? extractJsonPayload(data.result) : data.result
        }
        if (typeof data.content === 'string') {
          return extractJsonPayload(data.content)
        }
        const openAiContent = data.choices?.[0]?.message?.content
        if (typeof openAiContent === 'string' && openAiContent.trim()) {
          return extractJsonPayload(openAiContent)
        }
      }

      return data
    }

    if (aiConfig.provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      })

      if (!response.ok) {
        const detail = await response.text().catch(() => response.statusText)
        throw new Error(`OpenAI HTTP ${response.status}: ${detail.slice(0, 180)}`)
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const content = data.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('OpenAI returned an empty completion.')
      }
      return extractJsonPayload(content)
    }

    if (aiConfig.provider === 'anthropic') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 2400,
          temperature: 0.35,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      })

      if (!response.ok) {
        const detail = await response.text().catch(() => response.statusText)
        throw new Error(`Anthropic HTTP ${response.status}: ${detail.slice(0, 180)}`)
      }

      const data = (await response.json()) as {
        content?: Array<{ type?: string; text?: string }>
      }
      const textBlock = data.content?.find((item) => item.type === 'text')?.text
      if (!textBlock) {
        throw new Error('Anthropic returned no text content.')
      }
      return extractJsonPayload(textBlock)
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => response.statusText)
      throw new Error(`Gemini HTTP ${response.status}: ${detail.slice(0, 180)}`)
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) {
      throw new Error('Gemini returned an empty response.')
    }
    return extractJsonPayload(text)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown network error'
    throw new Error(
      `Live AI strategist (${aiConfig.provider}) failed: ${message}. Check your backend URL, API key, or CORS settings—or switch to Built-in Strategist (Mock) mode.`,
    )
  }
}

export async function generateIntakeQuestions(
  rawScenario: string,
  aiConfig: AiConfig,
): Promise<InterviewQuestion[]> {
  const domain = detectScenarioDomain(rawScenario)
  const fallbackQuestions = buildDomainQuestions(domain, rawScenario)

  if (!isLiveConfigured(aiConfig)) {
    return fallbackQuestions
  }

  const systemPrompt = [
    'You are an executive game theory strategist conducting a rapid strategic intake interview.',
    'Return ONLY a valid JSON object with shape { "questions": InterviewQuestion[] } containing EXACTLY 5 questions covering these 5 dimensions in exact order:',
    '1. "veto-players"',
    '2. "incentives"',
    '3. "batna"',
    '4. "credibility"',
    '5. "time-horizon"',
    'Each item must include: id, dimension, dimensionLabel, prompt, placeholder, hint. Keep prompts sharp, concise, and grounded in the user scenario.',
  ].join('\n')

  const userPrompt = `User scenario:\n${rawScenario.trim() || 'High-stakes executive negotiation.'}\n\nGenerate the 5 structured strategic interview questions as JSON.`

  const payload = await callLiveLlmJson(aiConfig, systemPrompt, userPrompt)
  const rawList = Array.isArray(payload)
    ? payload
    : typeof payload === 'object' && payload !== null && 'questions' in payload
      ? (payload as { questions?: unknown }).questions
      : null

  if (!Array.isArray(rawList)) {
    return fallbackQuestions
  }

  return DIMENSION_ORDER.map(({ dimension, label }, index) => {
    const fallback = fallbackQuestions[index]
    const matched = rawList.find(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' &&
        item !== null &&
        (item as Record<string, unknown>).dimension === dimension,
    )
    const candidate =
      matched ??
      (typeof rawList[index] === 'object' && rawList[index] !== null
        ? (rawList[index] as Record<string, unknown>)
        : null)

    if (!candidate) {
      return fallback
    }

    return {
      id:
        typeof candidate.id === 'string' && candidate.id.trim()
          ? candidate.id.trim()
          : fallback.id,
      dimension,
      dimensionLabel:
        typeof candidate.dimensionLabel === 'string' && candidate.dimensionLabel.trim()
          ? candidate.dimensionLabel.trim()
          : label,
      prompt:
        typeof candidate.prompt === 'string' && candidate.prompt.trim()
          ? candidate.prompt.trim()
          : fallback.prompt,
      placeholder:
        typeof candidate.placeholder === 'string' && candidate.placeholder.trim()
          ? candidate.placeholder.trim()
          : fallback.placeholder,
      hint:
        typeof candidate.hint === 'string' && candidate.hint.trim()
          ? candidate.hint.trim()
          : fallback.hint,
    }
  })
}

function buildLaborBaseModel(): GameModel {
  return {
    id: 'custom-labor-negotiation',
    title: 'Labor & Key Talent Bargaining Standoff',
    subtitle: 'Operational Continuity vs. Structural Cost & Retention Risk',
    summary:
      'Management and labor/talent representatives face a high-stakes bargaining deadline where a work stoppage or attrition wave inflicts immediate operational pain while permanent rigid cost concessions impair long-term competitiveness.',
    archetype: 'asymmetric-negotiation',
    archetypeLabel: 'Asymmetric Bargaining + Repeat-Play Morale',
    timeHorizon: 'repeated',
    isClassicTemplate: false,
    rowPlayer: {
      id: 'row',
      name: 'Management (You)',
      role: 'Executive Leadership & Operations',
      batna:
        'Activate contingency staffing and partial volume rerouting while absorbing temporary productivity drag.',
    },
    colPlayer: {
      id: 'col',
      name: 'Union / Talent Counterpart',
      role: 'Bargaining Committee / Key Talent Bloc',
      batna:
        'Execute authorized work stoppage or coordinated attrition supported by strike reserves / external market offers.',
    },
    rowStrategies: [
      {
        id: 'r1',
        label: 'Hold Hard Cost Line',
        summary: 'Enforce strict fixed-cost ceiling and prepare contingency operations.',
      },
      {
        id: 'r2',
        label: 'Offer Performance-Linked Package + Safeguards',
        summary:
          'Combine moderate base increases with productivity-linked bonuses, scheduling stability, and phased milestones.',
      },
      {
        id: 'r3',
        label: 'Accept Full Headline Wage Demands',
        summary: 'Prevent any immediate disruption by conceding full permanent fixed-cost demands.',
      },
    ],
    colStrategies: [
      {
        id: 'c1',
        label: 'Strike / Escalate Walkout',
        summary: 'Halt operations to maximize immediate revenue pressure on management.',
      },
      {
        id: 'c2',
        label: 'Ratify Balanced Multi-Year Agreement',
        summary: 'Endorse a structured package balancing compensation, security, and operational agility.',
      },
    ],
    payoffs: [
      [
        {
          rowPayoff: -32,
          colPayoff: -26,
          rowRange: { min: -46, max: -18, expected: -32, confidence: 'low' },
          colRange: { min: -38, max: -14, expected: -26, confidence: 'low' },
          confidence: 'low',
          note: 'Prolonged work stoppage: severe revenue & customer loss for management, depleted reserves & lost wages for workforce.',
        },
        {
          rowPayoff: 20,
          colPayoff: 6,
          rowRange: { min: 14, max: 26, expected: 20, confidence: 'medium' },
          colRange: { min: 0, max: 12, expected: 6, confidence: 'medium' },
          confidence: 'medium',
          note: 'Counterpart settles on management’s terms, though lingering morale drag creates long-term execution friction.',
        },
      ],
      [
        {
          rowPayoff: -14,
          colPayoff: -8,
          rowRange: { min: -22, max: -6, expected: -14, confidence: 'medium' },
          colRange: { min: -16, max: 0, expected: -8, confidence: 'medium' },
          confidence: 'medium',
          note: 'Brief disruption before mediator nudges both sides back toward the performance-linked middle ground.',
        },
        {
          rowPayoff: 18,
          colPayoff: 20,
          rowRange: { min: 12, max: 24, expected: 18, confidence: 'high' },
          colRange: { min: 14, max: 26, expected: 20, confidence: 'high' },
          confidence: 'high',
          note: 'Durable multi-year accord: management protects fixed-cost agility while counterpart captures upside and security.',
        },
      ],
      [
        {
          rowPayoff: -18,
          colPayoff: 24,
          rowRange: { min: -25, max: -11, expected: -18, confidence: 'high' },
          colRange: { min: 18, max: 30, expected: 24, confidence: 'high' },
          confidence: 'high',
          note: 'Management yields under strike threat, locking in uncompetitive permanent fixed costs.',
        },
        {
          rowPayoff: 2,
          colPayoff: 22,
          rowRange: { min: -4, max: 8, expected: 2, confidence: 'high' },
          colRange: { min: 16, max: 28, expected: 22, confidence: 'high' },
          confidence: 'high',
          note: 'Immediate labor peace achieved at the cost of margin compression across the contract term.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-labor-ratification',
        name: 'Rank-and-File Ratification Vote',
        alignedWith: 'col',
        power: 'Can reject tentative leadership deals that lack visible security or inflation protection.',
        redLine: 'Requires clear, verifiable headline gains on core priorities.',
      },
      {
        id: 'vp-labor-board',
        name: 'Board Compensation & Finance Committee',
        alignedWith: 'row',
        power: 'Approves total fixed payroll commitments and multi-year margin targets.',
        redLine: 'Will veto uncapped permanent fixed-cost escalators.',
      },
    ],
    incentives: [
      {
        id: 'inc-labor-flex',
        player: 'row',
        label: 'Operational Continuity & Cost Flexibility',
        weight: 'primary',
        nonMonetary: false,
        description: 'Protecting delivery SLAs while tying pay growth to productivity milestones.',
      },
      {
        id: 'inc-labor-security',
        player: 'col',
        label: 'Schedule Predictability & Job Security',
        weight: 'primary',
        nonMonetary: true,
        description: 'Workforce places high value on predictable shifts, retraining commitments, and dignity at work.',
      },
    ],
    credibilityNotes: [
      'A strike authorization vote is a credible escalation signal; contingency logistics must be visibly prepared to avoid unilateral capitulation.',
      'Repeated daily collaboration means post-deal morale directly drives realized productivity.',
    ],
    sliders: [
      {
        id: 'stoppage-burn-rate',
        label: 'Weekly Disruption Burn Rate',
        description: 'Severity of customer SLA penalties and lost contribution margin during a stoppage.',
        min: -15,
        max: 20,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Buffered Ops',
        highLabel: 'Acute Bleed',
        impacts: [
          { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -1.2 },
          { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -0.6 },
        ],
      },
      {
        id: 'counterpart-reserve-strength',
        label: 'Counterpart Strike / Market Runway',
        description: 'Financial endurance of the bargaining unit or strength of external competing job offers.',
        min: -15,
        max: 20,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Short Runway',
        highLabel: 'Deep Reserves',
        impacts: [
          { rowIndex: 0, colIndex: 0, colDeltaPerUnit: 1.4 },
          { rowIndex: 1, colIndex: 0, colDeltaPerUnit: 0.9 },
        ],
      },
      {
        id: 'productivity-gainshare',
        label: 'Gain-Sharing & Non-Monetary Value',
        description: 'Extra joint surplus unlocked through schedule predictability and productivity bonuses.',
        min: -10,
        max: 15,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Zero-Sum Cash',
        highLabel: 'High Gainshare',
        impacts: [{ rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 0.6, colDeltaPerUnit: 0.8 }],
      },
    ],
    levers: [
      {
        id: 'lever-labor-gainshare',
        title: 'Convert Fixed Wage Escalators into Productivity Gain-Sharing',
        category: 'conditional-concession',
        diagnosis: 'Pure base-rate demands create permanent margin drag while ignoring shared upside.',
        action: 'Offer a lower fixed base increase paired with transparent quarterly output/quality bonuses.',
        expectedImpact: 'Meets board cost discipline while delivering higher total take-home pay on execution.',
        anchorMove: 'Share audited unit-economics dashboard with bargaining committee to anchor bonus triggers.',
        redLineToAvoid: 'Avoid opaque management-discretion bonuses that union members distrust.',
      },
      {
        id: 'lever-labor-nonmonetary',
        title: 'Trade High-Value Non-Monetary Safeguards for Wage Moderation',
        category: 'side-payment',
        diagnosis: 'Schedule predictability and retraining assurances cost less than permanent wage hikes.',
        action: 'Bundle 14-day advance shift posting and funded upskilling tracks into the multi-year accord.',
        expectedImpact: 'Boosts ratification probability without inflating fixed unit labor cost.',
        anchorMove: 'Put non-monetary quality-of-work improvements on the table early to build trust.',
        redLineToAvoid: 'Do not surrender core operational staffing flexibility needed for peak demand.',
      },
      {
        id: 'lever-labor-phased',
        title: 'Use a Cooling-Off Bridge with Neutral Mediation',
        category: 'phased-milestone',
        diagnosis: 'Deadline brinkmanship hardens public positions before creative options are explored.',
        action: 'Propose a 30-day contract extension with retroactive pay protection conditional on active federal/neutral mediation.',
        expectedImpact: 'Neutralizes sudden outage risk and cools rhetoric on both sides.',
        anchorMove: 'Make retroactivity contingent on zero work slowdowns during the extension window.',
        redLineToAvoid: 'Never grant unconditional extensions that allow the counterpart to stockpile leverage for peak season.',
      },
      {
        id: 'lever-labor-downside',
        title: 'Pre-Stage Contingency Continuity Buffers',
        category: 'downside-protection',
        diagnosis: 'Zero buffer inventory hands the counterpart unilateral hold-up leverage.',
        action: 'Build finished-goods safety stock and pre-qualify overflow logistics partners ahead of contract expiry.',
        expectedImpact: 'Cuts worst-case stoppage burn and restores credible bargaining balance.',
        anchorMove: 'Complete contingency inventory build quietly 60 days prior to expiration.',
        redLineToAvoid: 'Avoid provocative public threats about permanent replacements that harden rank-and-file unity.',
      },
    ],
  }
}

function buildGenericExecutiveBaseModel(): GameModel {
  return {
    id: 'custom-executive-strategy',
    title: 'High-Stakes Strategic Negotiation',
    subtitle: 'Credible Value Creation vs. Asymmetric Hold-Up Pressure',
    summary:
      'Two strategic actors must navigate an asymmetric high-stakes negotiation where unilateral aggression risks mutually costly deadlock, yet unverified concessions invite opportunistic exploitation.',
    archetype: 'custom',
    archetypeLabel: 'Custom Asymmetric Strategic Game',
    timeHorizon: 'repeated',
    isClassicTemplate: false,
    rowPlayer: {
      id: 'row',
      name: 'Your Organization',
      role: 'Executive Decision Maker',
      batna: 'Execute internal fallback alternative while absorbing moderate delay and switching cost.',
    },
    colPlayer: {
      id: 'col',
      name: 'Strategic Counterpart',
      role: 'Counterpart Leadership',
      batna: 'Pursue alternative market partners, accepting slower timeline and execution uncertainty.',
    },
    rowStrategies: [
      {
        id: 'r1',
        label: 'Hold Firm & Execute BATNA',
        summary: 'Reject asymmetric demands and visibly mobilize your walk-away alternative.',
      },
      {
        id: 'r2',
        label: 'Propose Phased Conditional Deal',
        summary: 'Structure milestone-gated commitments with escrow protections and shared upside.',
      },
      {
        id: 'r3',
        label: 'Concede to Counterpart Terms',
        summary: 'Accept current demands quickly to eliminate immediate delay risk.',
      },
    ],
    colStrategies: [
      {
        id: 'c1',
        label: 'Push Aggressive Terms',
        summary: 'Test your deadline sensitivity with a hard take-it-or-leave-it posture.',
      },
      {
        id: 'c2',
        label: 'Accept Balanced Structured Terms',
        summary: 'Commit to mutually verifiable milestones and fair surplus sharing.',
      },
    ],
    payoffs: [
      [
        {
          rowPayoff: -24,
          colPayoff: -20,
          rowRange: { min: -36, max: -12, expected: -24, confidence: 'low' },
          colRange: { min: -32, max: -8, expected: -20, confidence: 'low' },
          confidence: 'low',
          note: 'Mutual deadlock: both sides incur delay costs and execute inferior fallback alternatives.',
        },
        {
          rowPayoff: 22,
          colPayoff: 14,
          rowRange: { min: 15, max: 29, expected: 22, confidence: 'medium' },
          colRange: { min: 8, max: 20, expected: 14, confidence: 'medium' },
          confidence: 'medium',
          note: 'Counterpart accommodates under credible resolve; your organization captures favorable terms.',
        },
      ],
      [
        {
          rowPayoff: -10,
          colPayoff: 4,
          rowRange: { min: -17, max: -3, expected: -10, confidence: 'medium' },
          colRange: { min: -4, max: 12, expected: 4, confidence: 'medium' },
          confidence: 'medium',
          note: 'Counterpart presses hard during phased talks, but milestone gating limits your downside exposure.',
        },
        {
          rowPayoff: 20,
          colPayoff: 22,
          rowRange: { min: 14, max: 26, expected: 20, confidence: 'high' },
          colRange: { min: 16, max: 28, expected: 22, confidence: 'high' },
          confidence: 'high',
          note: 'Pareto-strong structured agreement: milestone verification protects both sides and expands joint value.',
        },
      ],
      [
        {
          rowPayoff: -12,
          colPayoff: 28,
          rowRange: { min: -18, max: -6, expected: -12, confidence: 'high' },
          colRange: { min: 22, max: 34, expected: 28, confidence: 'high' },
          confidence: 'high',
          note: 'Unilateral concession hands disproportionate surplus to the counterpart.',
        },
        {
          rowPayoff: 6,
          colPayoff: 18,
          rowRange: { min: 1, max: 11, expected: 6, confidence: 'high' },
          colRange: { min: 12, max: 24, expected: 18, confidence: 'high' },
          confidence: 'high',
          note: 'Over-concession: deal closes rapidly, but leaves substantial value on the table.',
        },
      ],
    ],
    vetoPlayers: [
      {
        id: 'vp-exec-board',
        name: 'Executive Board / Investment Committee',
        alignedWith: 'row',
        power: 'Must ratify material capital commitments and risk exposure.',
        redLine: 'Rejects open-ended downside without enforceable exit milestones.',
      },
      {
        id: 'vp-col-stakeholders',
        name: 'Counterpart Principal Stakeholders',
        alignedWith: 'col',
        power: 'Holds approval authority over final commercial and governance concessions.',
        redLine: 'Refuses terms that appear publicly unfavorable without face-saving framing.',
      },
    ],
    incentives: [
      {
        id: 'inc-exec-row',
        player: 'row',
        label: 'Risk-Adjusted Economic Value & Optionality',
        weight: 'primary',
        nonMonetary: false,
        description: 'Protecting downside floor while preserving strategic flexibility.',
      },
      {
        id: 'inc-exec-col',
        player: 'col',
        label: 'Predictable Commitment & Stakeholder Optics',
        weight: 'primary',
        nonMonetary: true,
        description: 'Counterpart leadership values certainty and a clean victory narrative for internal principals.',
      },
    ],
    credibilityNotes: [
      'Verbal threats to walk away are discounted unless paired with visible BATNA preparation.',
      'Sequenced milestones convert unverifiable trust into enforceable conditional reciprocity.',
    ],
    sliders: [
      {
        id: 'counterpart-batna-strength',
        label: 'Counterpart Walk-Away Strength',
        description: 'Quality of the counterpart’s external alternatives if your deal stalls.',
        min: -15,
        max: 20,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Weak Options',
        highLabel: 'Strong Options',
        impacts: [
          { rowIndex: 0, colIndex: 0, colDeltaPerUnit: 1.8 },
          { rowIndex: 1, colIndex: 0, colDeltaPerUnit: 1.0 },
        ],
      },
      {
        id: 'delay-cost-asymmetry',
        label: 'Your Cost of Delay',
        description: 'Operational or strategic burn incurred per period of deadlock.',
        min: -15,
        max: 20,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Patient Clock',
        highLabel: 'Urgent Cliff',
        impacts: [
          { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: -1.2 },
          { rowIndex: 1, colIndex: 0, rowDeltaPerUnit: -0.5 },
        ],
      },
      {
        id: 'verification-credibility',
        label: 'Commitment & Enforcement Credibility',
        description: 'Strength of escrow, milestones, or verifiable walk-away proof.',
        min: -10,
        max: 20,
        step: 1,
        defaultValue: 0,
        unit: 'pts',
        lowLabel: 'Cheap Talk',
        highLabel: 'Binding Proof',
        impacts: [
          { rowIndex: 0, colIndex: 0, rowDeltaPerUnit: 1.1, colDeltaPerUnit: -0.7 },
          { rowIndex: 1, colIndex: 1, rowDeltaPerUnit: 0.4, colDeltaPerUnit: 0.4 },
        ],
      },
    ],
    levers: [
      {
        id: 'lever-exec-phased',
        title: 'Break One Big Gamble into Reversible Phased Milestones',
        category: 'phased-milestone',
        diagnosis: 'All-or-nothing terms maximize suspicion and hold-up temptation.',
        action: 'Stage commitments into 2–3 verifiable tranches where each concession unlocks only after counterpart performance.',
        expectedImpact: 'Caps worst-case exposure and aligns both sides around verifiable delivery.',
        anchorMove: 'Open with a tightly scoped Phase-1 pilot or bridge term sheet.',
        redLineToAvoid: 'Do not release irreversible rights or exclusivity in Phase 1.',
      },
      {
        id: 'lever-exec-sidepayment',
        title: 'Trade Low-Cost Optics / Certainty for Core Economic Terms',
        category: 'side-payment',
        diagnosis: 'Bargaining solely over headline price traps both sides in zero-sum friction.',
        action: 'Offer non-monetary value (certainty, public framing, governance title, or reference value) in exchange for economic discipline.',
        expectedImpact: 'Expands total surplus so the counterpart prefers balanced terms over aggressive brinkmanship.',
        anchorMove: 'Ask what headline metric their internal veto players need to celebrate.',
        redLineToAvoid: 'Never grant unilateral concessions without an explicit reciprocal give.',
      },
      {
        id: 'lever-exec-escrow',
        title: 'Embed Automated Downside Protection / Escrow Triggers',
        category: 'downside-protection',
        diagnosis: 'Promises without financial skin in the game invite post-signing re-trading.',
        action: 'Attach escrow holdbacks, step-in rights, or break fees to critical performance obligations.',
        expectedImpact: 'Raises your minimax floor and deters opportunistic defection.',
        anchorMove: 'Propose symmetric mutual performance remedies so enforcement feels fair.',
        redLineToAvoid: 'Reject vague "commercially reasonable efforts" language on mission-critical deliverables.',
      },
      {
        id: 'lever-exec-batna',
        title: 'Make Your Walk-Away Alternative Visibly Credible',
        category: 'conditional-concession',
        diagnosis: 'Counterparts push aggressive demands when they believe you cannot walk away.',
        action: 'Fund concrete initial steps on your fallback plan and tie pausing that track to timely deal signature.',
        expectedImpact: 'Shifts counterpart beliefs immediately without provocative rhetoric.',
        anchorMove: 'Set an objective calendar milestone backed by operational readiness.',
        redLineToAvoid: 'Do not issue empty ultimatums you are unwilling to carry out.',
      },
    ],
  }
}

function getAnswerForDimension(
  dimension: InterviewDimension,
  questions: InterviewQuestion[],
  answers: Record<string, string>,
): string {
  const matchedQuestion = questions.find((q) => q.dimension === dimension)
  const byId = matchedQuestion ? answers[matchedQuestion.id] : undefined
  const byDim = answers[dimension]
  return (byId ?? byDim ?? '').trim()
}

function splitListEntries(raw: string): string[] {
  return raw
    .split(/[\n;,]+|\band\b/i)
    .map((part) => part.trim().replace(/^[-•*\d.)\s]+/, ''))
    .filter((part) => part.length >= 3)
    .slice(0, 4)
}

function parseTimeHorizon(rawAnswer: string, fallback: TimeHorizon): TimeHorizon {
  if (!rawAnswer.trim()) {
    return fallback
  }
  const lower = rawAnswer.toLowerCase()
  const oneShotSignals = [
    'one-shot',
    'one shot',
    'one-time',
    'one time',
    'one-off',
    'single transaction',
    'single deal',
    'final exit',
    'never again',
    'no repeat',
    'non-repeated',
    'walk away permanently',
  ]
  const repeatedSignals = [
    'repeat',
    'repeated',
    'iterated',
    'ongoing',
    'multi-year',
    'multiyear',
    'long-term',
    'recurring',
    'quarter',
    'annual',
    'phased',
    'tranche',
    'future',
    'relationship',
    'reputation',
  ]

  const hasOneShot = oneShotSignals.some((s) => lower.includes(s))
  const hasRepeated = repeatedSignals.some((s) => lower.includes(s))

  if (hasOneShot && !hasRepeated) {
    return 'one-shot'
  }
  if (hasRepeated && !hasOneShot) {
    return 'repeated'
  }
  if (hasOneShot && hasRepeated) {
    // Check whichever appears earlier in the user's answer
    const oneShotIndex = Math.min(
      ...oneShotSignals.map((s) => {
        const idx = lower.indexOf(s)
        return idx === -1 ? Number.POSITIVE_INFINITY : idx
      }),
    )
    const repeatedIndex = Math.min(
      ...repeatedSignals.map((s) => {
        const idx = lower.indexOf(s)
        return idx === -1 ? Number.POSITIVE_INFINITY : idx
      }),
    )
    return oneShotIndex < repeatedIndex ? 'one-shot' : 'repeated'
  }
  return fallback
}

function deriveTitleFromScenario(rawScenario: string, fallbackTitle: string): string {
  const cleaned = rawScenario.trim().replace(/\s+/g, ' ')
  if (!cleaned) {
    return fallbackTitle
  }
  const firstSentence = cleaned.split(/[.!?\n]/)[0]?.trim() ?? cleaned
  if (firstSentence.length <= 68) {
    return firstSentence.charAt(0).toUpperCase() + firstSentence.slice(1)
  }
  const truncated = firstSentence.slice(0, 64).replace(/\s+\S*$/, '')
  return `${truncated.charAt(0).toUpperCase() + truncated.slice(1)}…`
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return slug || 'scenario'
}

function synthesizeMockGameModel(
  rawScenario: string,
  questions: InterviewQuestion[],
  answers: Record<string, string>,
): GameModel {
  const vetoAnswer = getAnswerForDimension('veto-players', questions, answers)
  const incentivesAnswer = getAnswerForDimension('incentives', questions, answers)
  const batnaAnswer = getAnswerForDimension('batna', questions, answers)
  const credibilityAnswer = getAnswerForDimension('credibility', questions, answers)
  const horizonAnswer = getAnswerForDimension('time-horizon', questions, answers)

  const combinedText = [
    rawScenario,
    vetoAnswer,
    incentivesAnswer,
    batnaAnswer,
    credibilityAnswer,
  ].join(' ')
  const domain = detectScenarioDomain(combinedText)

  const baseTemplate =
    domain === 'vendor'
      ? getScenarioById('vendor-lock-in')
      : domain === 'ma'
        ? getScenarioById('ma-war')
        : domain === 'geopolitical'
          ? getScenarioById('geopolitical-ceasefire')
          : domain === 'labor'
            ? buildLaborBaseModel()
            : buildGenericExecutiveBaseModel()

  const model = cloneGameModel(baseTemplate ?? buildGenericExecutiveBaseModel())
  model.isClassicTemplate = false
  model.id = `custom-${domain}-${slugify(rawScenario)}`

  if (rawScenario.trim()) {
    model.title = deriveTitleFromScenario(rawScenario, model.title)
    model.subtitle = `AI-Synthesized ${model.archetypeLabel} Brief`
    model.summary = rawScenario.trim()
  }

  model.timeHorizon = parseTimeHorizon(horizonAnswer, model.timeHorizon)

  if (vetoAnswer) {
    const entries = splitListEntries(vetoAnswer)
    if (entries.length > 0) {
      const injectedVetos: VetoPlayer[] = entries.map((entry, idx) => {
        const lower = entry.toLowerCase()
        const alignedWith: VetoPlayer['alignedWith'] =
          lower.includes('our ') || lower.includes('my ') || lower.includes('internal')
            ? 'row'
            : lower.includes('their ') ||
                lower.includes('vendor') ||
                lower.includes('target') ||
                lower.includes('opponent') ||
                lower.includes('union') ||
                lower.includes('adversary')
              ? 'col'
              : 'external'
        return {
          id: `vp-intake-${idx + 1}`,
          name: entry.slice(0, 72),
          alignedWith,
          power: `Identified in strategic intake as an active ratification or escalation gatekeeper.`,
          redLine: `Must be accommodated before final terms lock (${entry.slice(0, 96)}).`,
        }
      })
      model.vetoPlayers = [...injectedVetos, ...model.vetoPlayers.slice(0, 1)]
    }
  }

  if (incentivesAnswer) {
    const entries = splitListEntries(incentivesAnswer)
    if (entries.length > 0) {
      const injectedIncentives: Incentive[] = entries.map((entry, idx) => {
        const lower = entry.toLowerCase()
        const player: Incentive['player'] =
          lower.includes('they ') ||
          lower.includes('their ') ||
          lower.includes('opponent') ||
          lower.includes('vendor') ||
          lower.includes('target') ||
          lower.includes('adversary') ||
          idx % 2 === 1
            ? 'col'
            : 'row'
        const nonMonetary =
          /reputation|legacy|face|ego|security|survival|sovereign|brand|uptime|morale|seat|politics|trust|opti/i.test(
            entry,
          )
        return {
          id: `inc-intake-${idx + 1}`,
          player,
          label: entry.slice(0, 64),
          weight: idx < 2 ? 'primary' : 'secondary',
          nonMonetary,
          description: `Captured from strategic intake: ${entry}`,
        }
      })
      model.incentives = [...injectedIncentives, ...model.incentives.slice(0, 2)]
    }
  }

  if (batnaAnswer) {
    const versusSplit = batnaAnswer.split(/\bvs\.?\b|\bversus\b|;/i).map((s) => s.trim())
    if (versusSplit.length >= 2 && versusSplit[0] && versusSplit[1]) {
      model.rowPlayer.batna = versusSplit[0]
      model.colPlayer.batna = versusSplit[1]
    } else {
      model.rowPlayer.batna = batnaAnswer
    }
  }

  if (credibilityAnswer) {
    model.credibilityNotes = [
      `Intake Credibility Assessment: ${credibilityAnswer}`,
      ...model.credibilityNotes.slice(0, 2),
    ]
  }

  if (horizonAnswer) {
    const horizonNote =
      model.timeHorizon === 'repeated'
        ? `Repeated-play horizon confirmed (${horizonAnswer}): staged milestones, reciprocity, and shadow-of-the-future leverage apply.`
        : `One-shot horizon confirmed (${horizonAnswer}): do not rely on post-close goodwill—lock enforcement into upfront escrow and closing covenants.`
    model.credibilityNotes = [...model.credibilityNotes, horizonNote]
  }

  // Tailor first lever diagnosis with user's specific BATNA or horizon context
  if (model.levers.length > 0) {
    const leadLever = model.levers[0]
    if (model.timeHorizon === 'one-shot') {
      leadLever.diagnosis = `One-shot commitment risk: ${leadLever.diagnosis}`
    } else if (batnaAnswer) {
      leadLever.diagnosis = `${leadLever.diagnosis} Grounded in BATNA: ${batnaAnswer.slice(0, 120)}.`
    }
  }

  return model
}

const VALID_ARCHETYPES: ReadonlySet<GameArchetype> = new Set([
  'prisoners-dilemma',
  'chicken-brinkmanship',
  'stag-hunt',
  'battle-of-sexes',
  'matching-pennies',
  'pascals-wager',
  'commitment-problem',
  'asymmetric-negotiation',
  'custom',
])

const VALID_LEVER_CATEGORIES: ReadonlySet<LeverCategory> = new Set([
  'side-payment',
  'conditional-concession',
  'phased-milestone',
  'third-party-guarantor',
  'downside-protection',
  'framing',
])

const VALID_CONFIDENCE: ReadonlySet<ConfidenceLevel> = new Set(['low', 'medium', 'high'])

function normalizeStrategies(raw: unknown, prefix: 'r' | 'c', fallback: Strategy[]): Strategy[] {
  if (!Array.isArray(raw)) {
    return fallback
  }
  const normalized: Strategy[] = []
  for (let i = 0; i < Math.min(raw.length, 5); i += 1) {
    const item = raw[i]
    if (typeof item === 'object' && item !== null) {
      const rec = item as Record<string, unknown>
      const label = typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : null
      if (label) {
        normalized.push({
          id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `${prefix}${i + 1}`,
          label,
          ...(typeof rec.summary === 'string' && rec.summary.trim()
            ? { summary: rec.summary.trim() }
            : {}),
        })
      }
    }
  }
  return normalized.length >= 2 ? normalized : fallback
}

function normalizeRange(raw: unknown, expectedFallback: number): PayoffRange | undefined {
  if (typeof raw !== 'object' || raw === null) {
    return undefined
  }
  const rec = raw as Record<string, unknown>
  const min = typeof rec.min === 'number' && Number.isFinite(rec.min) ? rec.min : expectedFallback - 5
  const max = typeof rec.max === 'number' && Number.isFinite(rec.max) ? rec.max : expectedFallback + 5
  const expected =
    typeof rec.expected === 'number' && Number.isFinite(rec.expected)
      ? rec.expected
      : expectedFallback
  const confidence: ConfidenceLevel =
    typeof rec.confidence === 'string' && VALID_CONFIDENCE.has(rec.confidence as ConfidenceLevel)
      ? (rec.confidence as ConfidenceLevel)
      : 'medium'
  return {
    min: Math.min(min, expected, max),
    max: Math.max(min, expected, max),
    expected,
    confidence,
  }
}

function normalizePayoffMatrix(
  raw: unknown,
  rowCount: number,
  colCount: number,
  fallback: PayoffCell[][],
): PayoffCell[][] {
  const matrix: PayoffCell[][] = []
  const rawRows = Array.isArray(raw) ? raw : []

  for (let r = 0; r < rowCount; r += 1) {
    const rowCells: PayoffCell[] = []
    const rawRow = Array.isArray(rawRows[r]) ? (rawRows[r] as unknown[]) : []
    for (let c = 0; c < colCount; c += 1) {
      const rawCell = rawRow[c]
      const fallbackCell = fallback[r]?.[c] ?? { rowPayoff: 0, colPayoff: 0, confidence: 'medium' }
      if (typeof rawCell === 'object' && rawCell !== null) {
        const rec = rawCell as Record<string, unknown>
        const rowPayoff =
          typeof rec.rowPayoff === 'number' && Number.isFinite(rec.rowPayoff)
            ? rec.rowPayoff
            : fallbackCell.rowPayoff
        const colPayoff =
          typeof rec.colPayoff === 'number' && Number.isFinite(rec.colPayoff)
            ? rec.colPayoff
            : fallbackCell.colPayoff
        const rowRange = normalizeRange(rec.rowRange, rowPayoff)
        const colRange = normalizeRange(rec.colRange, colPayoff)
        const confidence: ConfidenceLevel =
          typeof rec.confidence === 'string' &&
          VALID_CONFIDENCE.has(rec.confidence as ConfidenceLevel)
            ? (rec.confidence as ConfidenceLevel)
            : (fallbackCell.confidence ?? 'medium')
        rowCells.push({
          rowPayoff,
          colPayoff,
          ...(rowRange ? { rowRange } : {}),
          ...(colRange ? { colRange } : {}),
          confidence,
          ...(typeof rec.note === 'string' && rec.note.trim() ? { note: rec.note.trim() } : {}),
        })
      } else {
        rowCells.push({ ...fallbackCell })
      }
    }
    matrix.push(rowCells)
  }

  return matrix
}

function normalizeSliders(
  raw: unknown,
  rowCount: number,
  colCount: number,
  fallback: SensitivitySlider[],
): SensitivitySlider[] {
  if (!Array.isArray(raw)) {
    return fallback
  }
  const result: SensitivitySlider[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (typeof item !== 'object' || item === null) {
      continue
    }
    const rec = item as Record<string, unknown>
    const label = typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : null
    const min = typeof rec.min === 'number' && Number.isFinite(rec.min) ? rec.min : -10
    const max = typeof rec.max === 'number' && Number.isFinite(rec.max) ? rec.max : 10
    if (!label || max <= min) {
      continue
    }
    const step =
      typeof rec.step === 'number' && Number.isFinite(rec.step) && rec.step > 0 ? rec.step : 1
    const rawDefault =
      typeof rec.defaultValue === 'number' && Number.isFinite(rec.defaultValue)
        ? rec.defaultValue
        : min
    const defaultValue = Math.min(max, Math.max(min, rawDefault))
    const rawImpacts = Array.isArray(rec.impacts) ? rec.impacts : []
    const impacts: SliderImpact[] = []
    for (const imp of rawImpacts) {
      if (typeof imp !== 'object' || imp === null) {
        continue
      }
      const impRec = imp as Record<string, unknown>
      const rowIndex =
        typeof impRec.rowIndex === 'number' &&
        Number.isInteger(impRec.rowIndex) &&
        impRec.rowIndex >= 0 &&
        impRec.rowIndex < rowCount
          ? impRec.rowIndex
          : undefined
      const colIndex =
        typeof impRec.colIndex === 'number' &&
        Number.isInteger(impRec.colIndex) &&
        impRec.colIndex >= 0 &&
        impRec.colIndex < colCount
          ? impRec.colIndex
          : undefined
      const rowDeltaPerUnit =
        typeof impRec.rowDeltaPerUnit === 'number' && Number.isFinite(impRec.rowDeltaPerUnit)
          ? impRec.rowDeltaPerUnit
          : undefined
      const colDeltaPerUnit =
        typeof impRec.colDeltaPerUnit === 'number' && Number.isFinite(impRec.colDeltaPerUnit)
          ? impRec.colDeltaPerUnit
          : undefined
      if (rowDeltaPerUnit !== undefined || colDeltaPerUnit !== undefined) {
        impacts.push({
          ...(rowIndex !== undefined ? { rowIndex } : {}),
          ...(colIndex !== undefined ? { colIndex } : {}),
          ...(rowDeltaPerUnit !== undefined ? { rowDeltaPerUnit } : {}),
          ...(colDeltaPerUnit !== undefined ? { colDeltaPerUnit } : {}),
        })
      }
    }
    if (impacts.length === 0) {
      continue
    }
    result.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `slider-${i + 1}`,
      label,
      description:
        typeof rec.description === 'string' && rec.description.trim()
          ? rec.description.trim()
          : 'Adjusts key strategic assumptions across the payoff matrix.',
      min,
      max,
      step,
      defaultValue,
      ...(typeof rec.unit === 'string' && rec.unit.trim() ? { unit: rec.unit.trim() } : {}),
      ...(typeof rec.lowLabel === 'string' && rec.lowLabel.trim()
        ? { lowLabel: rec.lowLabel.trim() }
        : {}),
      ...(typeof rec.highLabel === 'string' && rec.highLabel.trim()
        ? { highLabel: rec.highLabel.trim() }
        : {}),
      impacts,
    })
  }
  return result.length > 0 ? result : fallback
}

function normalizeLevers(raw: unknown, fallback: Lever[]): Lever[] {
  if (!Array.isArray(raw)) {
    return fallback
  }
  const result: Lever[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (typeof item !== 'object' || item === null) {
      continue
    }
    const rec = item as Record<string, unknown>
    const title = typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : null
    const action = typeof rec.action === 'string' && rec.action.trim() ? rec.action.trim() : null
    if (!title || !action) {
      continue
    }
    const category: LeverCategory =
      typeof rec.category === 'string' && VALID_LEVER_CATEGORIES.has(rec.category as LeverCategory)
        ? (rec.category as LeverCategory)
        : 'phased-milestone'
    result.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `lever-${i + 1}`,
      title,
      category,
      diagnosis:
        typeof rec.diagnosis === 'string' && rec.diagnosis.trim()
          ? rec.diagnosis.trim()
          : 'Addresses structural equilibrium friction in the current payoff matrix.',
      action,
      expectedImpact:
        typeof rec.expectedImpact === 'string' && rec.expectedImpact.trim()
          ? rec.expectedImpact.trim()
          : 'Improves risk-adjusted equilibrium stability.',
      ...(typeof rec.anchorMove === 'string' && rec.anchorMove.trim()
        ? { anchorMove: rec.anchorMove.trim() }
        : {}),
      ...(typeof rec.redLineToAvoid === 'string' && rec.redLineToAvoid.trim()
        ? { redLineToAvoid: rec.redLineToAvoid.trim() }
        : {}),
    })
  }
  return result.length > 0 ? result : fallback
}

function normalizeLiveGameModel(raw: unknown, fallback: GameModel): GameModel {
  if (typeof raw !== 'object' || raw === null) {
    return fallback
  }
  const rec = raw as Record<string, unknown>
  const rowStrategies = normalizeStrategies(rec.rowStrategies, 'r', fallback.rowStrategies)
  const colStrategies = normalizeStrategies(rec.colStrategies, 'c', fallback.colStrategies)
  const payoffs = normalizePayoffMatrix(
    rec.payoffs,
    rowStrategies.length,
    colStrategies.length,
    fallback.payoffs,
  )

  const rawRowPlayer =
    typeof rec.rowPlayer === 'object' && rec.rowPlayer !== null
      ? (rec.rowPlayer as Record<string, unknown>)
      : {}
  const rawColPlayer =
    typeof rec.colPlayer === 'object' && rec.colPlayer !== null
      ? (rec.colPlayer as Record<string, unknown>)
      : {}

  const archetype: GameArchetype =
    typeof rec.archetype === 'string' && VALID_ARCHETYPES.has(rec.archetype as GameArchetype)
      ? (rec.archetype as GameArchetype)
      : fallback.archetype

  const timeHorizon: TimeHorizon =
    rec.timeHorizon === 'one-shot' || rec.timeHorizon === 'repeated'
      ? rec.timeHorizon
      : fallback.timeHorizon

  const vetoPlayers: VetoPlayer[] = Array.isArray(rec.vetoPlayers)
    ? rec.vetoPlayers
        .filter((v): v is Record<string, unknown> => typeof v === 'object' && v !== null)
        .map((v, idx): VetoPlayer => {
          const aligned =
            v.alignedWith === 'row' || v.alignedWith === 'col' || v.alignedWith === 'external'
              ? v.alignedWith
              : 'external'
          return {
            id: typeof v.id === 'string' && v.id.trim() ? v.id.trim() : `vp-${idx + 1}`,
            name: typeof v.name === 'string' && v.name.trim() ? v.name.trim() : `Stakeholder ${idx + 1}`,
            alignedWith: aligned,
            power:
              typeof v.power === 'string' && v.power.trim()
                ? v.power.trim()
                : 'Can block ratification or escalate costs.',
            redLine:
              typeof v.redLine === 'string' && v.redLine.trim()
                ? v.redLine.trim()
                : 'Requires clear alignment with stakeholder mandate.',
          }
        })
    : fallback.vetoPlayers

  const incentives: Incentive[] = Array.isArray(rec.incentives)
    ? rec.incentives
        .filter((i): i is Record<string, unknown> => typeof i === 'object' && i !== null)
        .map((item, idx): Incentive => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `inc-${idx + 1}`,
          player: item.player === 'col' ? 'col' : 'row',
          label:
            typeof item.label === 'string' && item.label.trim()
              ? item.label.trim()
              : `Incentive ${idx + 1}`,
          weight: item.weight === 'secondary' ? 'secondary' : 'primary',
          nonMonetary: Boolean(item.nonMonetary),
          description:
            typeof item.description === 'string' && item.description.trim()
              ? item.description.trim()
              : 'Core strategic driver.',
        }))
    : fallback.incentives

  const credibilityNotes = Array.isArray(rec.credibilityNotes)
    ? rec.credibilityNotes.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
    : fallback.credibilityNotes

  return {
    id: typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : fallback.id,
    title: typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : fallback.title,
    subtitle:
      typeof rec.subtitle === 'string' && rec.subtitle.trim()
        ? rec.subtitle.trim()
        : fallback.subtitle,
    summary:
      typeof rec.summary === 'string' && rec.summary.trim() ? rec.summary.trim() : fallback.summary,
    archetype,
    archetypeLabel:
      typeof rec.archetypeLabel === 'string' && rec.archetypeLabel.trim()
        ? rec.archetypeLabel.trim()
        : fallback.archetypeLabel,
    timeHorizon,
    isClassicTemplate: false,
    rowPlayer: {
      id: 'row',
      name:
        typeof rawRowPlayer.name === 'string' && rawRowPlayer.name.trim()
          ? rawRowPlayer.name.trim()
          : fallback.rowPlayer.name,
      role:
        typeof rawRowPlayer.role === 'string' && rawRowPlayer.role.trim()
          ? rawRowPlayer.role.trim()
          : fallback.rowPlayer.role,
      batna:
        typeof rawRowPlayer.batna === 'string' && rawRowPlayer.batna.trim()
          ? rawRowPlayer.batna.trim()
          : fallback.rowPlayer.batna,
    },
    colPlayer: {
      id: 'col',
      name:
        typeof rawColPlayer.name === 'string' && rawColPlayer.name.trim()
          ? rawColPlayer.name.trim()
          : fallback.colPlayer.name,
      role:
        typeof rawColPlayer.role === 'string' && rawColPlayer.role.trim()
          ? rawColPlayer.role.trim()
          : fallback.colPlayer.role,
      batna:
        typeof rawColPlayer.batna === 'string' && rawColPlayer.batna.trim()
          ? rawColPlayer.batna.trim()
          : fallback.colPlayer.batna,
    },
    rowStrategies,
    colStrategies,
    payoffs,
    vetoPlayers: vetoPlayers.length > 0 ? vetoPlayers : fallback.vetoPlayers,
    incentives: incentives.length > 0 ? incentives : fallback.incentives,
    credibilityNotes: credibilityNotes.length > 0 ? credibilityNotes : fallback.credibilityNotes,
    sliders: normalizeSliders(rec.sliders, rowStrategies.length, colStrategies.length, fallback.sliders),
    levers: normalizeLevers(rec.levers, fallback.levers),
  }
}

export async function generateGameModelFromIntake(
  rawScenario: string,
  questions: InterviewQuestion[],
  answers: Record<string, string>,
  aiConfig: AiConfig,
): Promise<GameModel> {
  const mockModel = synthesizeMockGameModel(rawScenario, questions, answers)

  if (!isLiveConfigured(aiConfig)) {
    return mockModel
  }

  const qaBlock = questions
    .map((q) => {
      const ans = getAnswerForDimension(q.dimension, questions, answers) || '(not specified)'
      return `- [${q.dimension}] ${q.prompt}\n  Answer: ${ans}`
    })
    .join('\n')

  const systemPrompt = [
    'You are an executive Game Theory Strategist converting an intake interview into a rigorous strategic GameModel JSON object.',
    'Return ONLY a single valid JSON object matching the GameModel schema:',
    '- id, title, subtitle, summary, archetype (one of prisoners-dilemma | chicken-brinkmanship | stag-hunt | battle-of-sexes | matching-pennies | pascals-wager | commitment-problem | asymmetric-negotiation | custom), archetypeLabel, timeHorizon ("one-shot" | "repeated").',
    '- rowPlayer & colPlayer: { id: "row"|"col", name, role, batna }.',
    '- rowStrategies (2 to 4 strategies) & colStrategies (2 to 3 strategies): [{ id, label, summary }].',
    '- payoffs: rectangular 2D array payoffs[rowIndex][colIndex] with { rowPayoff: number, colPayoff: number, rowRange: {min,max,expected,confidence}, colRange: {min,max,expected,confidence}, confidence: "low"|"medium"|"high", note: string }.',
    '- vetoPlayers: [{ id, name, alignedWith: "row"|"col"|"external", power, redLine }].',
    '- incentives: [{ id, player: "row"|"col", label, weight: "primary"|"secondary", nonMonetary: boolean, description }].',
    '- credibilityNotes: string[].',
    '- sliders: 3 sensitivity sliders with realistic numeric impacts [{ rowIndex?, colIndex?, rowDeltaPerUnit?, colDeltaPerUnit? }] capable of shifting best responses.',
    '- levers: 4 concrete strategic Lever cards with category (side-payment | conditional-concession | phased-milestone | third-party-guarantor | downside-protection | framing), diagnosis, action, expectedImpact, anchorMove, redLineToAvoid.',
  ].join('\n')

  const userPrompt = `Scenario:\n${rawScenario}\n\nInterview Q&A:\n${qaBlock}\n\nSynthesize the complete GameModel JSON.`

  const payload = await callLiveLlmJson(aiConfig, systemPrompt, userPrompt)
  return normalizeLiveGameModel(payload, mockModel)
}

type ProposalStance = 'ultimatum' | 'concession' | 'structured' | 'price-only' | 'generic'

function classifyProposal(proposal: string): ProposalStance {
  const lower = proposal.toLowerCase()

  if (
    /\b(escrow|milestone|phased|tranche|conditional|verify|verification|monitor|guarantor|earnout|cvr|indexed|snap-back|snapback|breakup fee|clawback|bridge|board seat|vice chair|consign)\b/.test(
      lower,
    )
  ) {
    return 'structured'
  }

  if (
    /\b(ultimatum|walk away|final offer|take it or leave|deadline|hostile|sue|litigat|cancel|cut off|escalate|force|threat|refuse|zero compromise|reject)\b/.test(
      lower,
    )
  ) {
    return 'ultimatum'
  }

  if (
    /\b(concede|accept your|agree to your|give in|full exclusivity|yield|meet halfway|drop our|waive|sign whatever|cave)\b/.test(
      lower,
    )
  ) {
    return 'concession'
  }

  if (/\b(price|percent|%|margin|cost|dollar|\$|discount|fee|rate|budget|cheap|money)\b/.test(lower)) {
    return 'price-only'
  }

  return 'generic'
}

function formatEquilibriaSummary(model: GameModel, solverResult: SolverResult): string {
  if (solverResult.pureEquilibria.length === 0) {
    return 'no pure Nash equilibrium (pure cycling/mixed-strategy instability)'
  }
  return solverResult.pureEquilibria
    .map((eq) => {
      const rLabel = model.rowStrategies[eq.row]?.label ?? `Row ${eq.row + 1}`
      const cLabel = model.colStrategies[eq.col]?.label ?? `Col ${eq.col + 1}`
      const cell = model.payoffs[eq.row]?.[eq.col]
      const scores = cell ? ` (${cell.rowPayoff} / ${cell.colPayoff})` : ''
      return `"${rLabel}" vs. "${cLabel}"${scores}`
    })
    .join(' and ')
}

function buildMockRedTeamPushback(
  proposal: string,
  model: GameModel,
  solverResult: SolverResult,
  history: RedTeamMessage[],
): RedTeamMessage {
  const stance = classifyProposal(proposal)
  const colName = model.colPlayer.name
  const colBatna = model.colPlayer.batna ?? 'our fallback commercial alternative'
  const rowBatna = model.rowPlayer.batna ?? 'your current walk-away fallback'

  const colIncentives = model.incentives.filter((i) => i.player === 'col')
  const primaryColIncentive =
    colIncentives.find((i) => i.weight === 'primary') ?? colIncentives[0] ?? model.incentives[0]
  const nonMonetaryColIncentive =
    colIncentives.find((i) => i.nonMonetary) ?? primaryColIncentive

  const colVeto =
    model.vetoPlayers.find((v) => v.alignedWith === 'col') ??
    model.vetoPlayers.find((v) => v.alignedWith === 'external') ??
    model.vetoPlayers[0]

  const equilibriaText = formatEquilibriaSummary(model, solverResult)
  const rowMinimax = solverResult.robustness?.rowMinimax ?? null
  const firstDominance = solverResult.dominanceSteps[0] ?? null
  const bestColStrategy =
    solverResult.pureEquilibria.length > 0
      ? (model.colStrategies[solverResult.pureEquilibria[0].col]?.label ??
        model.colStrategies[0]?.label ??
        'our aggressive baseline')
      : (model.colStrategies[0]?.label ?? 'our aggressive baseline')
  const recommendedLever = model.levers[0]
  const priorTurns = history.filter((m) => m.role === 'operator').length

  const escalationPrefix =
    priorTurns >= 2
      ? `We have now gone ${priorTurns + 1} rounds on this, and your position still has not solved our core constraint. `
      : ''

  let content: string
  let exposedWeaknesses: string[]
  let counterMove: string
  let recommendedCounter: string

  switch (stance) {
    case 'ultimatum': {
      content = [
        `${escalationPrefix}Speaking as ${colName}: your ultimatum reads like classic cheap talk. We know your fallback ("${rowBatna}") carries real near-term pain${
          rowMinimax
            ? `, and your own worst-case downside floor sits at ${rowMinimax.guaranteedPayoff} even under "${rowMinimax.strategyLabel}"`
            : ''
        }.`,
        `Meanwhile, our BATNA is clear: ${colBatna}. Until you put verifiable, costly proof on the table—not verbal deadlines—our equilibrium math (${equilibriaText}) still rewards standing firm on "${bestColStrategy}".${
          colVeto
            ? ` Even if I wanted to blink, ${colVeto.name} will veto any retreat that crosses their red line: "${colVeto.redLine}".`
            : ''
        }`,
      ].join('\n\n')

      exposedWeaknesses = [
        `Credibility gap: Issuing an ultimatum without observable proof (funded deposits, signed alternatives, or escrowed triggers) invites ${colName} to call your bluff.`,
        rowMinimax
          ? `Asymmetric downside exposure: Your minimax floor is ${rowMinimax.guaranteedPayoff} ("${rowMinimax.strategyLabel}"), which ${colName} believes you cannot stomach if deadlock drags on.`
          : `Escalation risk: Hard deadlines without a face-saving off-ramp trigger defensive retaliation.`,
        colVeto
          ? `Unaddressed veto player: ${colVeto.name} (${colVeto.redLine}) cannot ratify a visible capitulation.`
          : `Missing off-ramp: Threatening without a structured off-ramp locks both sides into mutual value destruction.`,
      ]

      counterMove = `Call the bluff by holding firm on "${bestColStrategy}", testing your cost-of-delay clock while quietly preparing our fallback (${colBatna}).`

      recommendedCounter = recommendedLever
        ? `Replace verbal threats with observable commitment: ${recommendedLever.title} — ${recommendedLever.anchorMove ?? recommendedLever.action}`
        : `Pair credible BATNA preparation with a face-saving phased bridge so ${colName} can pivot without internal veto backlash.`
      break
    }

    case 'concession': {
      content = [
        `${escalationPrefix}Speaking as ${colName}: we appreciate your willingness to move quickly toward our terms—and frankly, that confirms our read of your urgency. If you are already prepared to concede without staged protections, we have zero incentive to leave upside on the table.`,
        `Before we sign, ${
          colVeto ? `${colVeto.name} will require` : 'our leadership will require'
        } locking in our core priority (${
          primaryColIncentive?.label ?? 'maximum economic surplus'
        }) with binding multi-period covenants and zero unilateral exit clauses. Right now the matrix (${equilibriaText}) tilts heavily in our favor.`,
      ].join('\n\n')

      exposedWeaknesses = [
        `Premature unilateral concession: Giving ground without extracting reciprocal milestones signals panic and encourages ${colName} to add secondary demands.`,
        firstDominance
          ? `Dominance vulnerability: Solver analysis flags a ${firstDominance.kind}ly dominated move (${firstDominance.rationale})—do not lock into an inferior branch.`
          : `Left surplus on the table: Unconditional concessions fail to trade ${colName}’s non-monetary priorities (${nonMonetaryColIncentive?.label ?? 'certainty'}) for price or risk relief.`,
        `No downside protection: Signing without escrow, step-in rights, or reversible tranches leaves you exposed to future hold-up.`,
      ]

      counterMove = `Pocket your concession immediately, then attach lock-in exclusivity and stricter penalty terms before releasing final signature.`

      recommendedCounter = recommendedLever
        ? `Pull back the unconditional offer and re-anchor with a conditional trade: ${recommendedLever.title}. ${recommendedLever.redLineToAvoid ? `Red line to avoid: ${recommendedLever.redLineToAvoid}` : ''}`
        : `Convert every concession into an explicit "if-then" conditional exchange tied to verifiable milestones.`
      break
    }

    case 'structured': {
      content = [
        `${escalationPrefix}Speaking as ${colName}: a phased, conditional structure is the first proposal we actually have to take seriously—it directly targets our incentive around "${
          primaryColIncentive?.label ?? 'predictable value'
        }".`,
        `Here is where I am going to push back hard, though: who controls the breach trigger, and what prevents your side from using the initial milestone window purely to build your exit option ("${rowBatna}") and squeeze us in Phase 2?${
          colVeto
            ? ` Remember, ${colVeto.name} enforces a hard red line: "${colVeto.redLine}".`
            : ''
        } If we move off "${bestColStrategy}", we need symmetric commitments and objective third-party verification—not one-sided optionality.`,
      ].join('\n\n')

      exposedWeaknesses = [
        `Trigger-attribution dispute: ${colName} will contest subjective milestone definitions unless verification criteria are objective and third-party audited.`,
        colVeto
          ? `Veto-player ratification gap: Your structure still needs explicit framing so ${colVeto.name} can defend it as a win ("${colVeto.redLine}").`
          : `Phase-2 commitment fear: ${colName} worries you will exploit Phase 1 solely to strengthen your walk-away leverage.`,
        `Baseline gravity: Until the mechanism measurably changes payoffs, equilibrium pull remains anchored at ${equilibriaText}.`,
      ]

      counterMove = `Accept the phased framework in principle, but counter-propose narrow breach definitions, higher upfront floor commitments, and mutual veto over third-party monitors.`

      recommendedCounter =
        model.levers[1]
          ? `Close the loop with ${model.levers[1].title}: ${model.levers[1].anchorMove ?? model.levers[1].action}`
          : `Lock objective, automated verification metrics into the term sheet while offering a clear face-saving win for ${colVeto?.name ?? colName}.`
      break
    }

    case 'price-only': {
      content = [
        `${escalationPrefix}Speaking as ${colName}: you are arguing purely over headline price/numbers while completely missing what actually governs our room. Our decision is driven by ${
          nonMonetaryColIncentive
            ? `"${nonMonetaryColIncentive.label}" (${nonMonetaryColIncentive.description})`
            : 'structural certainty and stakeholder optics'
        }.`,
        `Given our BATNA (${colBatna}), shaving a few points off price alone does nothing to satisfy ${
          colVeto ? colVeto.name : 'our internal decision-makers'
        }. At the current payoff structure (${equilibriaText}), we are better off holding our position than accepting a pure price haircut.`,
      ].join('\n\n')

      exposedWeaknesses = [
        `Single-issue tunnel vision: Arguing purely over price turns the negotiation into a zero-sum tug-of-war where ${colName} leans on "${bestColStrategy}".`,
        nonMonetaryColIncentive
          ? `Missed non-monetary lever: You haven’t leveraged ${colName}’s core driver ("${nonMonetaryColIncentive.label}") as low-cost currency.`
          : `Unmapped stakeholder optics: Proposal ignores what ${colName}’s principals need to report internally.`,
        colVeto
          ? `Veto exposure: ${colVeto.name} can reject a price-only compromise if "${colVeto.redLine}" remains unresolved.`
          : `Unchanged equilibrium incentives: Price haggling alone does not alter the underlying payoff dominance.`,
      ]

      counterMove = `Reject the price-only counter outright and re-anchor on our original headline demand, citing "${colBatna}".`

      recommendedCounter =
        model.levers.find((l) => l.category === 'side-payment' || l.category === 'framing')
          ?.anchorMove ??
        `Expand the pie: trade non-monetary certainty (${nonMonetaryColIncentive?.label ?? 'optics/volume stability'}) for meaningful economic concessions.`
      break
    }

    default: {
      content = [
        `${escalationPrefix}Speaking as ${colName}: your proposal is too open-ended to move us off our best response ("${bestColStrategy}"). From our seat, the current equilibrium (${equilibriaText}) still favors holding firm while we lean on our BATNA: ${colBatna}.`,
        `${
          colVeto
            ? `Before we entertain any compromise, you need to address ${colVeto.name}’s red line ("${colVeto.redLine}") and speak directly to our primary priority: ${primaryColIncentive?.label ?? 'certainty and upside'}.`
            : `Show us a concrete, enforceable package that improves on our fallback and addresses "${primaryColIncentive?.label ?? 'our core incentive'}".`
        }${
          firstDominance
            ? ` We also see clearly that your weaker option is ${firstDominance.kind}ly dominated (${firstDominance.rationale}), which narrows your real choices.`
            : ''
        }`,
      ].join('\n\n')

      exposedWeaknesses = [
        `Insufficient equilibrium shift: The proposal does not yet alter ${colName}’s payoff incentives relative to ${equilibriaText}.`,
        rowMinimax
          ? `Downside floor pressure: Your minimax guarantee is ${rowMinimax.guaranteedPayoff} via "${rowMinimax.strategyLabel}"—clarify how this offer protects that floor.`
          : `Undefined enforcement mechanics: Without concrete milestones or escrow, ${colName} treats commitments as reversible.`,
        colVeto
          ? `Silent veto player: Proposal does not give ${colVeto.name} a clear reason to ratify.`
          : `Missing trade currency: Proposal does not package non-monetary incentives with economic asks.`,
      ]

      counterMove = `Stall for time while maintaining "${bestColStrategy}" and probing whether your deadline pressure forces a unilateral concession.`

      recommendedCounter = recommendedLever
        ? `Make a crisp, mechanism-backed counter: ${recommendedLever.title} — ${recommendedLever.anchorMove ?? recommendedLever.action}`
        : `Anchor on a concrete phased proposal with verifiable milestones, escrow downside protection, and explicit framing for ${colName}’s veto players.`
      break
    }
  }

  return {
    id: `rt-counterpart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'counterpart',
    content,
    timestamp: new Date().toISOString(),
    exposedWeaknesses,
    counterMove,
    recommendedCounter,
  }
}

export async function simulateRedTeamPushback(
  proposal: string,
  model: GameModel,
  solverResult: SolverResult,
  history: RedTeamMessage[],
  aiConfig: AiConfig,
): Promise<RedTeamMessage> {
  const trimmedProposal = proposal.trim()
  const fallback = buildMockRedTeamPushback(
    trimmedProposal || 'We propose reopening discussions on balanced terms.',
    model,
    solverResult,
    history,
  )

  if (!isLiveConfigured(aiConfig)) {
    return fallback
  }

  const matrixSummary = model.rowStrategies
    .map((rowStrat, rIdx) => {
      const cells = model.colStrategies
        .map((colStrat, cIdx) => {
          const cell = model.payoffs[rIdx]?.[cIdx]
          return `${colStrat.label}: (${cell?.rowPayoff ?? 0}, ${cell?.colPayoff ?? 0})`
        })
        .join(' | ')
      return `- ${rowStrat.label} => ${cells}`
    })
    .join('\n')

  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'operator' ? model.rowPlayer.name : model.colPlayer.name}: ${m.content}`)
    .join('\n')

  const systemPrompt = [
    `You are an adversarial Red-Team executive roleplaying strictly as "${model.colPlayer.name}" (${model.colPlayer.role ?? 'Counterpart'}).`,
    'Stay ruthlessly grounded in your payoff matrix, BATNA, veto players, and solver equilibria. Expose cheap talk, blind spots, and unaddressed veto red lines.',
    'Return ONLY a single valid JSON object with keys:',
    '- content: string (sharp 2-paragraph in-character pushback)',
    '- exposedWeaknesses: string[] (2 to 3 specific blind spots exposed in the user proposal)',
    '- counterMove: string (the exact tactical counter-move you execute next)',
    '- recommendedCounter: string (concise coaching note for the operator on how to counter your pushback)',
  ].join('\n')

  const userPrompt = [
    `Scenario: ${model.title} (${model.archetypeLabel}, ${model.timeHorizon})`,
    `Your BATNA (${model.colPlayer.name}): ${model.colPlayer.batna ?? 'Unspecified'}`,
    `Operator BATNA (${model.rowPlayer.name}): ${model.rowPlayer.batna ?? 'Unspecified'}`,
    `Veto Players: ${model.vetoPlayers.map((v) => `${v.name} [${v.alignedWith}] redLine=${v.redLine}`).join('; ')}`,
    `Incentives: ${model.incentives.map((i) => `${i.player}:${i.label}${i.nonMonetary ? ' (non-monetary)' : ''}`).join('; ')}`,
    `Payoff Matrix (row, col):\n${matrixSummary}`,
    `Pure Equilibria: ${formatEquilibriaSummary(model, solverResult)}`,
    `Dominance Steps: ${solverResult.dominanceSteps.map((d) => d.rationale).join('; ') || 'None'}`,
    `Operator Minimax: ${solverResult.robustness?.rowMinimax ? `${solverResult.robustness.rowMinimax.strategyLabel} (${solverResult.robustness.rowMinimax.guaranteedPayoff})` : 'N/A'}`,
    recentHistory ? `Prior Red-Team Exchange:\n${recentHistory}` : '',
    `Operator's Latest Proposal:\n${trimmedProposal}`,
  ]
    .filter(Boolean)
    .join('\n\n')

  const payload = await callLiveLlmJson(aiConfig, systemPrompt, userPrompt)
  if (typeof payload !== 'object' || payload === null) {
    return fallback
  }
  const rec = payload as Record<string, unknown>

  const content =
    typeof rec.content === 'string' && rec.content.trim() ? rec.content.trim() : fallback.content
  const exposedWeaknesses = Array.isArray(rec.exposedWeaknesses)
    ? rec.exposedWeaknesses
        .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
        .slice(0, 4)
    : fallback.exposedWeaknesses
  const counterMove =
    typeof rec.counterMove === 'string' && rec.counterMove.trim()
      ? rec.counterMove.trim()
      : fallback.counterMove
  const recommendedCounter =
    typeof rec.recommendedCounter === 'string' && rec.recommendedCounter.trim()
      ? rec.recommendedCounter.trim()
      : fallback.recommendedCounter

  return {
    id: `rt-counterpart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'counterpart',
    content,
    timestamp: new Date().toISOString(),
    exposedWeaknesses:
      exposedWeaknesses && exposedWeaknesses.length > 0
        ? exposedWeaknesses
        : fallback.exposedWeaknesses,
    counterMove,
    recommendedCounter,
  }
}
