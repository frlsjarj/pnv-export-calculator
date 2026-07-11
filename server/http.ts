import { randomUUID } from 'node:crypto'
import type { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message) }
}

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) => Response.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers }
})

export const dataResponse = (data: unknown, status = 200) => json({ data }, status)
export const requestId = (request: Request) => request.headers.get('x-request-id') || randomUUID()

export const errorResponse = (error: unknown, id: string) => {
  if (error instanceof HttpError) return json({ error: { code: error.code, message: error.message, requestId: id, details: error.details } }, error.status)
  const zodError = error as ZodError
  if (zodError?.issues) return json({ error: { code: 'VALIDATION_ERROR', message: 'Request validation failed', requestId: id, details: zodError.flatten() } }, 400)
  console.error(JSON.stringify({ level: 'error', requestId: id, message: error instanceof Error ? error.message : 'Unknown error' }))
  return json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred', requestId: id } }, 500)
}

export const readJson = async (request: Request) => {
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 256_000) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')
  const text = await request.text()
  if (new TextEncoder().encode(text).byteLength > 256_000) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')
  try { return JSON.parse(text) as unknown } catch { throw new HttpError(400, 'INVALID_JSON', 'Request body must be valid JSON') }
}

export const enforceSameOrigin = (request: Request) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return
  const origin = request.headers.get('origin')
  if (!origin) return
  const allowed = new Set((process.env.APP_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean))
  allowed.add(new URL(request.url).origin)
  if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`)
  if (!allowed.has(origin)) throw new HttpError(403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed')
}
