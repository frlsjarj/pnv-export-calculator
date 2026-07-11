import { sql } from 'drizzle-orm'
import { boolean, check, index, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

export const quoteStatus = pgEnum('quote_status', ['draft', 'sent', 'approved', 'rejected', 'revised'])
export const freightMode = pgEnum('freight_mode', ['air', 'sea'])
export const proposalSource = pgEnum('proposal_source', ['template', 'ai'])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkOrganizationId: text('clerk_organization_id').notNull(),
  name: text('name').notNull().default('PureNest Ventures'),
  ...timestamps
}, table => [uniqueIndex('organizations_clerk_org_uidx').on(table.clerkOrganizationId)])

export const organizationSettings = pgTable('organization_settings', {
  organizationId: uuid('organization_id').primaryKey().references(() => organizations.id, { onDelete: 'cascade' }),
  defaultProcurementGstPercent: numeric('default_procurement_gst_percent', { precision: 7, scale: 4 }).notNull().default('5'),
  defaultMarginPercent: numeric('default_margin_percent', { precision: 7, scale: 4 }).notNull().default('15'),
  defaultExchangeRate: numeric('default_exchange_rate', { precision: 12, scale: 4 }).notNull().default('83'),
  defaultInterestRate: numeric('default_interest_rate', { precision: 7, scale: 4 }).notNull().default('12'),
  defaultCreditDays: integer('default_credit_days').notNull().default(0),
  defaultRodtepPercent: numeric('default_rodtep_percent', { precision: 7, scale: 4 }).notNull().default('0.5'),
  defaultDrawbackPercent: numeric('default_drawback_percent', { precision: 7, scale: 4 }).notNull().default('0'),
  defaultFreightGstPercent: numeric('default_freight_gst_percent', { precision: 7, scale: 4 }).notNull().default('18'),
  companyName: text('company_name').notNull().default('PureNest Ventures'),
  companyAddress: text('company_address').notNull().default(''),
  companyContact: text('company_contact').notNull().default(''),
  ...timestamps
}, table => [
  check('organization_settings_credit_days_nonnegative', sql`${table.defaultCreditDays} >= 0`),
  check('organization_settings_exchange_rate_positive', sql`${table.defaultExchangeRate} > 0`),
  check('organization_settings_percentages_valid', sql`${table.defaultProcurementGstPercent} between 0 and 100 and ${table.defaultMarginPercent} between 0 and 100 and ${table.defaultInterestRate} between 0 and 100 and ${table.defaultRodtepPercent} between 0 and 100 and ${table.defaultDrawbackPercent} between 0 and 100 and ${table.defaultFreightGstPercent} between 0 and 100`)
])

export const referenceItems = pgTable('reference_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  name: text('name').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
  ...timestamps
}, table => [
  uniqueIndex('reference_items_org_type_name_uidx').on(table.organizationId, table.type, table.name),
  index('reference_items_org_type_idx').on(table.organizationId, table.type),
  check('reference_items_type_valid', sql`${table.type} in ('product','grade','route','port','packaging','payment_term','delivery_term')`)
])

export const freightRates = pgTable('freight_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  mode: freightMode('mode').notNull(),
  provider: text('provider').notNull(),
  route: text('route').notNull(),
  baseRate: numeric('base_rate', { precision: 18, scale: 4 }).notNull().default('0'),
  rateUnit: text('rate_unit').notNull().default('per_kg'),
  gstPercent: numeric('gst_percent', { precision: 7, scale: 4 }).notNull().default('18'),
  charges: jsonb('charges').$type<Record<string, number>>().notNull().default({}),
  version: integer('version').notNull().default(1),
  active: boolean('active').notNull().default(true),
  ...timestamps
}, table => [
  index('freight_rates_org_mode_idx').on(table.organizationId, table.mode, table.active),
  check('freight_rates_base_rate_nonnegative', sql`${table.baseRate} >= 0`),
  check('freight_rates_gst_valid', sql`${table.gstPercent} between 0 and 100`),
  check('freight_rates_version_positive', sql`${table.version} > 0`)
])

