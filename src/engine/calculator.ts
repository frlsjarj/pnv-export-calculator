import Decimal from 'decimal.js'

export const CALCULATION_VERSION = '2026-07-v1'
type Numeric = Decimal.Value | null | undefined

export interface EligibleGstCharge {
  label?: string
  amount: number
  gstPercent: number
}

export interface FreightOption {
  id?: string
  transportMode?: 'air' | 'sea'
  provider?: string
  airline?: string
  route?: string
  quantityKg?: number
  grossWeightKg?: number
  freightRate?: number
  fixedFreightCharges?: number
  gstOnFreightPercent?: number
  seaFreightCost?: number
  seaLogisticsCharges?: number
  tspChargePerKg?: number
  unloadingChargePerKg?: number
  awbFee?: number
  pcaFee?: number
  amsFee?: number
  plantQuarantineFee?: number
  healthCertificateFee?: number
  handlingCharges?: number
  sampleTestingFee?: number
  [key: string]: unknown
}

export interface PricingInputs {
  productName?: string
  grade?: string
  origin?: string
  packagingType?: string
  pricePerKg?: number
  bufferPerKg?: number
  gstPercent?: number
  quantityKg?: number
  grossWeightKg?: number
  exchangeRate?: number
  profitMarginPercent?: number
  packagingLaborHandling?: number
  localTransport?: number
  portHandling?: number
  freightCost?: number
  insuranceCost?: number
  freightOption?: FreightOption | null
  creditDays?: number
  annualInterestRate?: number
  rodtepPercent?: number
  drawbackPercent?: number
  eligibleGSTCharges?: EligibleGstCharge[]
  [key: string]: unknown
}

const decimal = (value: Numeric): Decimal => new Decimal(value ?? 0)

