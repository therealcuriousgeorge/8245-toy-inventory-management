/**
 * Routes Neon `sql.query(q, params)` calls for integration tests (no real database).
 * Match patterns are intentionally substring-based; keep them aligned with route SQL.
 */

export const MOCK_ITEM_ROW: Record<string, unknown> = {
  id: 1,
  title: 'Test Toy',
  type: 'Blocks',
  condition: 'Good',
  storage_location: 'Bin A',
  image_url: 'https://example.com/toy.jpg',
  play_mechanic: 'Stack',
  sensory_intensity: 'low',
  age_range: '3+',
  rishaan_suitable: 'yes',
  yashu_suitable: 'yes',
  supports_joint_play: true,
  description: 'Integration mock toy',
  for_rishaan: '',
  for_yashu: '',
  play_together: '',
  aac_vocabulary_domains: ['Motor'],
  sensory_channels: ['visual'],
  last_used_date: '2024-01-15',
  created_at: '2024-01-01T00:00:00.000Z',
}

export type SqlMockFixtures = {
  itemsList?: Record<string, unknown>[]
  tags?: { name: string }[]
  /** Override total minutes for insights week rollup */
  insightsWeekTotal?: number
}

export function createMockQueryImplementation(fixtures: SqlMockFixtures = {}) {
  const itemsList = fixtures.itemsList ?? [MOCK_ITEM_ROW]
  const tags = fixtures.tags ?? [{ name: 'Building' }]

  return async (q: string, params?: unknown[]) => {
    const flat = q.replace(/\s+/g, ' ')

    if (flat.includes('INSERT INTO sessions')) {
      return [{ id: 42 }]
    }
    if (flat.includes('INSERT INTO session_items')) {
      return []
    }
    if (flat.includes('INSERT INTO session_outcomes')) {
      return []
    }

    if (flat.includes('SELECT * FROM items WHERE id =')) {
      const id = params?.[0] as number
      const row = itemsList.find((r) => (r as { id: number }).id === id)
      return row ? [row] : []
    }

    if (flat.includes('FROM aac_words')) {
      return [{ word: 'Go', icon: null }]
    }

    if (flat.includes('item_tags it JOIN tags t')) {
      return [{ name: 'Building' }]
    }

    if (flat.includes('item_domains idom JOIN skill_domains')) {
      return [{ name: 'Motor' }]
    }

    if (flat.includes('SELECT DISTINCT i.* FROM items')) {
      return itemsList
    }

    if (flat.includes('SELECT DISTINCT name FROM tags')) {
      return tags
    }

    if (flat.includes('COALESCE(SUM(duration_minutes)')) {
      return [{ total: fixtures.insightsWeekTotal ?? 0 }]
    }

    if (
      flat.includes('FROM session_items si') &&
      flat.includes('JOIN items i') &&
      flat.includes('GROUP BY')
    ) {
      return []
    }

    if (
      flat.includes('WHERE id NOT IN (SELECT DISTINCT item_id FROM session_items)')
    ) {
      return []
    }

    if (flat.includes('unnest(so.language_attempts)')) {
      return []
    }

    if (
      flat.includes('FROM skill_domains sd') &&
      flat.includes('LEFT JOIN item_domains')
    ) {
      return [{ name: 'Motor', count: 2 }]
    }

    if (flat.includes('FROM sessions s') && flat.includes('GROUP BY s.id')) {
      return []
    }

    if (
      flat.includes(
        'SELECT id, title, play_mechanic, rishaan_suitable, yashu_suitable, aac_vocabulary_domains, sensory_intensity'
      ) &&
      flat.includes('FROM items') &&
      flat.includes('LIMIT 20')
    ) {
      return itemsList.map((r) => ({
        id: r.id,
        title: r.title,
        play_mechanic: r.play_mechanic,
        rishaan_suitable: r.rishaan_suitable,
        yashu_suitable: r.yashu_suitable,
        aac_vocabulary_domains: r.aac_vocabulary_domains,
        sensory_intensity: r.sensory_intensity,
      }))
    }

    if (flat.includes('WHERE it.item_id = ANY($1::int[])')) {
      return []
    }

    // AI search: final pass to match toy titles in the model answer (no LIMIT)
    if (
      flat.includes('SELECT id, title FROM items') &&
      !flat.includes('play_mechanic')
    ) {
      return itemsList.map((r) => ({
        id: r.id as number,
        title: r.title as string,
      }))
    }

    // Fallback: avoid silent empty tests
    throw new Error(`sqlMock: unhandled query in test: ${flat.slice(0, 120)}…`)
  }
}
