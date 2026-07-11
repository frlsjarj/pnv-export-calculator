import { handleApi } from '../server/router.js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'

const readBody = async (request: IncomingMessage): Promise<Buffer> => {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > 256_000) throw new Error('PAYLOAD_TOO_LARGE')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (Number(request.headers['content-length'] || 0) > 256_000) {
    response.statusCode = 413; response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large', requestId: randomUUID() } })); return
  }
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) value.forEach(item => headers.append(key, item))
    else if (value !== undefined) headers.set(key, value)
  }
  const protocol = String(request.headers['x-forwarded-proto'] || 'http').split(',')[0]
  const host = request.headers.host || 'localhost'
  const method = request.method || 'GET'
  let rawBody: Buffer | undefined
  try { rawBody = ['GET', 'HEAD'].includes(method) ? undefined : await readBody(request) }
  catch {
    response.statusCode = 413; response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large', requestId: randomUUID() } })); return
  }
  const body = rawBody ? Uint8Array.from(rawBody) : undefined
  const webRequest = new Request(`${protocol}://${host}${request.url || '/api'}`, { method, headers, body })
  const webResponse = await handleApi(webRequest)
  response.statusCode = webResponse.status
  webResponse.headers.forEach((value, key) => response.setHeader(key, value))
  if (!webResponse.body) { response.end(); return }
  response.end(Buffer.from(await webResponse.arrayBuffer()))
}
