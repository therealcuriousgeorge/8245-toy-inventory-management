import { NextResponse } from 'next/server'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  try {
    const rows = await sql.query(
      `SELECT DISTINCT name FROM tags ORDER BY name`
    )
    const names = (rows as { name: string }[]).map((r) => r.name)
    return NextResponse.json(names)
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    )
  }
}
