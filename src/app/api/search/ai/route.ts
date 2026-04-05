import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import sql from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type ItemRow = {
  id: number
  title: string
  play_mechanic: string | null
  rishaan_suitable: string | null
  yashu_suitable: string | null
  aac_vocabulary_domains: string[] | null
  sensory_intensity: string | null
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { query?: string }
    const userQuery = body.query?.trim()
    if (!userQuery) {
      return NextResponse.json({ answer: 'Search unavailable', toyIds: [] })
    }

    const items = (await sql.query(
      `SELECT id, title, play_mechanic, rishaan_suitable, yashu_suitable, aac_vocabulary_domains, sensory_intensity
       FROM items
       ORDER BY id
       LIMIT 20`
    )) as ItemRow[]

    const tagsByItem = new Map<number, string[]>()
    if (items.length > 0) {
      const ids = items.map((i) => i.id)
      const tagRows = (await sql.query(
        `SELECT it.item_id, t.name
         FROM item_tags it
         JOIN tags t ON it.tag_id = t.id
         WHERE it.item_id = ANY($1::int[])`,
        [ids]
      )) as { item_id: number; name: string }[]
      for (const row of tagRows) {
        const list = tagsByItem.get(row.item_id) ?? []
        list.push(row.name)
        tagsByItem.set(row.item_id, list)
      }
    }

    const lines = items.map((item) => {
      const tags = tagsByItem.get(item.id)?.join(', ') ?? ''
      const aac = item.aac_vocabulary_domains?.join(', ') ?? ''
      return `- ${item.title}: mechanic=${item.play_mechanic ?? ''}, sensory=${item.sensory_intensity ?? ''}, rishaan=${item.rishaan_suitable ?? ''}, yashu=${item.yashu_suitable ?? ''}, aac domains=${aac}, tags=${tags}`
    })
    const context = lines.join('\n')

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ answer: 'Search unavailable', toyIds: [] })
    }

    const openai = new OpenAI({ apiKey })

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful assistant for a family toy inventory. Answer using only the toys listed in the context when relevant. Mention toy titles by their exact names when you refer to them.',
        },
        {
          role: 'user',
          content: `Toy inventory (one toy per line):\n${context}\n\nQuestion: ${userQuery}`,
        },
      ],
    })

    const answer =
      completion.choices[0]?.message?.content?.trim() ?? 'Search unavailable'

    const allItems = (await sql.query(
      `SELECT id, title FROM items`
    )) as { id: number; title: string }[]

    const sortedByTitleLen = [...allItems].sort(
      (a, b) => b.title.length - a.title.length
    )
    const lowerAnswer = answer.toLowerCase()
    const toyIds: string[] = []
    const seen = new Set<number>()
    for (const row of sortedByTitleLen) {
      if (lowerAnswer.includes(row.title.toLowerCase()) && !seen.has(row.id)) {
        seen.add(row.id)
        toyIds.push(String(row.id))
      }
    }

    return NextResponse.json({ answer, toyIds })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ answer: 'Search unavailable', toyIds: [] })
  }
}
