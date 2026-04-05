import { describe, expect, it } from 'vitest'

import { apiItemRowToToy } from '@/lib/itemAdapter'
import type { ApiItemRow } from '@/lib/itemAdapter'

/**
 * Ensures the adapter output matches what ToyCard / pages expect when wired to `/api/toys`.
 */
describe('Frontend contract: itemAdapter ↔ API row shape', () => {
  it('maps ApiItemRow to Toy with name, image fallback, domains', () => {
    const row: ApiItemRow = {
      id: 7,
      title: 'Sample Block',
      description: 'Desc',
      image_url: 'https://blob.example.com/x.png',
      storage_location: 'Shelf',
      condition: 'Good',
      play_mechanic: 'Stack',
      sensory_intensity: 'low',
      rishaan_suitable: 'yes',
      yashu_suitable: null,
      supports_joint_play: false,
      last_used_date: '2024-02-01',
      aac_vocabulary_domains: ['Motor', 'Social'],
    }
    const toy = apiItemRowToToy(row)
    expect(toy.id).toBe('7')
    expect(toy.name).toBe('Sample Block')
    expect(toy.image_url).toBe('https://blob.example.com/x.png')
    expect(toy.image).toBe('https://blob.example.com/x.png')
    expect(toy.domains).toEqual(['Motor', 'Social'])
  })

  it('uses placehold.co when image_url is null', () => {
    const row: ApiItemRow = {
      id: 8,
      title: 'No Photo Toy',
      description: '',
      image_url: null,
      storage_location: null,
      condition: null,
      play_mechanic: null,
      sensory_intensity: null,
      rishaan_suitable: null,
      yashu_suitable: null,
      supports_joint_play: null,
      last_used_date: null,
    }
    const toy = apiItemRowToToy(row)
    expect(toy.image_url).toBeNull()
    expect(toy.image).toContain('placehold.co')
    expect(toy.image).toContain(encodeURIComponent('No Photo Toy'))
  })
})
