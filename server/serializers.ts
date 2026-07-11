import type { InferSelectModel } from 'drizzle-orm'
import type { freightRates, organizationSettings, quotes } from './db/schema.js'

const number = (value: string | number | null) => value === null ? null : Number(value)

export const serializeSettings = (row: InferSelectModel<typeof organizationSettings>) => ({
  defaultGSTPercent: number(row.defaultProcurementGstPercent), defaultMarginPercent: number(row.defaultMarginPercent),
  defaultExchangeRate: number(row.defaultExchangeRate), defaultInterestRate: number(row.defaultInterestRate), defaultCreditDays: row.defaultCreditDays,
  defaultRodtepPercent: number(row.defaultRodtepPercent), defaultDrawbackPercent: number(row.defaultDrawbackPercent), defaultFreightGSTPercent: number(row.defaultFreightGstPercent),
  companyName: row.companyName, companyAddress: row.companyAddress, companyContact: row.companyContact, lastExchangeRateUpdate: row.updatedAt.toISOString()
})

export const serializeFreightRate = (row: InferSelectModel<typeof freightRates>) => ({ ...row, baseRate: number(row.baseRate), gstPercent: number(row.gstPercent) })
export const serializeQuote = (row: InferSelectModel<typeof quotes>) => ({ ...row, fobPrice: number(row.fobPrice), cifPrice: number(row.cifPrice), netProfit: number(row.netProfit), netMarginPercent: number(row.netMarginPercent) })
