import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type SessionBody = {
  date?: string
  duration_minutes?: number | null
  kids_involved?: string[] | null
  notes?: string | null
  item_ids?: number[]
  engagement_rating?: number | null
  regulation_success?: string | null
  language_attempts?: string[] | null
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SessionBody
    const {
      date,
      duration_minutes,
      kids_involved,
      notes,
      item_ids,
      engagement_rating,
      regulation_success,
      language_attempts,
    } = body

    if (!date) {
      return NextResponse.json({ error: 'date is required' }, { status: 400 })
    }

    const inserted = (await sql.query(
      `INSERT INTO sessions (date, duration_minutes, kids_involved, notes)
       VALUES ($1::date, $2, $3::text[], $4)
       RETURNING id`,
      [
        date,
        duration_minutes ?? null,
        kids_involved ?? null,
        notes ?? null,
      ]
    )) as { id: number }[]

    const sessionId = inserted[0].id

    if (item_ids?.length) {
      for (const itemId of item_ids) {
        await sql.query(
          `INSERT INTO session_items (session_id, item_id) VALUES ($1, $2)`,
          [sessionId, itemId]
        )
      }
    }

    await sql.query(
      `INSERT INTO session_outcomes (session_id, engagement_rating, regulation_success, language_attempts)
       VALUES ($1, $2, $3, $4::text[])`,
      [
        sessionId,
        engagement_rating ?? null,
        regulation_success ?? null,
        language_attempts ?? null,
      ]
    )

    return NextResponse.json({ success: true, sessionId })
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const rows = (await sql.query(
      `SELECT
        s.id,
        s.date,
        s.duration_minutes,
        s.kids_involved,
        s.notes,
        s.created_at,
        COALESCE(
          array_agg(i.title ORDER BY i.title) FILTER (WHERE i.title IS NOT NULL),
          '{}'
        ) AS toy_names
      FROM sessions s
      LEFT JOIN session_items si ON si.session_id = s.id
      LEFT JOIN items i ON i.id = si.item_id
      GROUP BY s.id, s.date, s.duration_minutes, s.kids_involved, s.notes, s.created_at
      ORDER BY s.created_at DESC
      LIMIT 10`
    )) as {
      id: number
      date: string
      duration_minutes: number | null
      kids_involved: string[] | null
      notes: string | null
      created_at: string
      toy_names: string[]
    }[]

    const sessions = rows.map((r) => ({
      id: r.id,
      date: r.date,
      duration_minutes: r.duration_minutes,
      kids_involved: r.kids_involved,
      notes: r.notes,
      created_at: r.created_at,
      toyNames: r.toy_names ?? [],
    }))

    return NextResponse.json(sessions)
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    )
  }
}
