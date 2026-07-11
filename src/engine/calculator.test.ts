import { describe, expect, it } from 'vitest'
import { calcEligibleGSTRecovery, calcPackagingCharges, generateFullPricing } from './calculator'
import { calcFreightOptionCost } from './freight'

describe('workbook-compatible pricing', () => {
it('matches the workbook procurement, FOB, CIF, and per-kg chain', () => {
  const result = generateFullPricing({
    pricePerKg: 3175, bufferPerKg: 50, gstPercent: 1, quantityKg: 1000,
    packagingLaborHandling: 10000, localTransport: 6500, portHandling: 10087.23,
    profitMarginPercent: 10, freightCost: 279698.35, insuranceCost: 10941,
    exchangeRate: 93.5
  })

  expect(result.basePrice).toBe(3225)
  expect(result.basePriceWithGST).toBe(3257.25)
  expect(result.procurementCost).toBe(3257250)
  expect(result.landedCost).toBe(3283837.23)
  expect(result.fobPrice).toBe(3612220.95)
  expect(result.cifPrice).toBe(3902860.3)
  expect(result.cifPerKg).toBe(3902.86)
})

it('calculates gross-weight freight and splits GST-inclusive totals', () => {
  const result = calcFreightOptionCost({
    grossWeightKg: 1150, freightRate: 205.75, fixedFreightCharges: 420,
    tspChargePerKg: 1, unloadingChargePerKg: 0.77,
    awbFee: 250, pcaFee: 125, amsFee: 0, plantQuarantineFee: 1000,
    healthCertificateFee: 750, handlingCharges: 2500, sampleTestingFee: 1888,
    gstOnFreightPercent: 18
  })

  expect(result.freightCost).toBe(237032.5)
  expect(result.freightWithGST).toBe(279698.35)
  expect(result.logisticsChargesWithGST).toBe(10087.23)
  expect(result.totalWithGST).toBe(289785.58)
  expect(result.costPerKg).toBe(251.99)
})

it('calculates sea freight independently of the air shipping worksheet', () => {
  const result = calcFreightOptionCost({
    transportMode: 'sea', seaFreightCost: 50000, seaLogisticsCharges: 10000, gstOnFreightPercent: 18
  })

  expect(result.freightWithGST).toBe(59000)
  expect(result.logisticsChargesWithGST).toBe(11800)
  expect(result.totalWithGST).toBe(70800)
})

it('recalculates selected freight when gross weight changes', () => {
  const result = generateFullPricing({
    pricePerKg: 100, quantityKg: 10, grossWeightKg: 20,
    freightOption: { freightRate: 10, awbFee: 100, gstOnFreightPercent: 18 }
  })

  expect(result.freightCost).toBe(236)
  expect(result.packagingCharges.portHandling).toBe(118)
  expect(result.cifPrice).toBe(1354)
})

it('uses CIF for interest and subtracts it before benefits', () => {
  const result = generateFullPricing({
    pricePerKg: 100, quantityKg: 100, profitMarginPercent: 10, freightCost: 1000,
    annualInterestRate: 12, creditDays: 30, rodtepPercent: 1
  })

  expect(result.interestCost).toBe(118.36)
  expect(result.netProfit).toBe(991.64)
})

it('calculates eligible GST recovery across mixed rates', () => {
  expect(calcEligibleGSTRecovery([
    { amount: 1000, gstPercent: 5 },
    { amount: 500, gstPercent: 18 }
  ])).toBe(140)
})

it('uses one packaging, labour and handling input', () => {
  expect(calcPackagingCharges({ packagingLaborHandling: 5000, localTransport: 1000 })).toBe(6000)
})

it('has no interest or eligible GST recovery when inputs are empty', () => {
  const result = generateFullPricing({ pricePerKg: 100, quantityKg: 10, profitMarginPercent: 10, creditDays: 0, annualInterestRate: 12, eligibleGSTCharges: [] })
  expect(result.interestCost).toBe(0)
  expect(result.benefits.gstRecovery).toBe(0)
  expect(result.netProfit).toBe(result.profitAmount)
})
})
