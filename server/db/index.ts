import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema.js'

type Database = ReturnType<typeof createDatabase>
let database: Database | null = null
let sqlClient: ReturnType<typeof neon> | null = null

function createDatabase() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not configured')
  return drizzle(neon(url), { schema })
}

export function getDb(): Database {
  if (!database) database = createDatabase()
  return database
}

/** Neon HTTP supports non-interactive transactions through sql.transaction(). */
export function getSql(): ReturnType<typeof neon> {
  if (!sqlClient) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not configured')
    sqlClient = neon(url)
  }
  return sqlClient
}