export const quotes = pgTable('quotes', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  quoteNumber: text('quote_number').notNull(),
  status: quoteStatus('status').notNull().default('draft'),
  calculationVersion: text('calculation_version').notNull(),
  inputs: jsonb('inputs').$type<Record<string, unknown>>().notNull(),
  results: jsonb('results').$type<Record<string, unknown>>().notNull(),
  productName: text('product_name').notNull(),
  destination: text('destination').notNull().default(''),
  fobPrice: numeric('fob_price', { precision: 18, scale: 2 }).notNull(),
  cifPrice: numeric('cif_price', { precision: 18, scale: 2 }).notNull(),
  netProfit: numeric('net_profit', { precision: 18, scale: 2 }).notNull(),
  netMarginPercent: numeric('net_margin_percent', { precision: 9, scale: 4 }).notNull(),
  version: integer('version').notNull().default(1),
  createdBy: text('created_by').notNull(),
  updatedBy: text('updated_by').notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  deletedBy: text('deleted_by'),
  ...timestamps
}, table => [
  uniqueIndex('quotes_org_number_uidx').on(table.organizationId, table.quoteNumber),
  index('quotes_org_created_idx').on(table.organizationId, table.createdAt),
  index('quotes_org_status_idx').on(table.organizationId, table.status),
  check('quotes_version_positive', sql`${table.version} > 0`),
  check('quotes_summary_amounts_nonnegative', sql`${table.fobPrice} >= 0 and ${table.cifPrice} >= 0`)
])

export const proposals = pgTable('proposals', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  quoteId: uuid('quote_id').notNull().references(() => quotes.id, { onDelete: 'cascade' }),
  tone: text('tone').notNull(),
  text: text('text').notNull(),
  source: proposalSource('source').notNull().default('template'),
  model: text('model'),
  promptVersion: text('prompt_version').notNull().default('v1'),
  createdBy: text('created_by').notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  ...timestamps
}, table => [
  index('proposals_org_quote_idx').on(table.organizationId, table.quoteId),
  check('proposals_tone_valid', sql`${table.tone} in ('formal','premium','whatsapp','email')`)
])

export const shareLinks = pgTable('share_links', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  quoteId: uuid('quote_id').references(() => quotes.id, { onDelete: 'cascade' }),
  proposalId: uuid('proposal_id').references(() => proposals.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  lastAccessedAt: timestamp('last_accessed_at', { withTimezone: true }),
  createdBy: text('created_by').notNull(),
  ...timestamps
}, table => [
  uniqueIndex('share_links_token_hash_uidx').on(table.tokenHash),
  index('share_links_org_idx').on(table.organizationId),
  check('share_links_exactly_one_target', sql`num_nonnulls(${table.quoteId}, ${table.proposalId}) = 1`),
  check('share_links_expiry_after_creation', sql`${table.expiresAt} > ${table.createdAt}`)
])

export const auditEvents = pgTable('audit_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  actorId: text('actor_id').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, table => [index('audit_events_org_created_idx').on(table.organizationId, table.createdAt)])

export const aiGenerationEvents = pgTable('ai_generation_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  actorId: text('actor_id').notNull(),
  quoteId: uuid('quote_id').references(() => quotes.id, { onDelete: 'set null' }),
  proposalId: uuid('proposal_id').references(() => proposals.id, { onDelete: 'set null' }),
  model: text('model').notNull(),
  status: text('status').notNull(),
  latencyMs: integer('latency_ms').notNull(),
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  errorCode: text('error_code'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, table => [
  index('ai_events_org_created_idx').on(table.organizationId, table.createdAt),
  check('ai_events_latency_nonnegative', sql`${table.latencyMs} >= 0`)
])
