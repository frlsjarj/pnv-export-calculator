import { formatINR, formatUSD, type PricingInputs } from '../engine/calculator'

export const generateAssumptionNotes = (inputs: PricingInputs): string[] => {
  const notes: string[] = []
  notes.push(`Procurement GST is calculated at ${inputs.gstPercent || 0}%. Confirm the applicable rate before issuing the final quote.`)
  if (inputs.bufferPerKg) notes.push(`The procurement price includes a buffer of ${formatINR(inputs.bufferPerKg)} per Kg.`)
  else notes.push('No procurement price buffer is included.')
  if (inputs.freightOption) notes.push('Freight uses the saved rate snapshot selected for this quote and the entered gross weight.')
  else notes.push('No saved freight rate is attached; verify freight before issuing a CIF quote.')
  if (inputs.creditDays) notes.push(`Interest is calculated on CIF for ${inputs.creditDays} days at ${inputs.annualInterestRate || 0}% annually.`)
  if (inputs.rodtepPercent || inputs.drawbackPercent) notes.push('Export benefit rates are estimates and should be confirmed against the applicable product classification.')
  if (inputs.exchangeRate) notes.push(`The calculation uses an exchange rate of ₹${inputs.exchangeRate} per USD.`)
  return notes
}

export const explainCalculation = (results: Record<string, any> | null | undefined): string => {
  if (!results) return 'No calculation results available to explain.'
  const inputs = results.inputs || {}
  const packaging = results.packagingCharges || {}
  const benefits = results.benefits || {}
  return [
    'PRICING CALCULATION BREAKDOWN',
    '',
    `1. Base price: ${formatINR(inputs.pricePerKg || 0)} + ${formatINR(inputs.bufferPerKg || 0)} buffer = ${formatINR(results.basePrice)} / Kg`,
    `2. GST-inclusive procurement: ${formatINR(results.basePriceWithGST)} / Kg × ${inputs.quantityKg || 0} Kg = ${formatINR(results.procurementCost)}`,
    `3. Packaging & transport: ${formatINR(packaging.packagingLaborHandling || 0)} + ${formatINR(packaging.localTransport || 0)}`,
    `4. Freight logistics: ${formatINR(packaging.portHandling || 0)}; freight: ${formatINR(results.freightCost || 0)}; insurance: ${formatINR(results.insuranceCost || 0)}`,
    `5. Landed cost: ${formatINR(results.landedCost)}`,
    `6. Gross profit: ${formatINR(results.profitAmount)}; FOB: ${formatINR(results.fobPrice)} (${formatUSD(results.fobUSD)})`,
    `7. CIF: ${formatINR(results.cifPrice)} (${formatUSD(results.cifUSD)})`,
    `8. Interest: ${formatINR(results.interestCost || 0)}; profit after interest: ${formatINR(results.profitAfterInterest)}`,
    `9. Benefits: ${formatINR(benefits.totalBenefits || 0)}; net profit: ${formatINR(results.netProfit)}`
  ].join('\n')
}
