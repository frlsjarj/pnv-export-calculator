import type { FreightOption, PricingInputs } from './calculator'

export interface ValidationIssue {
  field: string
  message: string
  severity?: 'info' | 'warning'
}

export const validateCalculatorInputs = (inputs: PricingInputs, settings: Record<string, unknown> = {}) => {
  const warnings: ValidationIssue[] = []
  const errors: ValidationIssue[] = []
  if (!inputs.productName?.trim()) errors.push({ field: 'productName', message: 'Product name is required' })
  if (!inputs.quantityKg || inputs.quantityKg <= 0) errors.push({ field: 'quantityKg', message: 'Quantity must be greater than 0' })
  if (!inputs.pricePerKg || inputs.pricePerKg <= 0) errors.push({ field: 'pricePerKg', message: 'Base price must be greater than 0' })
  if (!inputs.exchangeRate || inputs.exchangeRate <= 0) errors.push({ field: 'exchangeRate', message: 'Exchange rate must be greater than 0' })
  if (inputs.profitMarginPercent !== undefined && inputs.profitMarginPercent < 5) warnings.push({ field: 'profitMarginPercent', message: 'Profit margin is below 5% — this is unusually low for exports', severity: 'warning' })
  if ((inputs.profitMarginPercent ?? 0) > 50) warnings.push({ field: 'profitMarginPercent', message: 'Profit margin above 50% — pricing may not be competitive', severity: 'warning' })
  if (inputs.freightCost === 0 && inputs.insuranceCost === 0) warnings.push({ field: 'freightCost', message: 'Freight and insurance are both zero — CIF price will equal FOB price', severity: 'info' })
  if (inputs.gstPercent === 0) warnings.push({ field: 'gstPercent', message: 'GST is set to 0% — verify if this product is GST-exempt', severity: 'info' })
  if (inputs.bufferPerKg && inputs.pricePerKg && inputs.bufferPerKg > inputs.pricePerKg * 0.2) warnings.push({ field: 'bufferPerKg', message: 'Buffer is more than 20% of base price — this is unusually high', severity: 'warning' })
  if (inputs.grossWeightKg && inputs.quantityKg && inputs.grossWeightKg < inputs.quantityKg) warnings.push({ field: 'grossWeightKg', message: 'Gross weight is less than net quantity — check packaging weight', severity: 'warning' })
  const lastExchangeRateUpdate = settings.lastExchangeRateUpdate
  if (typeof lastExchangeRateUpdate === 'string') {
    const hours = (Date.now() - new Date(lastExchangeRateUpdate).getTime()) / 3_600_000
    if (hours > 24) warnings.push({ field: 'exchangeRate', message: `Exchange rate was last updated ${Math.floor(hours)} hours ago — consider refreshing`, severity: 'warning' })
  }
  return { errors, warnings, isValid: errors.length === 0 }
}

export const validateFreightOption = (option: FreightOption) => {
  const errors: ValidationIssue[] = []
  if (typeof option.provider !== 'string' || !option.provider.trim()) errors.push({ field: 'provider', message: 'Provider name is required' })
  if (!option.quantityKg || Number(option.quantityKg) <= 0) errors.push({ field: 'quantityKg', message: 'Quantity must be greater than 0' })
  if (option.freightRate === undefined || option.freightRate < 0) errors.push({ field: 'freightRate', message: 'Freight rate must be provided' })
  return { errors, isValid: errors.length === 0 }
}

export const validateQuantityMatch = (calcQuantity: number, freightOptions: FreightOption[] = []) => freightOptions.flatMap((option, index) => (
  option.quantityKg && calcQuantity && Number(option.quantityKg) !== calcQuantity
    ? [{ index, provider: String(option.provider ?? ''), freightQty: Number(option.quantityKg), calcQty: calcQuantity }]
    : []
))
