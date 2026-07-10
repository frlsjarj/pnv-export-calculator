import test from 'node:test'
import assert from 'node:assert/strict'
import { calcEligibleGSTRecovery, calcPackagingCharges, generateFullPricing } from './calculator.js'
import { calcFreightOptionCost } from './freight.js'

test('matches the workbook procurement, FOB, CIF, and per-kg chain', () => {
  const result = generateFullPricing({
    pricePerKg: 3175, bufferPerKg: 50, gstPercent: 1, quantityKg: 1000,
    packagingLaborHandling: 10000, localTransport: 6500, portHandling: 10087.23,
    profitMarginPercent: 10, freightCost: 279698.35, insuranceCost: 10941,
    exchangeRate: 93.5
  })

  assert.equal(result.basePrice, 3225)
  assert.equal(result.basePriceWithGST, 3257.25)
  assert.equal(result.procurementCost, 3257250)
  assert.equal(result.landedCost, 3283837.23)
  assert.equal(result.fobPrice, 3612220.95)
  assert.equal(result.cifPrice, 3902860.3)
  assert.equal(result.cifPerKg, 3902.86)
})

test('calculates gross-weight freight and splits GST-inclusive totals', () => {
  const result = calcFreightOptionCost({
    grossWeightKg: 1150, freightRate: 205.75, fixedFreightCharges: 420,
    tspChargePerKg: 1, unloadingChargePerKg: 0.77,
    awbFee: 250, pcaFee: 125, amsFee: 0, plantQuarantineFee: 1000,
    healthCertificateFee: 750, handlingCharges: 2500, sampleTestingFee: 1888,
    gstOnFreightPercent: 18
  })

  assert.equal(result.freightCost, 237032.5)
  assert.equal(result.freightWithGST, 279698.35)
  assert.equal(result.logisticsChargesWithGST, 10087.23)
  assert.equal(result.totalWithGST, 289785.58)
  assert.equal(result.costPerKg, 251.99)
})

test('calculates sea freight independently of the air shipping worksheet', () => {
  const result = calcFreightOptionCost({
    transportMode: 'sea', seaFreightCost: 50000, seaLogisticsCharges: 10000, gstOnFreightPercent: 18
  })

  assert.equal(result.freightWithGST, 59000)
  assert.equal(result.logisticsChargesWithGST, 11800)
  assert.equal(result.totalWithGST, 70800)
})

test('recalculates selected freight when gross weight changes', () => {
  const result = generateFullPricing({
    pricePerKg: 100, quantityKg: 10, grossWeightKg: 20,
    freightOption: { freightRate: 10, awbFee: 100, gstOnFreightPercent: 18 }
  })

  assert.equal(result.freightCost, 236)
  assert.equal(result.packagingCharges.portHandling, 118)
  assert.equal(result.cifPrice, 1354)
})

test('uses CIF for interest and subtracts it before benefits', () => {
  const result = generateFullPricing({
    pricePerKg: 100, quantityKg: 100, profitMarginPercent: 10, freightCost: 1000,
    annualInterestRate: 12, creditDays: 30, rodtepPercent: 1
  })

  assert.equal(result.interestCost, 118.36)
  assert.equal(result.netProfit, 991.64)
})

test('calculates eligible GST recovery across mixed rates', () => {
  assert.equal(calcEligibleGSTRecovery([
    { amount: 1000, gstPercent: 5 },
    { amount: 500, gstPercent: 18 }
  ]), 140)
})

test('uses one packaging, labour and handling input', () => {
  assert.equal(calcPackagingCharges({ packagingLaborHandling: 5000, localTransport: 1000 }), 6000)
})
