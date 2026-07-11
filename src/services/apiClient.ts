import type { FreightRateInput, QuoteInputs, Settings } from '../contracts'

export class ApiError extends Error {
  constructor(public code: string, message: string, public requestId?: string, public status?: number) { super(message) }
}

export interface QuoteRecord {
  id: string; quoteNumber: string; status: 'draft' | 'sent' | 'approved' | 'rejected' | 'revised'; version: number
  inputs: QuoteInputs; results: Record<string, any>; createdAt: string; updatedAt: string; createdBy: string; deletedAt?: string | null
}

export type TokenGetter = () => Promise<string | null>

export const createApiClient = (getToken: TokenGetter) => {
  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const token = await getToken()
    const response = await fetch(`/api${path}`, {
      ...init,
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers }
    })
    if (response.status === 204) return undefined as T
    const body = await response.json().catch(() => null) as { data?: T; error?: { code: string; message: string; requestId?: string } } | null
    if (!response.ok || !body?.data) throw new ApiError(body?.error?.code || 'REQUEST_FAILED', body?.error?.message || `Request failed (${response.status})`, body?.error?.requestId, response.status)
    return body.data
  }
  const json = (value: unknown) => JSON.stringify(value)
  return {
    getSettings: () => request<Settings>('/settings'),
    updateSettings: (value: Settings) => request<Settings>('/settings', { method: 'PUT', body: json(value) }),
    getReferenceItems: () => request<any[]>('/reference-items'),
    createReferenceItem: (value: unknown) => request<any>('/reference-items', { method: 'POST', body: json(value) }),
    updateReferenceItem: (id: string, value: unknown) => request<any>(`/reference-items/${id}`, { method: 'PUT', body: json(value) }),
    deleteReferenceItem: (id: string) => request<void>(`/reference-items/${id}`, { method: 'DELETE' }),
    getFreightRates: (mode?: 'air' | 'sea') => request<any[]>(`/freight-rates${mode ? `?mode=${mode}` : ''}`),
    createFreightRate: (value: FreightRateInput) => request<any>('/freight-rates', { method: 'POST', body: json(value) }),
    updateFreightRate: (id: string, value: FreightRateInput, version: number) => request<any>(`/freight-rates/${id}`, { method: 'PUT', body: json({ value, version }) }),
    deleteFreightRate: (id: string) => request<void>(`/freight-rates/${id}`, { method: 'DELETE' }),
    getQuotes: (cursor?: string, includeDeleted = false) => request<{ items: QuoteRecord[]; nextCursor: string | null }>(`/quotes?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}${includeDeleted ? '&includeDeleted=true' : ''}`),
    getQuote: (id: string) => request<QuoteRecord>(`/quotes/${id}`),
    createQuote: (inputs: QuoteInputs, status: QuoteRecord['status']) => request<QuoteRecord>('/quotes', { method: 'POST', body: json({ inputs, status }) }),
    updateQuote: (id: string, inputs: QuoteInputs, status: QuoteRecord['status'], version: number) => request<QuoteRecord>(`/quotes/${id}`, { method: 'PATCH', body: json({ inputs, status, version }) }),
    deleteQuote: (id: string) => request<void>(`/quotes/${id}`, { method: 'DELETE' }),
    restoreQuote: (id: string) => request<QuoteRecord>(`/quotes/${id}/restore`, { method: 'POST' }),
    generateProposal: (quoteId: string, tone: string, useAI = true) => request<any>(`/quotes/${quoteId}/proposals`, { method: 'POST', body: json({ tone, useAI }) }),
    createShareLink: (target: { quoteId?: string; proposalId?: string; expiresInDays?: number }) => request<{ id: string; token: string; expiresAt: string }>('/share-links', { method: 'POST', body: json(target) }),
    revokeShareLink: (id: string) => request<void>(`/share-links/${id}`, { method: 'DELETE' }),
    getExchangeRate: () => request<{ rate: number; currency: string; source: string; timestamp: string }>('/exchange-rate'),
    downloadQuotePdf: async (quoteId: string, filename: string) => {
      const token = await getToken()
      const response = await fetch(`/api/quotes/${quoteId}/pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      if (!response.ok) throw new ApiError('PDF_FAILED', 'PDF generation failed', undefined, response.status)
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a'); link.href = url; link.download = filename; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1_000)
    }
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
