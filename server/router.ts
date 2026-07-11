import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import * as Sentry from '@sentry/node'
import { and, desc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  freightRateSchema, freightRateUpdateSchema, proposalSchema, quoteCreateSchema, quoteUpdateSchema,
  referenceItemSchema, settingsSchema, shareLinkSchema, type QuoteInputs
} from '../src/contracts.js'
import { CALCULATION_VERSION, generateFullPricing } from '../src/engine/calculator.js'
import { recordAudit as writeAudit } from './audit.js'
import { requireAdmin, requireAuth, type AuthContext } from './auth.js'
import { getDb, getSql } from './db/index.js'
import {
  freightRates, organizationSettings, proposals, quotes, referenceItems, shareLinks
} from './db/schema.js'
import { dataResponse, enforceSameOrigin, errorResponse, HttpError, readJson, requestId } from './http.js'
import { renderQuotePdf } from './pdf.js'
import { buildProposal } from './proposals.js'
import { clientIp, enforceAiRateLimit, enforceRateLimit } from './rate-limit.js'
import { serializeFreightRate, serializeQuote, serializeSettings } from './serializers.js'

const uuid = z.string().uuid()
if (process.env.SENTRY_DSN) Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || process.env.NODE_ENV, sendDefaultPii: false })
const listQuerySchema = z.object({
  cursor: z.string().max(500).optional(), limit: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(['draft', 'sent', 'approved', 'rejected', 'revised']).optional(), includeDeleted: z.coerce.boolean().default(false)
}).strict()

const encodeCursor = (createdAt: Date, id: string) => Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString('base64url')
const decodeCursor = (value: string) => {
  try {
    const parsed = z.object({ createdAt: z.string().datetime(), id: z.string().uuid() }).parse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')))
    return { createdAt: new Date(parsed.createdAt), id: parsed.id }
  } catch { throw new HttpError(400, 'INVALID_CURSOR', 'Pagination cursor is invalid') }
}

