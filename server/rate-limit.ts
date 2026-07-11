import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { HttpError } from './http.js'

const limiters = new Map<string, Ratelimit>()
const getLimiter = (name: string, requests: number) => {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null
  const key = `${name}:${requests}`
  if (!limiters.has(key)) limiters.set(key, new Ratelimit({ redis: Redis.fromEnv(), limiter: Ratelimit.slidingWindow(requests, '1 m'), prefix: `pnv:${name}` }))
  return limiters.get(key)!
}

export const enforceRateLimit = async (name: string, identifier: string, requests: number) => {
  const activeLimiter = getLimiter(name, requests)
  if (!activeLimiter) {
    if (process.env.NODE_ENV === 'production') throw new HttpError(503, 'RATE_LIMIT_NOT_CONFIGURED', 'This operation is temporarily unavailable')
    return
  }
  const result = await activeLimiter.limit(identifier)
  if (!result.success) throw new HttpError(429, 'RATE_LIMITED', 'Request limit reached; try again later')
}

export const enforceAiRateLimit = (identifier: string) => enforceRateLimit('ai', identifier, 10)
export const clientIp = (request: Request) => request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
