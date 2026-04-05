import { neon } from '@neondatabase/serverless'

/**
 * Resolves a Postgres URL Neon accepts. Uses a syntactically valid placeholder when
 * DATABASE_URL is unset or still a template (so `next build` and local dev can load modules).
 */
function getConnectionString(): string {
  const url = process.env.DATABASE_URL
  if (
    url &&
    url.startsWith('postgresql') &&
    !url.includes('your-neon-connection-string')
  ) {
    return url
  }
  return 'postgresql://user:pass@127.0.0.1:5432/postgres'
}

export const sql = neon(getConnectionString())
export default sql
