import { describe, expect, it } from 'vitest'
import { getScenarioById } from '../../services/mockScenarios.ts'
import { applySliderOverrides, solveGame } from '../../solver/index.ts'
import {
  buildExportFilename,
  decodeShareableHash,
  encodeShareableUrl,
  parseImportedGameJson,
  serializeGameJson,
  serializeMarkdownBrief,
  serializePayoffCsv,
} from '../export.ts'

describe('export utilities', () => {
  const ceasefire = getScenarioById('geopolitical-ceasefire')!
  const vendor = getScenarioById('vendor-lock-in')!

  it('builds clean slugified filenames', () => {
    expect(buildExportFilename('Phased Geopolitical Ceasefire (Ukraine–Russia)', 'md')).toBe(
      'phased-geopolitical-ceasefire-ukraine-russia.md',
    )
    expect(buildExportFilename('   ', 'json')).toBe('strategic-model.json')
  })

  it('generates a complete Markdown Executive Brief with context, matrix, sliders, equilibria, and levers', () => {
    const firstSlider = ceasefire.sliders[0]
    const overrides = { [firstSlider.id]: firstSlider.max }
    const effective = applySliderOverrides(ceasefire, overrides)
    const solver = solveGame(ceasefire, overrides)

    const md = serializeMarkdownBrief(ceasefire, effective, overrides, solver)

    expect(md).toContain(`# Strategic Executive Brief: ${ceasefire.title}`)
    expect(md).toContain('## 1. Stakeholder, BATNA & Incentive Map')
    expect(md).toContain('### Hidden & Veto Players')
    expect(md).toContain('## 2. Payoff Matrix (Live Sensitivity-Adjusted)')
    expect(md).toContain('## 3. Sensitivity Assumptions & Tipping Points')
    expect(md).toContain('## 4. Equilibrium & Downside-Protection Analysis')
    expect(md).toContain('## 5. Leverage & Mechanism Design Playbook')
    expect(md).toContain('Anchor First:')
    expect(md).toContain('Red Line to Avoid:')
  })

  it('exports RFC 4180 escaped CSV with payoffs, tags, and minimax floors', () => {
    const custom = {
      ...vendor,
      rowStrategies: [
        { id: 'r0', label: 'Hold, "Firm" Strategy' },
        ...vendor.rowStrategies.slice(1),
      ],
    }
    const solver = solveGame(custom)
    const csv = serializePayoffCsv(custom, solver)
    const lines = csv.split('\r\n')

    expect(lines).toHaveLength(custom.rowStrategies.length + 1)
    expect(lines[0]).toContain('Row Strategy')
    expect(lines[0]).toContain('Row Minimax Floor')
    // Quotes inside quoted CSV field must be doubled
    expect(lines[1]).toContain('"Hold, ""Firm"" Strategy"')
  })

  it('round-trips ExportBundle JSON and clamps slider overrides safely', () => {
    const overrides: Record<string, number> = {}
    for (const sl of vendor.sliders) {
      overrides[sl.id] = sl.max
    }
    const raw = serializeGameJson(vendor, overrides)
    const imported = parseImportedGameJson(raw)

    expect(imported.model.id).toBe(vendor.id)
    expect(imported.model.payoffs).toEqual(vendor.payoffs)
    expect(imported.sliderOverrides).toEqual(overrides)
  })

  it('accepts bare GameModel JSON and rejects malformed JSON or invalid dimensions', () => {
    const bare = parseImportedGameJson(JSON.stringify(ceasefire))
    expect(bare.model.title).toBe(ceasefire.title)

    expect(() => parseImportedGameJson('{not valid json')).toThrow(/Could not parse JSON/)
    expect(() =>
      parseImportedGameJson(
        JSON.stringify({
          rowPlayer: { id: 'row', name: 'A' },
          colPlayer: { id: 'col', name: 'B' },
          rowStrategies: [{ id: 'r0', label: 'Only One' }],
          colStrategies: [
            { id: 'c0', label: 'C1' },
            { id: 'c1', label: 'C2' },
          ],
          payoffs: [[{ rowPayoff: 1, colPayoff: 1 }, { rowPayoff: 2, colPayoff: 2 }]],
        }),
      ),
    ).toThrow(/between 2 and 5/)
  })

  it('round-trips UTF-8 models via shareable URL hash and ignores invalid hashes', () => {
    const overrides = { [ceasefire.sliders[0].id]: ceasefire.sliders[0].max }
    const url = encodeShareableUrl(ceasefire, overrides, 'https://example.com/app')
    expect(url.startsWith('https://example.com/app#model=')).toBe(true)

    const hash = url.slice('https://example.com/app'.length)
    const decoded = decodeShareableHash(hash)
    expect(decoded).not.toBeNull()
    expect(decoded?.model.title).toBe(ceasefire.title)
    expect(decoded?.sliderOverrides[ceasefire.sliders[0].id]).toBe(ceasefire.sliders[0].max)

    expect(decodeShareableHash('')).toBeNull()
    expect(decodeShareableHash('#other=123')).toBeNull()
    expect(decodeShareableHash('#model=!!!corrupt!!!')).toBeNull()
  })
})
