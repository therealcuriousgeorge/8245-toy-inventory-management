import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const EXT_CT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
}

function contentType(file: string): string {
  const ext = path.extname(file).toLowerCase()
  return EXT_CT[ext] ?? 'application/octet-stream'
}

/**
 * Serves toy photos from LOCAL_IMAGES_ROOT (e.g. Obsidian processed_images) for local dev.
 * Set LOCAL_IMAGES_ROOT in .env.local to an absolute path. The importer can store
 * image_url as /api/local-image/<filename> when not using Vercel Blob.
 */
export async function GET(
  _request: Request,
  { params }: { params: { filename: string } }
) {
  const root = process.env.LOCAL_IMAGES_ROOT?.trim()
  if (!root) {
    return new NextResponse('LOCAL_IMAGES_ROOT is not set', { status: 503 })
  }

  let name = params.filename
  try {
    name = decodeURIComponent(name)
  } catch {
    return new NextResponse('Invalid filename', { status: 400 })
  }

  const base = path.basename(name)
  if (base !== name || base.includes('..') || !/\.(jpe?g|png|gif|webp)$/i.test(base)) {
    return new NextResponse('Invalid filename', { status: 400 })
  }

  const resolvedRoot = path.resolve(root)
  const full = path.resolve(path.join(resolvedRoot, base))
  if (!full.startsWith(resolvedRoot + path.sep) && full !== resolvedRoot) {
    return new NextResponse('Invalid path', { status: 400 })
  }

  try {
    const buf = await readFile(full)
    return new NextResponse(buf, {
      headers: {
        'Content-Type': contentType(base),
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch {
    return new NextResponse('Not found', { status: 404 })
  }
}
