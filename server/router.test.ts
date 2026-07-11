import { describe, expect, it } from 'vitest'
import { handleApi } from './router'

describe('API security boundary', () => {
  it('rejects unauthenticated internal requests with a standard error', async () => {
    const response = await handleApi(new Request('https://app.example.com/api/settings'))
    const body = await response.json()
    expect(response.status).toBe(401)
    expect(body.error.code).toBe('UNAUTHENTICATED')
    expect(body.error.requestId).toBeTruthy()
  })

  it('rejects cross-origin mutations before authentication', async () => {
    const response = await handleApi(new Request('https://app.example.com/api/quotes', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' }))
    const body = await response.json()
    expect(response.status).toBe(403)
    expect(body.error.code).toBe('ORIGIN_NOT_ALLOWED')
  })
})
