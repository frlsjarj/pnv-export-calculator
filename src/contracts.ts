import { z } from 'zod'

const money = z.coerce.number().finite().min(0).max(1_000_000_000)
const percent = z.coerce.number().finite().min(0).max(100)
const shortText = z.string().trim().max(200)

export const eligibleGstChargeSchema = z.object({
  label: z.string().trim().max(100).optional(), amount: money, gstPercent: percent
}).strict()

export const freightOptionSchema = z.object({
  id: z.string().uuid().optional(), transportMode: z.enum(['air', 'sea']).default('air'),
  provider: shortText.optional(), airline: shortText.optional(), route: shortText.optional(), grossWeightKg: money.optional(),
  freightRate: money.optional(), fixedFreightCharges: money.optional(), gstOnFreightPercent: percent.optional(),
  seaFreightCost: money.optional(), seaLogisticsCharges: money.optional(), tspChargePerKg: money.optional(),
  unloadingChargePerKg: money.optional(), awbFee: money.optional(), pcaFee: money.optional(), amsFee: money.optional(),
  plantQuarantineFee: money.optional(), healthCertificateFee: money.optional(), handlingCharges: money.optional(), sampleTestingFee: money.optional()
}).strict()

export const quoteInputsSchema = z.object({
  productName: z.string().trim().min(1).max(200), grade: shortText.default(''), origin: shortText.default('India'),
  quantityKg: money.positive(), grossWeightKg: money.default(0), packagingType: shortText.default(''),
  pricePerKg: money.positive(), bufferPerKg: money.default(0), gstPercent: percent,
  exchangeRate: money.positive(), profitMarginPercent: percent,
  packagingLaborHandling: money.default(0), localTransport: money.default(0), portHandling: money.default(0),
  freightCost: money.default(0), insuranceCost: money.default(0), route: shortText.default(''), destination: shortText.default(''),
  portOfDispatch: shortText.default(''), freightMode: z.enum(['air', 'sea']).default('air'), freightItemId: z.string().uuid().or(z.literal('')).default(''),
  freightOption: freightOptionSchema.nullable().default(null), creditDays: z.coerce.number().int().min(0).max(3650),
  annualInterestRate: percent, paymentTerms: shortText.default(''), deliveryTerms: shortText.default(''),
  rodtepPercent: percent, drawbackPercent: percent, eligibleGSTCharges: z.array(eligibleGstChargeSchema).max(50).default([])
}).strict()

export const quoteStatusSchema = z.enum(['draft', 'sent', 'approved', 'rejected', 'revised'])
export const quoteCreateSchema = z.object({ inputs: quoteInputsSchema, status: quoteStatusSchema.default('draft') }).strict()
export const quoteUpdateSchema = z.object({ inputs: quoteInputsSchema.optional(), status: quoteStatusSchema.optional(), version: z.number().int().positive() }).strict()

export const settingsSchema = z.object({
  defaultGSTPercent: percent, defaultMarginPercent: percent, defaultExchangeRate: money.positive(),
  defaultInterestRate: percent, defaultCreditDays: z.coerce.number().int().min(0).max(3650),
  defaultRodtepPercent: percent, defaultDrawbackPercent: percent, defaultFreightGSTPercent: percent,
  companyName: z.string().trim().min(1).max(200), companyAddress: z.string().trim().max(1000), companyContact: z.string().trim().max(500),
  lastExchangeRateUpdate: z.string().datetime().nullable().optional()
}).strict()

export const referenceItemSchema = z.object({
  type: z.enum(['product', 'grade', 'route', 'port', 'packaging', 'payment_term', 'delivery_term']),
  name: z.string().trim().min(1).max(200), metadata: z.record(z.string(), z.unknown()).default({}), sortOrder: z.number().int().min(0).max(10000).default(0), active: z.boolean().default(true)
}).strict()

const airChargesSchema = z.object({
  tspChargePerKg: money.default(1), unloadingChargePerKg: money.default(0.77), cg: money.default(420),
  awbFee: money.default(250), pcaFee: money.default(125), amsFee: money.default(0), plantQuarantineFee: money.default(1000),
  healthCertificateFee: money.default(750), handlingCharges: money.default(2500), sampleTestingFee: money.default(1888)
}).strict()
const seaChargesSchema = z.object({ portHandling: money.default(0), documentation: money.default(0), other: money.default(0) }).strict()

export const freightRateSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('air'), provider: z.string().trim().min(1).max(200), route: shortText, baseRate: money, rateUnit: z.literal('per_kg').default('per_kg'), gstPercent: percent, charges: airChargesSchema, active: z.boolean().default(true) }).strict(),
  z.object({ mode: z.literal('sea'), provider: z.string().trim().min(1).max(200), route: shortText, baseRate: money, rateUnit: z.enum(['fixed', 'per_kg']).default('fixed'), gstPercent: percent, charges: seaChargesSchema, active: z.boolean().default(true) }).strict()
])

export const freightRateUpdateSchema = z.object({ value: freightRateSchema, version: z.number().int().positive() }).strict()
export const proposalSchema = z.object({ tone: z.enum(['formal', 'premium', 'whatsapp', 'email']).default('formal'), useAI: z.boolean().default(true) }).strict()
export const shareLinkSchema = z.object({ quoteId: z.string().uuid().optional(), proposalId: z.string().uuid().optional(), expiresInDays: z.number().int().min(1).max(30).default(7) }).strict().refine(v => Number(Boolean(v.quoteId)) + Number(Boolean(v.proposalId)) === 1, 'Exactly one target is required')

export type QuoteInputs = z.infer<typeof quoteInputsSchema>
export type Settings = z.infer<typeof settingsSchema>
export type FreightRateInput = z.infer<typeof freightRateSchema>

export interface ApiErrorBody { error: { code: string; message: string; requestId: string; details?: unknown } }
export interface ApiData<T> { data: T }
