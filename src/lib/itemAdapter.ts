import type { Toy } from './mockData'

export type ApiItemRow = {
  id: number
  title: string
  description: string | null
  image_url: string | null
  storage_location: string | null
  condition: string | null
  play_mechanic: string | null
  sensory_intensity: string | null
  rishaan_suitable: string | null
  yashu_suitable: string | null
  supports_joint_play: boolean | null
  last_used_date: string | null
  aac_vocabulary_domains?: string[] | null
}

export type ApiItemDetail = ApiItemRow & {
  aacWords?: { word: string; icon: string | null }[]
  tags?: string[]
  domains?: string[]
}

function mapCondition(c: string | null | undefined): Toy['condition'] {
  const x = (c || '').toLowerCase()
  if (x.includes('fair')) return 'Fair'
  if (x.includes('repair') || x.includes('needs')) return 'Needs Repair'
  return 'Good'
}

function suitableForFromRow(row: ApiItemRow): Toy['suitableFor'] {
  const out: Toy['suitableFor'] = []
  if (row.supports_joint_play) {
    out.push('Both')
    return out
  }
  if (row.rishaan_suitable?.trim()) out.push('Rishaan')
  if (row.yashu_suitable?.trim()) out.push('Yashu')
  if (out.length === 0) out.push('Both')
  return out
}

function publicImageUrl(url: string | null | undefined): string | null {
  const t = url?.trim()
  return t ? t : null
}

export function apiItemRowToToy(row: ApiItemRow): Toy {
  const domains =
    row.aac_vocabulary_domains?.filter(Boolean) ??
    ([] as string[])
  const placeholder = `https://placehold.co/300x300/8B5CF6/white?text=${encodeURIComponent(row.title)}`
  const img = publicImageUrl(row.image_url)
  return {
    id: String(row.id),
    name: row.title,
    description: row.description ?? '',
    image_url: img,
    image: img ?? placeholder,
    tags: [],
    domains: domains.length ? domains.slice(0, 6) : ['General'],
    suitableFor: suitableForFromRow(row),
    storageLocation: row.storage_location ?? '',
    condition: mapCondition(row.condition),
    aacWords: [],
    lastUsed: row.last_used_date
      ? new Date(row.last_used_date).toISOString()
      : new Date().toISOString(),
    usageCount: 0,
    notes: undefined,
  }
}

export function apiItemDetailToToy(detail: ApiItemDetail): Toy {
  const base = apiItemRowToToy(detail)
  const domains = detail.domains?.length
    ? detail.domains
    : base.domains
  const tags = detail.tags?.length ? detail.tags : base.tags
  const aacWords =
    detail.aacWords?.map((a) => a.word) ??
    base.aacWords
  return {
    ...base,
    domains,
    tags,
    aacWords,
  }
}