const quoteNumber = () => {
  const now = new Date()
  const date = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`
  return `PNV-${date}-${randomInt(100000, 1000000)}`
}

const getQuote = async (auth: AuthContext, id: string, includeDeleted = false) => {
  uuid.parse(id)
  const db = getDb()
  const filters = [eq(quotes.id, id), eq(quotes.organizationId, auth.organizationId)]
  if (!includeDeleted) filters.push(isNull(quotes.deletedAt))
  const [quote] = await db.select().from(quotes).where(and(...filters)).limit(1)
  if (!quote) throw new HttpError(404, 'QUOTE_NOT_FOUND', 'Quote was not found')
  return quote
}

const freightSnapshot = async (auth: AuthContext, inputs: QuoteInputs): Promise<QuoteInputs> => {
  if (!inputs.freightItemId) return { ...inputs, freightOption: null, freightCost: 0, portHandling: 0 }
  if (!inputs.grossWeightKg || inputs.grossWeightKg <= 0) throw new HttpError(400, 'GROSS_WEIGHT_REQUIRED', 'Gross weight is required when a saved freight item is selected')
  const db = getDb()
  const [[rate], [settings]] = await Promise.all([
    db.select().from(freightRates).where(and(eq(freightRates.id, inputs.freightItemId), eq(freightRates.organizationId, auth.organizationId), eq(freightRates.active, true))).limit(1),
    db.select().from(organizationSettings).where(eq(organizationSettings.organizationId, auth.organizationId)).limit(1)
  ])
  if (!rate) throw new HttpError(400, 'FREIGHT_RATE_NOT_FOUND', 'Selected freight rate is unavailable')
  const charges = rate.charges as Record<string, number>
  const common = {
    id: rate.id, transportMode: rate.mode, provider: rate.provider, airline: rate.provider, route: rate.route,
    grossWeightKg: inputs.grossWeightKg, quantityKg: inputs.quantityKg, gstOnFreightPercent: Number(settings?.defaultFreightGstPercent ?? rate.gstPercent), ...charges
  }
  const option = rate.mode === 'air'
    ? { ...common, freightRate: Number(rate.baseRate), fixedFreightCharges: Number(charges.cg || 0) }
    : { ...common, seaFreightCost: rate.rateUnit === 'per_kg' ? Number(rate.baseRate) * inputs.grossWeightKg : Number(rate.baseRate), seaLogisticsCharges: Number(charges.portHandling || 0) + Number(charges.documentation || 0) + Number(charges.other || 0) }
  return { ...inputs, freightMode: rate.mode, route: rate.route || inputs.route, freightOption: option }
}

const quoteSummary = (results: ReturnType<typeof generateFullPricing>) => ({
  fobPrice: String(results.fobPrice), cifPrice: String(results.cifPrice), netProfit: String(results.netProfit), netMarginPercent: String(results.netMarginPercent)
})

const customerFacingQuote = async (quote: typeof quotes.$inferSelect, proposal?: typeof proposals.$inferSelect | null) => {
  const inputs = quote.inputs as Record<string, unknown>
  const results = quote.results as Record<string, unknown>
  const [settings] = await getDb().select().from(organizationSettings).where(eq(organizationSettings.organizationId, quote.organizationId)).limit(1)
  return {
    quoteNumber: quote.quoteNumber, status: quote.status,
    product: { name: inputs.productName, grade: inputs.grade, origin: inputs.origin, quantityKg: inputs.quantityKg, grossWeightKg: inputs.grossWeightKg, packagingType: inputs.packagingType },
    shipping: { mode: inputs.freightMode, route: inputs.route, portOfDispatch: inputs.portOfDispatch, destination: inputs.destination, deliveryTerms: inputs.deliveryTerms, paymentTerms: inputs.paymentTerms },
    pricing: { fobUSD: results.fobUSD, cifUSD: results.cifUSD, fobPerKgUSD: results.fobPerKgUSD, cifPerKgUSD: results.cifPerKgUSD, exchangeRate: results.exchangeRate },
    company: settings ? { name: settings.companyName, address: settings.companyAddress, contact: settings.companyContact } : null,
    proposal: proposal ? { tone: proposal.tone, text: proposal.text } : null,
    createdAt: quote.createdAt.toISOString()
  }
}

async function health() {
  const started = Date.now()
  try {
    await getDb().execute(sql`select 1`)
    return dataResponse({ status: 'ok', database: 'ok', latencyMs: Date.now() - started, version: CALCULATION_VERSION })
  } catch { return dataResponse({ status: 'degraded', database: 'unavailable', version: CALCULATION_VERSION }, 503) }
}

async function publicShare(request: Request, token: string) {
  await enforceRateLimit('public-share', clientIp(request), 60)
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link was not found')
  const hash = createHash('sha256').update(token).digest('hex')
  const db = getDb()
  const [link] = await db.select().from(shareLinks).where(and(eq(shareLinks.tokenHash, hash), isNull(shareLinks.revokedAt), gt(shareLinks.expiresAt, new Date()))).limit(1)
  if (!link) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link was not found or has expired')
  const quoteId = link.quoteId || (link.proposalId ? (await db.select({ quoteId: proposals.quoteId }).from(proposals).where(eq(proposals.id, link.proposalId)).limit(1))[0]?.quoteId : null)
  if (!quoteId) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Shared content was not found')
  const [quote] = await db.select().from(quotes).where(and(eq(quotes.id, quoteId), eq(quotes.organizationId, link.organizationId), isNull(quotes.deletedAt))).limit(1)
  if (!quote) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Shared content was not found')
  const [proposal] = link.proposalId ? await db.select().from(proposals).where(and(eq(proposals.id, link.proposalId), eq(proposals.organizationId, link.organizationId), isNull(proposals.deletedAt))).limit(1) : []
  await db.update(shareLinks).set({ lastAccessedAt: new Date(), updatedAt: new Date() }).where(eq(shareLinks.id, link.id))
  return dataResponse(await customerFacingQuote(quote, proposal))
}

async function settingsRoute(request: Request, auth: AuthContext) {
  const db = getDb()
  if (request.method === 'GET') {
    const [row] = await db.select().from(organizationSettings).where(eq(organizationSettings.organizationId, auth.organizationId)).limit(1)
    if (!row) throw new HttpError(404, 'SETTINGS_NOT_FOUND', 'Organization settings were not found')
    return dataResponse(serializeSettings(row))
  }
  if (request.method === 'PUT') {
    requireAdmin(auth)
    const value = settingsSchema.parse(await readJson(request))
    const [row] = await db.update(organizationSettings).set({
      defaultProcurementGstPercent: String(value.defaultGSTPercent), defaultMarginPercent: String(value.defaultMarginPercent),
      defaultExchangeRate: String(value.defaultExchangeRate), defaultInterestRate: String(value.defaultInterestRate), defaultCreditDays: value.defaultCreditDays,
      defaultRodtepPercent: String(value.defaultRodtepPercent), defaultDrawbackPercent: String(value.defaultDrawbackPercent), defaultFreightGstPercent: String(value.defaultFreightGSTPercent),
      companyName: value.companyName, companyAddress: value.companyAddress, companyContact: value.companyContact, updatedAt: new Date()
    }).where(eq(organizationSettings.organizationId, auth.organizationId)).returning()
    await writeAudit(auth, 'update', 'organization_settings', auth.organizationId)
    return dataResponse(serializeSettings(row))
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
}

async function referenceItemsRoute(request: Request, auth: AuthContext, id?: string) {
  const db = getDb()
  if (request.method === 'GET' && !id) {
    const rows = await db.select().from(referenceItems).where(and(eq(referenceItems.organizationId, auth.organizationId), eq(referenceItems.active, true))).orderBy(referenceItems.type, referenceItems.sortOrder, referenceItems.name)
    return dataResponse(rows)
  }
  requireAdmin(auth)
  if (request.method === 'POST' && !id) {
    const value = referenceItemSchema.parse(await readJson(request))
    const [row] = await db.insert(referenceItems).values({ organizationId: auth.organizationId, ...value }).returning()
    await writeAudit(auth, 'create', 'reference_item', row.id)
    return dataResponse(row, 201)
  }
  if (request.method === 'PUT' && id) {
    uuid.parse(id)
    const value = referenceItemSchema.parse(await readJson(request))
    const [row] = await db.update(referenceItems).set({ ...value, updatedAt: new Date() }).where(and(eq(referenceItems.id, id), eq(referenceItems.organizationId, auth.organizationId))).returning()
    if (!row) throw new HttpError(404, 'REFERENCE_ITEM_NOT_FOUND', 'Reference item was not found')
    await writeAudit(auth, 'update', 'reference_item', id)
    return dataResponse(row)
  }
  if (request.method === 'DELETE' && id) {
    uuid.parse(id)
    const [row] = await db.update(referenceItems).set({ active: false, updatedAt: new Date() }).where(and(eq(referenceItems.id, id), eq(referenceItems.organizationId, auth.organizationId))).returning()
    if (!row) throw new HttpError(404, 'REFERENCE_ITEM_NOT_FOUND', 'Reference item was not found')
    await writeAudit(auth, 'deactivate', 'reference_item', id)
    return new Response(null, { status: 204 })
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
}

async function freightRatesRoute(request: Request, auth: AuthContext, id?: string) {
  const db = getDb()
  if (request.method === 'GET' && !id) {
    const mode = new URL(request.url).searchParams.get('mode')
    if (mode && mode !== 'air' && mode !== 'sea') throw new HttpError(400, 'INVALID_MODE', 'Freight mode must be air or sea')
    const rows = await db.select().from(freightRates).where(and(
      eq(freightRates.organizationId, auth.organizationId), eq(freightRates.active, true),
      mode ? eq(freightRates.mode, mode as 'air' | 'sea') : undefined
    )).orderBy(freightRates.mode, freightRates.provider)
    return dataResponse(rows.map(serializeFreightRate))
  }
  requireAdmin(auth)
  if (request.method === 'POST' && !id) {
    const value = freightRateSchema.parse(await readJson(request))
    const [row] = await db.insert(freightRates).values({ organizationId: auth.organizationId, ...value, baseRate: String(value.baseRate), gstPercent: String(value.gstPercent) }).returning()
    await writeAudit(auth, 'create', 'freight_rate', row.id, { mode: row.mode })
    return dataResponse(serializeFreightRate(row), 201)
  }
  if (request.method === 'PUT' && id) {
    uuid.parse(id)
    const { value, version } = freightRateUpdateSchema.parse(await readJson(request))
    const [row] = await db.update(freightRates).set({ ...value, baseRate: String(value.baseRate), gstPercent: String(value.gstPercent), version: version + 1, updatedAt: new Date() }).where(and(eq(freightRates.id, id), eq(freightRates.organizationId, auth.organizationId), eq(freightRates.version, version))).returning()
    if (!row) throw new HttpError(409, 'VERSION_CONFLICT', 'Freight rate was changed by another user')
    await writeAudit(auth, 'update', 'freight_rate', id, { version: row.version })
    return dataResponse(serializeFreightRate(row))
  }
  if (request.method === 'DELETE' && id) {
    uuid.parse(id)
    const [row] = await db.update(freightRates).set({ active: false, updatedAt: new Date() }).where(and(eq(freightRates.id, id), eq(freightRates.organizationId, auth.organizationId))).returning()
    if (!row) throw new HttpError(404, 'FREIGHT_RATE_NOT_FOUND', 'Freight rate was not found')
    await writeAudit(auth, 'deactivate', 'freight_rate', id)
    return new Response(null, { status: 204 })
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
}

async function quotesRoute(request: Request, auth: AuthContext, id?: string, action?: string) {
  const db = getDb()
  if (request.method === 'GET' && !id) {
    const url = new URL(request.url)
    const query = listQuerySchema.parse(Object.fromEntries(url.searchParams))
    if (query.includeDeleted) requireAdmin(auth)
    const filters = [eq(quotes.organizationId, auth.organizationId)]
    if (!query.includeDeleted) filters.push(isNull(quotes.deletedAt))
    if (query.status) filters.push(eq(quotes.status, query.status))
    if (query.cursor) {
      const cursor = decodeCursor(query.cursor)
      filters.push(or(lt(quotes.createdAt, cursor.createdAt), and(eq(quotes.createdAt, cursor.createdAt), lt(quotes.id, cursor.id)))!)
    }
    const rows = await db.select().from(quotes).where(and(...filters)).orderBy(desc(quotes.createdAt), desc(quotes.id)).limit(query.limit + 1)
    const hasMore = rows.length > query.limit
    const page = rows.slice(0, query.limit)
    return dataResponse({ items: page.map(serializeQuote), nextCursor: hasMore ? encodeCursor(page[page.length - 1].createdAt, page[page.length - 1].id) : null })
  }
  if (request.method === 'POST' && !id) {
    const value = quoteCreateSchema.parse(await readJson(request))
    const inputs = await freightSnapshot(auth, value.inputs)
    const results = generateFullPricing(inputs)
    const summary = quoteSummary(results)
    const id = randomUUID()
    const number = quoteNumber()
    await getSql().transaction(tx => [
      tx`insert into "quotes" ("id", "organization_id", "quote_number", "status", "calculation_version", "inputs", "results", "product_name", "destination", "fob_price", "cif_price", "net_profit", "net_margin_percent", "created_by", "updated_by") values (${id}, ${auth.organizationId}, ${number}, ${value.status}, ${CALCULATION_VERSION}, ${JSON.stringify(inputs)}::jsonb, ${JSON.stringify(results)}::jsonb, ${inputs.productName}, ${inputs.destination}, ${summary.fobPrice}, ${summary.cifPrice}, ${summary.netProfit}, ${summary.netMarginPercent}, ${auth.userId}, ${auth.userId})`,
      tx`insert into "audit_events" ("organization_id", "actor_id", "action", "entity_type", "entity_id", "metadata") values (${auth.organizationId}, ${auth.userId}, 'create', 'quote', ${id}, ${JSON.stringify({ quoteNumber: number })}::jsonb)`
    ])
    const [row] = await db.select().from(quotes).where(eq(quotes.id, id)).limit(1)
    if (!row) throw new HttpError(500, 'QUOTE_CREATE_FAILED', 'Quote could not be created')
    return dataResponse(serializeQuote(row), 201)
  }
  if (!id) throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
  if (action === 'restore' && request.method === 'POST') {
    requireAdmin(auth)
    uuid.parse(id)
    const [row] = await db.update(quotes).set({ deletedAt: null, deletedBy: null, updatedAt: new Date(), updatedBy: auth.userId }).where(and(eq(quotes.id, id), eq(quotes.organizationId, auth.organizationId))).returning()
    if (!row) throw new HttpError(404, 'QUOTE_NOT_FOUND', 'Quote was not found')
    await writeAudit(auth, 'restore', 'quote', id)
    return dataResponse(serializeQuote(row))
  }
  const current = await getQuote(auth, id, request.method === 'DELETE')
  if (request.method === 'GET' && !action) return dataResponse(serializeQuote(current))
  if (request.method === 'PATCH' && !action) {
    const value = quoteUpdateSchema.parse(await readJson(request))
    const inputs = value.inputs ? await freightSnapshot(auth, value.inputs) : current.inputs as QuoteInputs
    const results = generateFullPricing(inputs)
    const summary = quoteSummary(results)
    const [row] = await db.update(quotes).set({
      status: value.status ?? current.status, calculationVersion: CALCULATION_VERSION, inputs, results,
      productName: inputs.productName, destination: inputs.destination, ...summary, version: value.version + 1, updatedBy: auth.userId, updatedAt: new Date()
    }).where(and(eq(quotes.id, id), eq(quotes.organizationId, auth.organizationId), eq(quotes.version, value.version), isNull(quotes.deletedAt))).returning()
    if (!row) throw new HttpError(409, 'VERSION_CONFLICT', 'Quote was changed by another user')
    await writeAudit(auth, 'update', 'quote', id, { version: row.version })
    return dataResponse(serializeQuote(row))
  }
  if (request.method === 'DELETE' && !action) {
    if (auth.role !== 'org:admin' && (current.createdBy !== auth.userId || current.status !== 'draft')) throw new HttpError(403, 'DELETE_NOT_ALLOWED', 'Members can only delete their own draft quotes')
    const [row] = await db.update(quotes).set({ deletedAt: new Date(), deletedBy: auth.userId, updatedBy: auth.userId, updatedAt: new Date() }).where(and(eq(quotes.id, id), eq(quotes.organizationId, auth.organizationId), isNull(quotes.deletedAt))).returning()
    if (!row) throw new HttpError(404, 'QUOTE_NOT_FOUND', 'Quote was not found')
    await writeAudit(auth, 'delete', 'quote', id)
    return new Response(null, { status: 204 })
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
}

async function proposalRoute(request: Request, auth: AuthContext, quoteId: string, generateOnly = false) {
  const quote = await getQuote(auth, quoteId)
  const db = getDb()
  if (request.method === 'GET' && !generateOnly) {
    const rows = await db.select().from(proposals).where(and(eq(proposals.quoteId, quoteId), eq(proposals.organizationId, auth.organizationId), isNull(proposals.deletedAt))).orderBy(desc(proposals.createdAt))
    return dataResponse(rows)
  }
  if (request.method !== 'POST') throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
  const value = proposalSchema.parse(await readJson(request))
  if (value.useAI) await enforceAiRateLimit(`${auth.organizationId}:${auth.userId}`)
  const started = Date.now()
  const result = await buildProposal(serializeQuote(quote), value.tone, value.useAI)
  if (generateOnly) return dataResponse(result)
  const proposalId = randomUUID()
  await getSql().transaction(tx => [
    tx`insert into "proposals" ("id", "organization_id", "quote_id", "tone", "text", "source", "model", "prompt_version", "created_by") values (${proposalId}, ${auth.organizationId}, ${quoteId}, ${value.tone}, ${result.text}, ${result.source}, ${result.model || null}, ${result.promptVersion}, ${auth.userId})`,
    tx`insert into "ai_generation_events" ("organization_id", "actor_id", "quote_id", "proposal_id", "model", "status", "latency_ms", "input_tokens", "output_tokens", "error_code") values (${auth.organizationId}, ${auth.userId}, ${quoteId}, ${proposalId}, ${result.model || 'template'}, ${result.source === 'ai' ? 'success' : 'fallback'}, ${Date.now() - started}, ${result.inputTokens || null}, ${result.outputTokens || null}, ${result.errorCode || null})`,
    tx`insert into "audit_events" ("organization_id", "actor_id", "action", "entity_type", "entity_id", "metadata") values (${auth.organizationId}, ${auth.userId}, 'create', 'proposal', ${proposalId}, ${JSON.stringify({ source: result.source })}::jsonb)`
  ])
  const [proposal] = await db.select().from(proposals).where(and(eq(proposals.id, proposalId), eq(proposals.organizationId, auth.organizationId))).limit(1)
  if (!proposal) throw new HttpError(500, 'PROPOSAL_CREATE_FAILED', 'Proposal could not be created')
  return dataResponse(proposal, 201)
}

async function pdfRoute(auth: AuthContext, quoteId: string) {
  const quote = await getQuote(auth, quoteId)
  const [settings] = await getDb().select().from(organizationSettings).where(eq(organizationSettings.organizationId, auth.organizationId)).limit(1)
  const buffer = await renderQuotePdf(serializeQuote(quote), { name: settings?.companyName || 'PureNest Ventures', address: settings?.companyAddress || '', contact: settings?.companyContact || '' })
  return new Response(new Uint8Array(buffer), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${quote.quoteNumber}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } })
}

async function shareLinksRoute(request: Request, auth: AuthContext, id?: string) {
  const db = getDb()
  if (request.method === 'POST' && !id) {
    await enforceRateLimit('share-create', `${auth.organizationId}:${auth.userId}`, 20)
    const value = shareLinkSchema.parse(await readJson(request))
    let organizationId = auth.organizationId
    if (value.quoteId) await getQuote(auth, value.quoteId)
    if (value.proposalId) {
      const [proposal] = await db.select().from(proposals).where(and(eq(proposals.id, value.proposalId), eq(proposals.organizationId, auth.organizationId), isNull(proposals.deletedAt))).limit(1)
      if (!proposal) throw new HttpError(404, 'PROPOSAL_NOT_FOUND', 'Proposal was not found')
      organizationId = proposal.organizationId
    }
    const token = randomBytes(32).toString('base64url')
    const [row] = await db.insert(shareLinks).values({
      organizationId, quoteId: value.quoteId, proposalId: value.proposalId,
      tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + value.expiresInDays * 86_400_000), createdBy: auth.userId
    }).returning()
    await writeAudit(auth, 'create', 'share_link', row.id, { expiresAt: row.expiresAt.toISOString() })
    return dataResponse({ id: row.id, token, expiresAt: row.expiresAt }, 201)
  }
  if (request.method === 'DELETE' && id) {
    uuid.parse(id)
    const [row] = await db.update(shareLinks).set({ revokedAt: new Date(), updatedAt: new Date() }).where(and(eq(shareLinks.id, id), eq(shareLinks.organizationId, auth.organizationId), isNull(shareLinks.revokedAt))).returning()
    if (!row) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link was not found')
    await writeAudit(auth, 'revoke', 'share_link', id)
    return new Response(null, { status: 204 })
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method is not allowed')
}

async function exchangeRateRoute(auth: AuthContext) {
  await enforceRateLimit('exchange-rate', `${auth.organizationId}:${auth.userId}`, 30)
  const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5_000) })
  if (!response.ok) throw new HttpError(502, 'EXCHANGE_RATE_UNAVAILABLE', 'Live exchange rate is unavailable')
  const payload = z.object({ rates: z.object({ INR: z.number().positive() }) }).parse(await response.json())
  return dataResponse({ rate: payload.rates.INR, currency: 'USD/INR', source: 'exchangerate-api.com', timestamp: new Date().toISOString() })
}

async function dispatchApi(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const routedPath = url.searchParams.get('__path') || url.pathname.replace(/^\/api\/?/, '')
  const path = routedPath.split('/').filter(Boolean).map(decodeURIComponent)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS' } })
    if (path[0] === 'health' && request.method === 'GET') return await health()
    if (path[0] === 'public' && path[1] === 'share' && path[2] && request.method === 'GET') return await publicShare(request, path[2])
    enforceSameOrigin(request)
    const auth = await requireAuth(request)
    if (path[0] === 'settings') return await settingsRoute(request, auth)
    if (path[0] === 'reference-items') return await referenceItemsRoute(request, auth, path[1])
    if (path[0] === 'freight-rates') return await freightRatesRoute(request, auth, path[1])
    if (path[0] === 'quotes' && path[1] && path[2] === 'proposals') return await proposalRoute(request, auth, path[1])
    if (path[0] === 'quotes' && path[1] && path[2] === 'pdf' && request.method === 'GET') return await pdfRoute(auth, path[1])
    if (path[0] === 'quotes') return await quotesRoute(request, auth, path[1], path[2])
    if (path[0] === 'share-links') return await shareLinksRoute(request, auth, path[1])
    if (path[0] === 'ai' && path[1] === 'proposals') {
      const quoteId = new URL(request.url).searchParams.get('quoteId')
      if (!quoteId) throw new HttpError(400, 'QUOTE_ID_REQUIRED', 'quoteId is required')
      return await proposalRoute(request, auth, quoteId)
    }
    if (path[0] === 'exchange-rate' && request.method === 'GET') return await exchangeRateRoute(auth)
  throw new HttpError(404, 'NOT_FOUND', 'API route was not found')
}

export async function handleApi(request: Request): Promise<Response> {
  const id = requestId(request)
  const started = Date.now()
  try {
    const response = await dispatchApi(request)
    const headers = new Headers(response.headers)
    headers.set('X-Request-ID', id)
    console.log(JSON.stringify({ level: 'info', requestId: id, method: request.method, path: new URL(request.url).pathname, status: response.status, durationMs: Date.now() - started }))
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
  } catch (error) {
    if (!(error instanceof HttpError) || error.status >= 500) Sentry.captureException(error, { tags: { requestId: id } })
    console.error(JSON.stringify({ level: 'error', requestId: id, method: request.method, path: new URL(request.url).pathname, status: error instanceof HttpError ? error.status : 500, durationMs: Date.now() - started, code: error instanceof HttpError ? error.code : 'INTERNAL_ERROR' }))
    return errorResponse(error, id)
  }
}
