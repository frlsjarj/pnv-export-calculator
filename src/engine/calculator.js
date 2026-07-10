// Round to N decimal places
export const round = (val, decimals = 2) => {
  const factor = Math.pow(10, decimals)
  return Math.round((val || 0) * factor) / factor
}

// Format as INR with Indian numbering (lakhs/crores)
export const formatINR = (val) => {
  if (val === null || val === undefined) return '₹0'
  const num = Number(val)
  if (isNaN(num)) return '₹0'
  const isNeg = num < 0
  const abs = Math.abs(num)
  const parts = abs.toFixed(2).split('.')
  let intPart = parts[0]
  const decPart = parts[1]
  // Indian grouping: last 3, then groups of 2
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3)
    const remaining = intPart.slice(0, -3)
    const grouped = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',')
    intPart = grouped + ',' + last3
  }
  return `${isNeg ? '-' : ''}₹${intPart}.${decPart}`
}

// Format as USD
export const formatUSD = (val) => {
  if (val === null || val === undefined) return '$0.00'
  const num = Number(val)
  if (isNaN(num)) return '$0.00'
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Step 1: Base price with buffer
export const calcBasePrice = (pricePerKg, bufferPerKg) => round((pricePerKg || 0) + (bufferPerKg || 0))

// Step 2: Calculate amount with GST added
export const calcWithGST = (amount, gstPercent) => round((amount || 0) * (1 + (gstPercent || 0) / 100))

// Step 3: GST amount only
export const calcGSTAmount = (amount, gstPercent) => round((amount || 0) * (gstPercent || 0) / 100)

// Step 4: Total procurement cost
export const calcProcurementCost = (basePriceWithGST, quantityKg) => round((basePriceWithGST || 0) * (quantityKg || 0))

// Step 5: Total packaging and local charges
export const calcPackagingCharges = ({ packagingLaborHandling = 0, localTransport = 0, portHandling = 0 } = {}) => {
  return round(packagingLaborHandling + localTransport + portHandling)
}

// Step 6: Landed cost before profit
export const calcLandedCost = (procurementCost, totalPackagingCharges) => round((procurementCost || 0) + (totalPackagingCharges || 0))

// Step 7: Profit margin amount
export const calcProfitAmount = (landedCost, marginPercent) => round((landedCost || 0) * (marginPercent || 0) / 100)

// Step 8: FOB price
export const calcFOBPrice = (landedCost, profitAmount) => round((landedCost || 0) + (profitAmount || 0))

// Step 9: CIF price
export const calcCIFPrice = (fobPrice, freightCost, insuranceCost) => round((fobPrice || 0) + (freightCost || 0) + (insuranceCost || 0))

// Step 10: Price per kg
export const calcPerKg = (totalPrice, quantityKg) => (quantityKg || 0) > 0 ? round((totalPrice || 0) / quantityKg) : 0

// Step 11: Convert INR to USD
export const convertToUSD = (inrAmount, exchangeRate) => (exchangeRate || 0) > 0 ? round((inrAmount || 0) / exchangeRate) : 0

// Step 12: Interest cost for credit period
export const calcInterestCost = (amount, annualInterestRate, creditDays) => {
  return round((amount || 0) * ((annualInterestRate || 0) / 100) * ((creditDays || 0) / 365))
}

// Step 13: Profit after interest
export const calcProfitAfterInterest = (profitAmount, interestCost) => round((profitAmount || 0) - (interestCost || 0))

// Step 14: Export benefits
export const calcEligibleGSTRecovery = (eligibleCharges = []) => {
  return round(eligibleCharges.reduce((total, charge) => (
    total + (Number(charge?.amount) || 0) * (Number(charge?.gstPercent) || 0) / 100
  ), 0))
}

export const calcExportBenefits = ({ fobPrice = 0, rodtepPercent = 0, drawbackPercent = 0, eligibleGSTCharges = [] } = {}) => {
  const rodtepAmount = round(fobPrice * rodtepPercent / 100)
  const drawbackAmount = round(fobPrice * drawbackPercent / 100)
  const gstRecovery = calcEligibleGSTRecovery(eligibleGSTCharges)
  const totalBenefits = round(rodtepAmount + drawbackAmount + gstRecovery)
  return { rodtepAmount, drawbackAmount, gstRecovery, totalBenefits }
}

// Step 15: Net profit
export const calcNetProfit = (profitAfterInterest, totalBenefits) => round((profitAfterInterest || 0) + (totalBenefits || 0))

// Step 16: Net margin percentage
export const calcNetMarginPercent = (netProfit, cifPrice) => (cifPrice || 0) > 0 ? round((netProfit / cifPrice) * 100, 2) : 0

// MASTER: Generate full pricing breakdown
export const generateFullPricing = (inputs) => {
  const {
    pricePerKg = 0, bufferPerKg = 0, gstPercent = 0, quantityKg = 0, grossWeightKg = 0,
    exchangeRate = 83, profitMarginPercent = 0,
    packagingLaborHandling = 0, localTransport = 0,
    portHandling = 0,
    freightCost = 0, insuranceCost = 0, freightOption = null,
    creditDays = 0, annualInterestRate = 0,
    rodtepPercent = 0, drawbackPercent = 0, eligibleGSTCharges = []
  } = inputs || {}

  const basePrice = calcBasePrice(pricePerKg, bufferPerKg)
  const gstAmount = calcGSTAmount(basePrice, gstPercent)
  const basePriceWithGST = calcWithGST(basePrice, gstPercent)
  const procurementCost = calcProcurementCost(basePriceWithGST, quantityKg)
  const selectedGrossWeight = Number(grossWeightKg || freightOption?.grossWeightKg) || 0
  const transportMode = freightOption?.transportMode || 'air'
  const selectedFreightRate = Number(freightOption?.freightRate) || 0
  const selectedFixedFreightCharges = Number(freightOption?.fixedFreightCharges) || 0
  const selectedOtherChargesPerKg = ['tspChargePerKg', 'unloadingChargePerKg']
    .reduce((total, key) => total + (Number(freightOption?.[key]) || 0), 0)
  const selectedFixedShippingCharges = ['awbFee', 'pcaFee', 'amsFee', 'plantQuarantineFee', 'healthCertificateFee', 'handlingCharges', 'sampleTestingFee']
    .reduce((total, key) => total + (Number(freightOption?.[key]) || 0), 0)
  const selectedFreightGST = Number(freightOption?.gstOnFreightPercent) || 0
  const selectedFreightCost = freightOption
    ? transportMode === 'sea'
      ? round((Number(freightOption?.seaFreightCost) || 0) * (1 + selectedFreightGST / 100))
      : round((selectedGrossWeight * selectedFreightRate + selectedFixedFreightCharges) * (1 + selectedFreightGST / 100))
    : freightCost
  const selectedLogisticsCost = freightOption
    ? transportMode === 'sea'
      ? round((Number(freightOption?.seaLogisticsCharges) || 0) * (1 + selectedFreightGST / 100))
      : round((selectedGrossWeight * selectedOtherChargesPerKg + selectedFixedShippingCharges) * (1 + selectedFreightGST / 100))
    : portHandling
  const totalPackagingCharges = calcPackagingCharges({ packagingLaborHandling, localTransport, portHandling: selectedLogisticsCost })
  const landedCost = calcLandedCost(procurementCost, totalPackagingCharges)
  const profitAmount = calcProfitAmount(landedCost, profitMarginPercent)
  const fobPrice = calcFOBPrice(landedCost, profitAmount)
  const cifPrice = calcCIFPrice(fobPrice, selectedFreightCost, insuranceCost)
  const fobPerKg = calcPerKg(fobPrice, quantityKg)
  const cifPerKg = calcPerKg(cifPrice, quantityKg)
  const fobUSD = convertToUSD(fobPrice, exchangeRate)
  const cifUSD = convertToUSD(cifPrice, exchangeRate)
  const fobPerKgUSD = convertToUSD(fobPerKg, exchangeRate)
  const cifPerKgUSD = convertToUSD(cifPerKg, exchangeRate)
  const interestCost = calcInterestCost(cifPrice, annualInterestRate, creditDays)
  const profitAfterInterest = calcProfitAfterInterest(profitAmount, interestCost)
  const benefits = calcExportBenefits({ fobPrice, rodtepPercent, drawbackPercent, eligibleGSTCharges })
  const netProfit = calcNetProfit(profitAfterInterest, benefits.totalBenefits)
  const netMarginPercent = calcNetMarginPercent(netProfit, cifPrice)

  return {
    inputs: { ...inputs },
    basePrice, gstAmount, basePriceWithGST, procurementCost,
    packagingCharges: { packagingLaborHandling, localTransport, portHandling: selectedLogisticsCost, total: totalPackagingCharges },
    landedCost, profitAmount, profitMarginPercent,
    fobPrice, cifPrice, fobPerKg, cifPerKg,
    fobUSD, cifUSD, fobPerKgUSD, cifPerKgUSD,
    freightCost: selectedFreightCost, insuranceCost,
    interestCost, profitAfterInterest,
    benefits, netProfit, netMarginPercent, exchangeRate
  }
}

// Generate unique quote number
export const generateQuoteNumber = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(Math.random() * 900 + 100)
  return `PNV-${y}${m}${d}-${rand}`
}
