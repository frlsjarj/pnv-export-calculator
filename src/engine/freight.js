import { round } from './calculator'

export const calcFreightOptionCost = (option) => {
  const qty = option.quantityKg || 0
  const freightCost = round(qty * (option.freightRate || 0))
  const totalOtherCharges = round((option.tspCharges || 0) + (option.unloadingCharges || 0) + (option.otherCharges || 0) + (option.cgCharges || 0))
  const subtotal = round(freightCost + totalOtherCharges)
  const gstOnFreight = round(subtotal * (option.gstOnFreightPercent || 0) / 100)
  const totalWithGST = round(subtotal + gstOnFreight)
  const costPerKg = qty > 0 ? round(totalWithGST / qty) : 0
  const otherChargesPerKg = qty > 0 ? round(totalOtherCharges / qty) : 0
  return { ...option, freightCost, totalOtherCharges, subtotal, gstOnFreight, totalWithGST, costPerKg, otherChargesPerKg }
}

export const compareFreightOptions = (options) => {
  if (!options || options.length === 0) return []
  const calculated = options.map(calcFreightOptionCost)
  calculated.sort((a, b) => a.costPerKg - b.costPerKg)
  return calculated.map((opt, i) => ({ ...opt, isBest: i === 0 && calculated.length > 1 }))
}

export const getBestFreightOption = (options) => {
  const compared = compareFreightOptions(options)
  return compared.length > 0 ? compared[0] : null
}
