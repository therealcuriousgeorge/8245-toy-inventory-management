import { NextResponse } from 'next/server'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  try {
    const [totalRow] = (await sql.query(
      `SELECT COALESCE(SUM(duration_minutes), 0)::int AS total
       FROM sessions
       WHERE date >= date_trunc('week', CURRENT_DATE)::date`
    )) as { total: number }[]

    const topToys = (await sql.query(
      `SELECT i.title, i.image_url, COUNT(si.item_id)::int AS use_count
       FROM session_items si
       JOIN items i ON si.item_id = i.id
       GROUP BY i.id, i.title, i.image_url
       ORDER BY use_count DESC
       LIMIT 5`
    )) as { title: string; image_url: string | null; use_count: number }[]

    const neverUsedToys = (await sql.query(
      `SELECT title, image_url
       FROM items
       WHERE id NOT IN (SELECT DISTINCT item_id FROM session_items)
       LIMIT 10`
    )) as { title: string; image_url: string | null }[]

    const aacRows = (await sql.query(
      `SELECT DISTINCT u.word
       FROM session_outcomes so
       JOIN sessions s ON so.session_id = s.id
       CROSS JOIN LATERAL unnest(so.language_attempts) AS u(word)
       WHERE s.date >= date_trunc('week', CURRENT_DATE)::date
         AND so.language_attempts IS NOT NULL`
    )) as { word: string }[]

    const domainBreakdown = (await sql.query(
      `SELECT sd.name, COUNT(idom.item_id)::int AS count
       FROM skill_domains sd
       LEFT JOIN item_domains idom ON sd.id = idom.domain_id
       GROUP BY sd.name
       ORDER BY sd.name`
    )) as { name: string; count: number }[]

    return NextResponse.json({
      totalPlayMinutesThisWeek: totalRow?.total ?? 0,
      topToys,
      neverUsedToys,
      aacWordsThisWeek: aacRows.map((r) => r.word),
      domainBreakdown,
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to load insights' },
      { status: 500 }
    )
  }
}