export const round = (value: Numeric, decimals = 2): number => decimal(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toNumber()

export const formatINR = (value: Numeric): string => {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return '₹0'
  const isNegative = num < 0
  const [rawInteger, decimalPart] = Math.abs(num).toFixed(2).split('.')
  let integerPart = rawInteger
  if (integerPart.length > 3) {
    const lastThree = integerPart.slice(-3)
    integerPart = `${integerPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`
  }
  return `${isNegative ? '-' : ''}₹${integerPart}.${decimalPart}`
}

export const formatUSD = (value: Numeric): string => {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return '$0.00'
  return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const calcBasePrice = (pricePerKg: Numeric, bufferPerKg: Numeric): number => round(decimal(pricePerKg).plus(decimal(bufferPerKg)))
export const calcWithGST = (amount: Numeric, gstPercent: Numeric): number => round(decimal(amount).mul(decimal(gstPercent).div(100).plus(1)))
export const calcGSTAmount = (amount: Numeric, gstPercent: Numeric): number => round(decimal(amount).mul(decimal(gstPercent)).div(100))
export const calcProcurementCost = (basePriceWithGST: Numeric, quantityKg: Numeric): number => round(decimal(basePriceWithGST).mul(decimal(quantityKg)))

export const calcPackagingCharges = ({ packagingLaborHandling = 0, localTransport = 0, portHandling = 0 }: Pick<PricingInputs, 'packagingLaborHandling' | 'localTransport' | 'portHandling'> = {}): number => (
  round(decimal(packagingLaborHandling).plus(decimal(localTransport)).plus(decimal(portHandling)))
)

export const calcLandedCost = (procurementCost: Numeric, totalPackagingCharges: Numeric): number => round(decimal(procurementCost).plus(decimal(totalPackagingCharges)))
export const calcProfitAmount = (landedCost: Numeric, marginPercent: Numeric): number => round(decimal(landedCost).mul(decimal(marginPercent)).div(100))
export const calcFOBPrice = (landedCost: Numeric, profitAmount: Numeric): number => round(decimal(landedCost).plus(decimal(profitAmount)))
export const calcCIFPrice = (fobPrice: Numeric, freightCost: Numeric, insuranceCost: Numeric): number => round(decimal(fobPrice).plus(decimal(freightCost)).plus(decimal(insuranceCost)))
export const calcPerKg = (totalPrice: Numeric, quantityKg: Numeric): number => decimal(quantityKg).gt(0) ? round(decimal(totalPrice).div(decimal(quantityKg))) : 0
export const convertToUSD = (inrAmount: Numeric, exchangeRate: Numeric): number => decimal(exchangeRate).gt(0) ? round(decimal(inrAmount).div(decimal(exchangeRate))) : 0
export const calcInterestCost = (amount: Numeric, annualInterestRate: Numeric, creditDays: Numeric): number => round(decimal(amount).mul(decimal(annualInterestRate)).div(100).mul(decimal(creditDays)).div(365))
export const calcProfitAfterInterest = (profitAmount: Numeric, interestCost: Numeric): number => round(decimal(profitAmount).minus(decimal(interestCost)))

export const calcEligibleGSTRecovery = (charges: EligibleGstCharge[] = []): number => round(charges.reduce(
  (total, charge) => total.plus(decimal(charge.amount).mul(decimal(charge.gstPercent)).div(100)),
  new Decimal(0)
))

export const calcExportBenefits = ({ fobPrice = 0, rodtepPercent = 0, drawbackPercent = 0, eligibleGSTCharges = [] }: Pick<PricingInputs, 'rodtepPercent' | 'drawbackPercent' | 'eligibleGSTCharges'> & { fobPrice?: number } = {}) => {
  const rodtepAmount = round(decimal(fobPrice).mul(decimal(rodtepPercent)).div(100))
  const drawbackAmount = round(decimal(fobPrice).mul(decimal(drawbackPercent)).div(100))
  const gstRecovery = calcEligibleGSTRecovery(eligibleGSTCharges)
  return { rodtepAmount, drawbackAmount, gstRecovery, totalBenefits: round(decimal(rodtepAmount).plus(drawbackAmount).plus(gstRecovery)) }
}

export const calcNetProfit = (profitAfterInterest: Numeric, totalBenefits: Numeric): number => round(decimal(profitAfterInterest).plus(decimal(totalBenefits)))
export const calcNetMarginPercent = (netProfit: Numeric, cifPrice: Numeric): number => decimal(cifPrice).gt(0) ? round(decimal(netProfit).div(decimal(cifPrice)).mul(100)) : 0

const sumFreightFields = (option: FreightOption, fields: string[]): Decimal => fields.reduce(
  (total, key) => total.plus(decimal(Number(option[key]) || 0)),
  new Decimal(0)
)

export const generateFullPricing = (inputs: PricingInputs = {}) => {
  const {
    pricePerKg = 0, bufferPerKg = 0, gstPercent = 0, quantityKg = 0, grossWeightKg = 0,
    exchangeRate = 83, profitMarginPercent = 0, packagingLaborHandling = 0, localTransport = 0,
    portHandling = 0, freightCost = 0, insuranceCost = 0, freightOption = null,
    creditDays = 0, annualInterestRate = 0, rodtepPercent = 0, drawbackPercent = 0,
    eligibleGSTCharges = []
  } = inputs

  const basePrice = calcBasePrice(pricePerKg, bufferPerKg)
  const gstAmount = calcGSTAmount(basePrice, gstPercent)
  const basePriceWithGST = calcWithGST(basePrice, gstPercent)
  const procurementCost = calcProcurementCost(basePriceWithGST, quantityKg)
  const selectedGrossWeight = Number(grossWeightKg || freightOption?.grossWeightKg) || 0
  const selectedFreightGst = Number(freightOption?.gstOnFreightPercent) || 0
  const gstMultiplier = decimal(selectedFreightGst).div(100).plus(1)

  let selectedFreightCost = freightCost
  let selectedLogisticsCost = portHandling
  if (freightOption) {
    if ((freightOption.transportMode ?? 'air') === 'sea') {
      selectedFreightCost = round(decimal(Number(freightOption.seaFreightCost) || 0).mul(gstMultiplier))
      selectedLogisticsCost = round(decimal(Number(freightOption.seaLogisticsCharges) || 0).mul(gstMultiplier))
    } else {
      const variableFreight = decimal(selectedGrossWeight).mul(Number(freightOption.freightRate) || 0)
      const otherChargesPerKg = sumFreightFields(freightOption, ['tspChargePerKg', 'unloadingChargePerKg'])
      const fixedShippingCharges = sumFreightFields(freightOption, ['awbFee', 'pcaFee', 'amsFee', 'plantQuarantineFee', 'healthCertificateFee', 'handlingCharges', 'sampleTestingFee'])
      selectedFreightCost = round(variableFreight.plus(Number(freightOption.fixedFreightCharges) || 0).mul(gstMultiplier))
      selectedLogisticsCost = round(decimal(selectedGrossWeight).mul(otherChargesPerKg).plus(fixedShippingCharges).mul(gstMultiplier))
    }
  }

  const totalPackagingCharges = calcPackagingCharges({ packagingLaborHandling, localTransport, portHandling: selectedLogisticsCost })
  const landedCost = calcLandedCost(procurementCost, totalPackagingCharges)
  const profitAmount = calcProfitAmount(landedCost, profitMarginPercent)
  const fobPrice = calcFOBPrice(landedCost, profitAmount)
  const cifPrice = calcCIFPrice(fobPrice, selectedFreightCost, insuranceCost)
  const fobPerKg = calcPerKg(fobPrice, quantityKg)
  const cifPerKg = calcPerKg(cifPrice, quantityKg)
  const interestCost = calcInterestCost(cifPrice, annualInterestRate, creditDays)
  const profitAfterInterest = calcProfitAfterInterest(profitAmount, interestCost)
  const benefits = calcExportBenefits({ fobPrice, rodtepPercent, drawbackPercent, eligibleGSTCharges })
  const netProfit = calcNetProfit(profitAfterInterest, benefits.totalBenefits)

  return {
    inputs: { ...inputs }, calculationVersion: CALCULATION_VERSION,
    basePrice, gstAmount, basePriceWithGST, procurementCost,
    packagingCharges: { packagingLaborHandling, localTransport, portHandling: selectedLogisticsCost, total: totalPackagingCharges },
    landedCost, profitAmount, profitMarginPercent, fobPrice, cifPrice, fobPerKg, cifPerKg,
    fobUSD: convertToUSD(fobPrice, exchangeRate), cifUSD: convertToUSD(cifPrice, exchangeRate),
    fobPerKgUSD: convertToUSD(fobPerKg, exchangeRate), cifPerKgUSD: convertToUSD(cifPerKg, exchangeRate),
    freightCost: selectedFreightCost, insuranceCost, interestCost, profitAfterInterest,
    benefits, netProfit, netMarginPercent: calcNetMarginPercent(netProfit, cifPrice), exchangeRate
  }
}

export const generateQuoteNumber = (): string => {
  const now = new Date()
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  return `PNV-${date}-${Math.floor(Math.random() * 900 + 100)}`
}
