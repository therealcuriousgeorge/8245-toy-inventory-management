import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
import { resolve } from 'node:path'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function splitStatements(raw: string): string[] {
  return raw
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

async function main() {
  const { default: sql } = await import('./db')
  const schemaPath = path.resolve(__dirname, 'schema.sql')
  const schemaContent = fs.readFileSync(schemaPath, 'utf8')
  for (const statement of splitStatements(schemaContent)) {
    await sql.query(statement)
  }
  console.log('Schema created successfully')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
