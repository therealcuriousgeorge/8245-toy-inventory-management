import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const q = sp.get('q')?.trim()
  const tagsParam = sp.get('tags')?.trim()
  const child = sp.get('child')?.trim().toLowerCase()
  const sensory = sp.get('sensory_intensity')?.trim()
  const cond = sp.get('condition')?.trim()
  const limitRaw = sp.get('limit')
  const sort = sp.get('sort')?.trim()

  const conditions: string[] = []
  const params: unknown[] = []
  let p = 1

  if (q) {
    conditions.push(
      `to_tsvector('english', i.title || ' ' || COALESCE(i.description,'') || ' ' || COALESCE(i.play_mechanic,'')) @@ plainto_tsquery('english', $${p})`
    )
    params.push(q)
    p++
  }

  if (tagsParam) {
    const tagNames = tagsParam
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    if (tagNames.length > 0) {
      conditions.push(
        `EXISTS (SELECT 1 FROM item_tags it JOIN tags t ON it.tag_id = t.id WHERE it.item_id = i.id AND t.name = ANY($${p}::text[]))`
      )
      params.push(tagNames)
      p++
    }
  }

  if (child) {
    if (child === 'rishaan') {
      conditions.push(
        `(i.rishaan_suitable IS NOT NULL AND trim(i.rishaan_suitable) <> '')`
      )
    } else if (child === 'yashu') {
      conditions.push(
        `(i.yashu_suitable IS NOT NULL AND trim(i.yashu_suitable) <> '')`
      )
    } else if (child === 'both' || child === 'joint') {
      conditions.push(`i.supports_joint_play IS TRUE`)
    }
  }

  if (sensory) {
    conditions.push(`i.sensory_intensity = $${p}`)
    params.push(sensory)
    p++
  }

  if (cond) {
    conditions.push(`i."condition" = $${p}`)
    params.push(cond)
    p++
  }

  const where =
    conditions.length > 0 ? conditions.join(' AND ') : 'TRUE'

  let orderSql = 'ORDER BY i.id'
  if (sort === 'last_used') {
    orderSql = 'ORDER BY i.last_used_date DESC NULLS LAST'
  } else if (sort === 'last_used_asc') {
    orderSql = 'ORDER BY i.last_used_date ASC NULLS LAST'
  }

  let queryStr = `SELECT DISTINCT i.* FROM items i WHERE ${where} ${orderSql}`

  if (limitRaw) {
    const lim = parseInt(limitRaw, 10)
    if (!Number.isNaN(lim) && lim > 0 && lim <= 500) {
      queryStr += ` LIMIT $${p}`
      params.push(lim)
      p++
    }
  }

  try {
    const rows = await sql.query(queryStr, params)
    return NextResponse.json(rows)
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    )
  }
}
