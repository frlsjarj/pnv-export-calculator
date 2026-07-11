import { round, type FreightOption } from './calculator'

export interface CalculatedFreightOption extends FreightOption {
  transportMode: 'air' | 'sea'
  quantityKg: number
  freightCost: number
  totalOtherCharges: number
  subtotal: number
  gstOnFreight: number
  totalWithGST: number
  costPerKg: number
  otherChargesPerKg: number
  freightWithGST: number
  logisticsChargesWithGST: number
  isBest?: boolean
}

export const calcFreightOptionCost = (option: FreightOption): CalculatedFreightOption => {
  const transportMode = option.transportMode || 'air'
  const qty = option.grossWeightKg || option.quantityKg || 0
  const gstRate = Number(option.gstOnFreightPercent) || 0
  if (transportMode === 'sea') {
    const freightCost = round(option.seaFreightCost || 0)
    const totalOtherCharges = round(option.seaLogisticsCharges || 0)
    const subtotal = round(freightCost + totalOtherCharges)
    const gstOnFreight = round(subtotal * gstRate / 100)
    const totalWithGST = round(subtotal + gstOnFreight)
    return { ...option, transportMode, quantityKg: qty, freightCost, totalOtherCharges, subtotal, gstOnFreight, totalWithGST, costPerKg: qty > 0 ? round(totalWithGST / qty) : 0, otherChargesPerKg: qty > 0 ? round(totalOtherCharges / qty) : 0, freightWithGST: round(freightCost * (1 + gstRate / 100)), logisticsChargesWithGST: round(totalOtherCharges * (1 + gstRate / 100)) }
  }
  const variableFreightCost = round(qty * (option.freightRate || 0))
  const fixedFreightCharges = round(option.fixedFreightCharges || 0)
  const freightCost = round(variableFreightCost + fixedFreightCharges)
  const otherChargesPerKg = round((option.tspChargePerKg || 0) + (option.unloadingChargePerKg || 0))
  const variableLogisticsCharges = round(qty * otherChargesPerKg)
  const fixedShippingCharges = round(['awbFee', 'pcaFee', 'amsFee', 'plantQuarantineFee', 'healthCertificateFee', 'handlingCharges', 'sampleTestingFee']
    .reduce((total, key) => total + (Number(option[key]) || 0), 0))
  const totalOtherCharges = round(variableLogisticsCharges + fixedShippingCharges)
  const subtotal = round(freightCost + totalOtherCharges)
  const gstOnFreight = round(subtotal * (option.gstOnFreightPercent || 0) / 100)
  const totalWithGST = round(subtotal + gstOnFreight)
  const costPerKg = qty > 0 ? round(totalWithGST / qty) : 0
  const freightWithGST = round(freightCost * (1 + gstRate / 100))
  const logisticsChargesWithGST = round(totalOtherCharges * (1 + gstRate / 100))
  return { ...option, transportMode, quantityKg: qty, variableFreightCost, fixedFreightCharges, freightCost, otherChargesPerKg, variableLogisticsCharges, fixedShippingCharges, totalOtherCharges, subtotal, gstOnFreight, totalWithGST, costPerKg, freightWithGST, logisticsChargesWithGST }
}

export const compareFreightOptions = (options: FreightOption[]): CalculatedFreightOption[] => {
  if (!options || options.length === 0) return []
  const calculated = options.map(calcFreightOptionCost)
  calculated.sort((a, b) => a.costPerKg - b.costPerKg)
  return calculated.map((opt, i) => ({ ...opt, isBest: i === 0 && calculated.length > 1 }))
}

export const getBestFreightOption = (options: FreightOption[]): CalculatedFreightOption | null => {
  const compared = compareFreightOptions(options)
  return compared.length > 0 ? compared[0] : null
}
