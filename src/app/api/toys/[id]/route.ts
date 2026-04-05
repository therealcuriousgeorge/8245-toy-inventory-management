import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type ItemRow = Record<string, unknown>

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10)
  if (Number.isNaN(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  }

  try {
    const itemRows = (await sql.query(`SELECT * FROM items WHERE id = $1`, [
      id,
    ])) as ItemRow[]
    if (!itemRows.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    const item = itemRows[0]

    const aacRows = (await sql.query(
      `SELECT word, icon FROM aac_words WHERE item_id = $1 ORDER BY id`,
      [id]
    )) as { word: string; icon: string | null }[]

    const tagRows = (await sql.query(
      `SELECT t.name FROM item_tags it JOIN tags t ON it.tag_id = t.id WHERE it.item_id = $1 ORDER BY t.name`,
      [id]
    )) as { name: string }[]

    const domainRows = (await sql.query(
      `SELECT sk.name FROM item_domains idom JOIN skill_domains sk ON idom.domain_id = sk.id WHERE idom.item_id = $1 ORDER BY sk.name`,
      [id]
    )) as { name: string }[]

    return NextResponse.json({
      ...item,
      aacWords: aacRows.map((r) => ({ word: r.word, icon: r.icon })),
      tags: tagRows.map((r) => r.name),
      domains: domainRows.map((r) => r.name),
    })
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to fetch item' },
      { status: 500 }
    )
  }
}
