import { describe, expect, it } from 'vitest'
import { freightRateSchema, quoteInputsSchema, settingsSchema } from './contracts'

const validQuote = {
  productName: 'Pepper', grade: '', origin: 'India', quantityKg: 100, grossWeightKg: 110, packagingType: '', pricePerKg: 500,
  bufferPerKg: 0, gstPercent: 5, exchangeRate: 83, profitMarginPercent: 10, packagingLaborHandling: 0, localTransport: 0,
  portHandling: 0, freightCost: 0, insuranceCost: 0, route: '', destination: '', portOfDispatch: '', freightMode: 'air', freightItemId: '',
  freightOption: null, creditDays: 0, annualInterestRate: 12, paymentTerms: '', deliveryTerms: '', rodtepPercent: 0, drawbackPercent: 0, eligibleGSTCharges: []
}

describe('API validation contracts', () => {
  it('rejects unknown quote fields', () => expect(() => quoteInputsSchema.parse({ ...validQuote, injected: true })).toThrow())
  it('rejects negative money and percentages over 100', () => {
    expect(() => quoteInputsSchema.parse({ ...validQuote, pricePerKg: -1 })).toThrow()
    expect(() => quoteInputsSchema.parse({ ...validQuote, gstPercent: 101 })).toThrow()
  })
  it('requires the complete typed settings document', () => expect(() => settingsSchema.parse({ defaultGSTPercent: 5 })).toThrow())
  it('rejects air-only charges on a sea freight rate', () => expect(() => freightRateSchema.parse({ mode: 'sea', provider: 'Carrier', route: 'COK-DXB', baseRate: 10, rateUnit: 'fixed', gstPercent: 18, charges: { portHandling: 0, documentation: 0, other: 0, awbFee: 10 }, active: true })).toThrow())
})
