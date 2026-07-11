import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { getDb, getSql } from './db'
import { organizationSettings, organizations, referenceItems } from './db/schema'
import { handleApi } from './router'

const enabled = Boolean(process.env.INTEGRATION_DATABASE_URL)
if (process.env.INTEGRATION_DATABASE_URL) process.env.DATABASE_URL = process.env.INTEGRATION_DATABASE_URL
const integration = describe.skipIf(!enabled)
const organizationId = randomUUID()
const clerkOrganizationId = `org_test_${randomUUID()}`
const userId = `user_test_${randomUUID()}`

const headers = (overrides: Record<string, string> = {}) => ({
  'content-type': 'application/json', 'x-test-user-id': userId, 'x-test-org-id': clerkOrganizationId,
  'x-test-org-uuid': organizationId, 'x-test-role': 'org:admin', ...overrides
})

const input = {
  productName: 'Integration Pepper', grade: 'FAQ', origin: 'India', quantityKg: 100, grossWeightKg: 110, packagingType: '25 Kg PP Bag',
  pricePerKg: 500, bufferPerKg: 5, gstPercent: 5, exchangeRate: 83, profitMarginPercent: 10, packagingLaborHandling: 1000,
  localTransport: 500, portHandling: 0, freightCost: 0, insuranceCost: 100, route: '', destination: 'Dubai', portOfDispatch: 'Kochi',
  freightMode: 'air', freightItemId: '', freightOption: null, creditDays: 30, annualInterestRate: 12, paymentTerms: 'LC at Sight',
  deliveryTerms: 'CIF', rodtepPercent: 0.5, drawbackPercent: 0, eligibleGSTCharges: []
}

integration('quote API with Neon', () => {
  beforeAll(async () => {
    const db = getDb()
    await db.insert(organizations).values({ id: organizationId, clerkOrganizationId, name: 'Integration Test' })
    await db.insert(organizationSettings).values({ organizationId })
  })

  afterAll(async () => { await getDb().delete(organizations).where(eq(organizations.id, organizationId)) })

  it('creates, reads, recalculates, locks and soft-deletes a quote', async () => {
    const createdResponse = await handleApi(new Request('https://app.example.com/api/quotes', { method: 'POST', headers: headers(), body: JSON.stringify({ inputs: input, status: 'draft' }) }))
    expect(createdResponse.status).toBe(201)
    const created = (await createdResponse.json()).data
    expect(created.results.calculationVersion).toBeTruthy()
    expect(created.results.cifPrice).toBeGreaterThan(created.results.fobPrice)

    const readResponse = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { headers: headers() }))
    expect(readResponse.status).toBe(200)

    const updatedResponse = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { method: 'PATCH', headers: headers(), body: JSON.stringify({ inputs: { ...input, pricePerKg: 550 }, version: created.version }) }))
    expect(updatedResponse.status).toBe(200)
    const updated = (await updatedResponse.json()).data
    expect(updated.version).toBe(created.version + 1)
    expect(updated.results.procurementCost).toBeGreaterThan(created.results.procurementCost)

    const staleResponse = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { method: 'PATCH', headers: headers(), body: JSON.stringify({ status: 'sent', version: created.version }) }))
    expect(staleResponse.status).toBe(409)

    const wrongOrganizationResponse = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { headers: headers({ 'x-test-org-uuid': randomUUID() }) }))
    expect(wrongOrganizationResponse.status).toBe(404)

    const forbiddenDelete = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { method: 'DELETE', headers: headers({ 'x-test-user-id': 'another-member', 'x-test-role': 'org:member' }) }))
    expect(forbiddenDelete.status).toBe(403)

    const deleteResponse = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { method: 'DELETE', headers: headers() }))
    expect(deleteResponse.status).toBe(204)
    const deletedRead = await handleApi(new Request(`https://app.example.com/api/quotes/${created.id}`, { headers: headers() }))
    expect(deletedRead.status).toBe(404)
  })

  it('creates a customer-only share and enforces revocation', async () => {
    const createdResponse = await handleApi(new Request('https://app.example.com/api/quotes', { method: 'POST', headers: headers(), body: JSON.stringify({ inputs: input, status: 'draft' }) }))
    const quote = (await createdResponse.json()).data
    const shareResponse = await handleApi(new Request('https://app.example.com/api/share-links', { method: 'POST', headers: headers(), body: JSON.stringify({ quoteId: quote.id, expiresInDays: 7 }) }))
    expect(shareResponse.status).toBe(201)
    const share = (await shareResponse.json()).data

    const publicResponse = await handleApi(new Request(`https://app.example.com/api/public/share/${share.token}`))
    expect(publicResponse.status).toBe(200)
    const publicQuote = (await publicResponse.json()).data
    expect(publicQuote.pricing.cifUSD).toBeTruthy()
    expect(publicQuote.inputs).toBeUndefined()
    expect(publicQuote.pricing.netProfit).toBeUndefined()

    const revokeResponse = await handleApi(new Request(`https://app.example.com/api/share-links/${share.id}`, { method: 'DELETE', headers: headers() }))
    expect(revokeResponse.status).toBe(204)
    expect((await handleApi(new Request(`https://app.example.com/api/public/share/${share.token}`))).status).toBe(404)
  })

  it('rolls back a failed database transaction', async () => {
    const name = `Rollback ${randomUUID()}`
    await expect(getSql().transaction(tx => [
      tx`insert into "reference_items" ("organization_id", "type", "name") values (${organizationId}, 'route', ${name})`,
      tx`select 1 / 0`
    ])).rejects.toBeTruthy()
    const rows = await getDb().select().from(referenceItems).where(eq(referenceItems.name, name))
    expect(rows).toHaveLength(0)
  })
})
