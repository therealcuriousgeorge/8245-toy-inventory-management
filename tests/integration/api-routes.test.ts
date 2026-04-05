import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

import { createMockQueryImplementation } from '../helpers/sqlMock'

vi.mock('@/lib/db', () => ({
  default: {
    query: vi.fn(),
  },
}))

import sql from '@/lib/db'
import { GET as getToys } from '@/app/api/toys/route'
import { GET as getTags } from '@/app/api/toys/tags/route'
import { GET as getToyById } from '@/app/api/toys/[id]/route'
import { GET as getSessions, POST as postSession } from '@/app/api/sessions/route'
import { GET as getInsights } from '@/app/api/insights/route'
import { POST as postSearchAi } from '@/app/api/search/ai/route'

function dbQuery() {
  return vi.mocked(
    sql as unknown as { query: ReturnType<typeof vi.fn> }
  ).query
}

describe('Next API routes (integration with mocked Neon)', () => {
  beforeEach(() => {
    dbQuery().mockReset()
    dbQuery().mockImplementation(createMockQueryImplementation())
  })

  it('GET /api/toys returns JSON array of items', async () => {
    const req = new NextRequest('http://localhost/api/toys?limit=10')
    const res = await getToys(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
    expect(body[0]).toMatchObject({ id: 1, title: 'Test Toy' })
  })

  it('GET /api/toys applies sort=last_used_asc without error', async () => {
    const req = new NextRequest(
      'http://localhost/api/toys?sort=last_used_asc&limit=4'
    )
    const res = await getToys(req)
    expect(res.status).toBe(200)
  })

  it('GET /api/toys/tags returns string[]', async () => {
    const res = await getTags()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual(['Building'])
  })

  it('GET /api/toys/[id] returns detail with tags, domains, aacWords', async () => {
    const res = await getToyById(
      new NextRequest('http://localhost/api/toys/1'),
      { params: { id: '1' } }
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.title).toBe('Test Toy')
    expect(body.tags).toContain('Building')
    expect(body.domains).toContain('Motor')
    expect(body.aacWords[0]).toMatchObject({ word: 'Go', icon: null })
  })

  it('GET /api/toys/[id] returns 404 for unknown id', async () => {
    dbQuery().mockImplementation(
      createMockQueryImplementation({ itemsList: [] })
    )
    const res = await getToyById(
      new NextRequest('http://localhost/api/toys/999'),
      { params: { id: '999' } }
    )
    expect(res.status).toBe(404)
  })

  it('GET /api/sessions returns JSON array', async () => {
    const res = await getSessions()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
  })

  it('GET /api/insights returns dashboard stats shape', async () => {
    const res = await getInsights()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({
      totalPlayMinutesThisWeek: 0,
      topToys: [],
      neverUsedToys: [],
      aacWordsThisWeek: [],
    })
    expect(body.domainBreakdown[0]).toMatchObject({ name: 'Motor', count: 2 })
  })

  it('POST /api/sessions creates session when date provided', async () => {
    const req = new NextRequest('http://localhost/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        date: '2024-06-01',
        duration_minutes: 30,
        item_ids: [1],
      }),
      headers: { 'content-type': 'application/json' },
    })
    const res = await postSession(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ success: true, sessionId: 42 })
  })

  it('POST /api/sessions returns 400 without date', async () => {
    const req = new NextRequest('http://localhost/api/sessions', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'content-type': 'application/json' },
    })
    const res = await postSession(req)
    expect(res.status).toBe(400)
  })

  it('POST /api/search/ai returns unavailable payload without OPENAI_API_KEY', async () => {
    const prev = process.env.OPENAI_API_KEY
    delete process.env.OPENAI_API_KEY
    const req = new NextRequest('http://localhost/api/search/ai', {
      method: 'POST',
      body: JSON.stringify({ query: 'calming toys' }),
      headers: { 'content-type': 'application/json' },
    })
    const res = await postSearchAi(req)
    if (prev !== undefined) process.env.OPENAI_API_KEY = prev
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({ answer: 'Search unavailable', toyIds: [] })
  })
})
