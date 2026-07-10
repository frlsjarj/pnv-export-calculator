import { formatINR, formatUSD } from '../engine/calculator'

// Check if Gemini AI is available via stored API key
export const isAIAvailable = () => {
  try {
    const settings = localStorage.getItem('pnv-settings')
    if (!settings) return false
    const parsed = JSON.parse(settings)
    return !!(parsed.geminiApiKey && parsed.geminiApiKey.trim().length > 0)
  } catch {
    return false
  }
}

// ─── Proposal Templates by Tone ─────────────────────────────────────────────

const buildFormalProposal = (data) => {
  const { quoteNumber, productName, grade, origin, quantityKg, grossWeightKg, packaging } = data.inputs || {}
  const { fobPrice, cifPrice, fobPerKg, cifPerKg, fobUSD, cifUSD, fobPerKgUSD, cifPerKgUSD, exchangeRate } = data.results || {}
  const buyerName = data.buyerName || '[Buyer Name]'
  const buyerCompany = data.buyerCompany || '[Buyer Company]'
  const buyerCountry = data.buyerCountry || '[Country]'
  const companyName = data.companyName || 'PureNest Ventures'
  const route = data.route || '[Port of Loading] – [Port of Discharge]'
  const paymentTerms = data.paymentTerms || 'LC at Sight'
  const deliveryTerms = data.deliveryTerms || 'CIF'
  const validityDays = data.validityDays || 7

  const today = new Date()
  const validUntil = new Date(today.getTime() + validityDays * 86400000)
  const formatDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })

  return `
EXPORT PRICE QUOTATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Ref: ${quoteNumber || 'PNV-DRAFT'}
Date: ${formatDate(today)}

From:
${companyName}
India

To:
${buyerName}
${buyerCompany}
${buyerCountry}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Dear ${buyerName},

Thank you for your inquiry regarding the supply of Indian spices. We are pleased to submit our competitive quotation for your kind consideration.

PRODUCT DETAILS
───────────────────────────────────────
Product           : ${productName || 'N/A'}
Grade / Quality   : ${grade || 'As per specification'}
Origin            : ${origin || 'India'}
Net Weight        : ${quantityKg ? quantityKg.toLocaleString() + ' Kg' : 'N/A'}
Gross Weight      : ${grossWeightKg ? grossWeightKg.toLocaleString() + ' Kg' : 'N/A'}
Packaging         : ${packaging || 'Export standard packaging'}

PRICING
───────────────────────────────────────
FOB Price (Total) : ${formatINR(fobPrice)} / ${formatUSD(fobUSD)}
FOB Price (Per Kg): ${formatINR(fobPerKg)} / ${formatUSD(fobPerKgUSD)}
CIF Price (Total) : ${formatINR(cifPrice)} / ${formatUSD(cifUSD)}
CIF Price (Per Kg): ${formatINR(cifPerKg)} / ${formatUSD(cifPerKgUSD)}

Exchange Rate     : 1 USD = ₹${exchangeRate || 83}

SHIPPING DETAILS
───────────────────────────────────────
Terms of Delivery : ${deliveryTerms}
Route             : ${route}
Shipment          : Within 15-20 days from confirmation of order

COMMERCIAL TERMS
───────────────────────────────────────
Payment Terms     : ${paymentTerms}
Price Validity    : ${validityDays} days (until ${formatDate(validUntil)})
Inspection        : Third-party inspection available upon request

QUALITY ASSURANCE
───────────────────────────────────────
• Product compliant with FSSAI and importing country regulations
• Certificate of Analysis (COA) provided with each shipment
• Phytosanitary Certificate issued by Plant Quarantine Authority
• Fumigation Certificate as per ISPM-15 standards

DOCUMENTS PROVIDED
───────────────────────────────────────
• Commercial Invoice
• Packing List
• Bill of Lading / Airway Bill
• Certificate of Origin
• Phytosanitary Certificate
• Fumigation Certificate
• Certificate of Analysis
• Health / Sanitary Certificate (if required)

We assure you of the best quality product and timely shipment. Please do not hesitate to contact us for any clarification or further assistance.

We look forward to your favorable response and a long-term business relationship.

Warm regards,

${companyName}
India
`.trim()
}

const buildPremiumProposal = (data) => {
  const { quoteNumber, productName, grade, origin, quantityKg, grossWeightKg, packaging } = data.inputs || {}
  const { fobPrice, cifPrice, fobPerKg, cifPerKg, fobUSD, cifUSD, fobPerKgUSD, cifPerKgUSD, exchangeRate } = data.results || {}
  const buyerName = data.buyerName || '[Buyer Name]'
  const buyerCompany = data.buyerCompany || '[Buyer Company]'
  const companyName = data.companyName || 'PureNest Ventures'
  const route = data.route || '[Shipping Route]'
  const paymentTerms = data.paymentTerms || 'LC at Sight'
  const deliveryTerms = data.deliveryTerms || 'CIF'
  const validityDays = data.validityDays || 7

  const today = new Date()
  const validUntil = new Date(today.getTime() + validityDays * 86400000)
  const formatDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })

  return `
╔══════════════════════════════════════════════════════╗
║              ${companyName.toUpperCase()}              ║
║           Premium Export Price Quotation              ║
╚══════════════════════════════════════════════════════╝

Quotation Ref  : ${quoteNumber || 'PNV-DRAFT'}
Date Issued    : ${formatDate(today)}
Valid Until     : ${formatDate(validUntil)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Dear ${buyerName},

It gives us great pleasure to present this exclusive quotation from ${companyName}. As a trusted exporter of premium Indian spices, we are committed to delivering exceptional quality sourced directly from India's finest growing regions.

┌─────────────────────────────────────────────────────┐
│  ★  PRODUCT SPECIFICATION                           │
├─────────────────────────────────────────────────────┤
│  Product        │ ${(productName || 'N/A').padEnd(35)}│
│  Grade          │ ${(grade || 'Premium Quality').padEnd(35)}│
│  Origin         │ ${(origin || 'India').padEnd(35)}│
│  Net Quantity   │ ${(quantityKg ? quantityKg.toLocaleString() + ' Kg' : 'N/A').padEnd(35)}│
│  Gross Weight   │ ${(grossWeightKg ? grossWeightKg.toLocaleString() + ' Kg' : 'As applicable').padEnd(35)}│
│  Packaging      │ ${(packaging || 'Export-grade packaging').padEnd(35)}│
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│  💰  PRICING SCHEDULE                               │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ▸ FOB Price                                        │
│    Total  : ${formatINR(fobPrice)} (${formatUSD(fobUSD)})
│    Per Kg : ${formatINR(fobPerKg)} (${formatUSD(fobPerKgUSD)})
│                                                     │
│  ▸ CIF Price                                        │
│    Total  : ${formatINR(cifPrice)} (${formatUSD(cifUSD)})
│    Per Kg : ${formatINR(cifPerKg)} (${formatUSD(cifPerKgUSD)})
│                                                     │
│  Exchange Rate: 1 USD = ₹${exchangeRate || 83}                     │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│  🚢  LOGISTICS & TERMS                              │
├─────────────────────────────────────────────────────┤
│  Delivery Terms  : ${deliveryTerms}
│  Shipping Route  : ${route}
│  Payment Terms   : ${paymentTerms}
│  Lead Time       : 15–20 working days from order    │
│  Price Validity  : ${validityDays} days                              │
└─────────────────────────────────────────────────────┘

★ QUALITY PROMISE

Our products undergo rigorous multi-stage quality control:
  ✓ Sourced from certified farms across India's premium growing belts
  ✓ Processed in FSSAI & ISO 22000 compliant facilities
  ✓ Every shipment accompanied by Certificate of Analysis (COA)
  ✓ Third-party inspection arranged upon request
  ✓ Full compliance with FSSAI, EU, FDA, and GCC import standards

★ COMPLETE DOCUMENTATION PACKAGE

  ✓ Commercial Invoice & Packing List
  ✓ Bill of Lading / Airway Bill
  ✓ Certificate of Origin (Preferential / Non-Preferential)
  ✓ Phytosanitary Certificate
  ✓ Fumigation Certificate (ISPM-15)
  ✓ Certificate of Analysis (COA)
  ✓ Health / Sanitary Certificate
  ✓ Weight Certificate

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

We are confident that our competitive pricing, premium quality, and reliable service will meet your expectations. We would be delighted to discuss custom requirements, volume discounts, or extended payment terms.

Looking forward to building a valued partnership.

With warm regards,

${companyName}
Premium Spice Exports from India
`.trim()
}

const buildWhatsAppProposal = (data) => {
  const { quoteNumber, productName, grade, origin, quantityKg, packaging } = data.inputs || {}
  const { fobPerKg, cifPerKg, fobPerKgUSD, cifPerKgUSD, fobUSD, cifUSD, exchangeRate } = data.results || {}
  const buyerName = data.buyerName || 'Sir/Madam'
  const companyName = data.companyName || 'PureNest Ventures'
  const deliveryTerms = data.deliveryTerms || 'CIF'
  const paymentTerms = data.paymentTerms || 'LC at Sight'
  const validityDays = data.validityDays || 7

  return `
🙏 Greetings from ${companyName}!

Dear ${buyerName},

Thank you for your inquiry. Please find our best price below:

📦 *Product:* ${productName || 'N/A'}
🏷️ *Grade:* ${grade || 'Premium'}
🇮🇳 *Origin:* ${origin || 'India'}
⚖️ *Quantity:* ${quantityKg ? quantityKg.toLocaleString() + ' Kg' : 'As required'}
📋 *Packaging:* ${packaging || 'Export standard'}

💰 *Price:*
• FOB: ${formatUSD(fobPerKgUSD)}/Kg (${formatINR(fobPerKg)}/Kg)
• CIF: ${formatUSD(cifPerKgUSD)}/Kg (${formatINR(cifPerKg)}/Kg)
• Total ${deliveryTerms}: ${formatUSD(deliveryTerms === 'FOB' ? fobUSD : cifUSD)}

💱 Rate: 1 USD = ₹${exchangeRate || 83}

📋 *Terms:*
• Payment: ${paymentTerms}
• Delivery: ${deliveryTerms}
• Shipment: 15-20 days from confirmation
• Validity: ${validityDays} days

📄 *Documents:* COA, Phyto Certificate, Fumigation Cert, Bill of Lading, Certificate of Origin — all included

✅ FSSAI compliant | Quality guaranteed | Prompt shipment

Ref: ${quoteNumber || 'PNV-DRAFT'}

Please confirm your interest and we will proceed immediately. Feel free to ask any questions!

Best regards,
*${companyName}* 🇮🇳
`.trim()
}

const buildEmailProposal = (data) => {
  const { quoteNumber, productName, grade, origin, quantityKg, grossWeightKg, packaging } = data.inputs || {}
  const { fobPrice, cifPrice, fobPerKg, cifPerKg, fobUSD, cifUSD, fobPerKgUSD, cifPerKgUSD, exchangeRate } = data.results || {}
  const buyerName = data.buyerName || '[Buyer Name]'
  const buyerCompany = data.buyerCompany || '[Buyer Company]'
  const buyerCountry = data.buyerCountry || '[Country]'
  const companyName = data.companyName || 'PureNest Ventures'
  const route = data.route || '[Shipping Route]'
  const paymentTerms = data.paymentTerms || 'LC at Sight'
  const deliveryTerms = data.deliveryTerms || 'CIF'
  const validityDays = data.validityDays || 7

  const today = new Date()
  const formatDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })

  return `
Subject: Price Quotation for ${productName || 'Indian Spices'} — ${quoteNumber || 'PNV-DRAFT'} | ${companyName}

Dear ${buyerName},

Thank you for your interest in sourcing ${productName || 'premium Indian spices'} from ${companyName}. We are pleased to offer our most competitive pricing for your requirement.

PRODUCT DETAILS:
─────────────────
• Product: ${productName || 'N/A'} (${grade || 'Premium Grade'})
• Origin: ${origin || 'India'}
• Net Weight: ${quantityKg ? quantityKg.toLocaleString() + ' Kg' : 'To be confirmed'}
• Gross Weight: ${grossWeightKg ? grossWeightKg.toLocaleString() + ' Kg' : 'As applicable'}
• Packaging: ${packaging || 'Export-standard packaging'}

PRICING:
─────────────────
FOB Price : ${formatUSD(fobPerKgUSD)}/Kg | Total: ${formatUSD(fobUSD)} (${formatINR(fobPrice)})
CIF Price : ${formatUSD(cifPerKgUSD)}/Kg | Total: ${formatUSD(cifUSD)} (${formatINR(cifPrice)})

(Exchange Rate: 1 USD = ₹${exchangeRate || 83})

TERMS:
─────────────────
• Delivery: ${deliveryTerms}
• Shipping: ${route}
• Payment: ${paymentTerms}
• Lead Time: 15–20 working days from order confirmation
• Validity: ${validityDays} days from ${formatDate(today)}

QUALITY & DOCUMENTATION:
─────────────────
All shipments include: Commercial Invoice, Packing List, Bill of Lading, Certificate of Origin, Phytosanitary Certificate, Fumigation Certificate, and Certificate of Analysis (COA).

Our products are processed in FSSAI-compliant facilities and meet international food safety standards.

We are happy to arrange third-party inspection, provide samples, or discuss custom specifications to meet your requirements.

Looking forward to your positive response. Please feel free to reach out with any questions.

Best regards,

${companyName}
India
`.trim()
}

// ─── Main Exports ────────────────────────────────────────────────────────────

/**
 * Generate a proposal document from quote data with a specific tone.
 * Currently uses template-based fallback (Gemini integration ready for future).
 *
 * @param {Object} quoteData - The quote data including inputs, results, buyer info, and terms
 * @param {string} tone - One of: 'formal', 'premium', 'whatsapp', 'email'
 * @returns {Object} { text, tone, generatedAt, isAI }
 */
export const generateProposal = (quoteData, tone = 'formal') => {
  const generators = {
    formal: buildFormalProposal,
    premium: buildPremiumProposal,
    whatsapp: buildWhatsAppProposal,
    email: buildEmailProposal
  }

  const generator = generators[tone] || generators.formal
  const text = generator(quoteData)

  return {
    text,
    tone,
    generatedAt: new Date().toISOString(),
    isAI: false
  }
}

/**
 * Generate contextual assumption notes based on calculation inputs.
 * These help the user understand what defaults or conditions were applied.
 *
 * @param {Object} inputs - The calculator inputs
 * @returns {string[]} Array of assumption note strings
 */
export const generateAssumptionNotes = (inputs) => {
  const notes = []

  if (!inputs) return notes

  if (inputs.gstPercent === 0) {
    notes.push('GST is set to 0%. This assumes the product is exempt from GST or exported under a bond/LUT (Letter of Undertaking). Most spice exports attract 5% GST at procurement which is later refunded or adjusted.')
  } else if (inputs.gstPercent === 5) {
    notes.push(`GST is applied at ${inputs.gstPercent}% which is the standard rate for most whole and processed spices in India. GST paid on inputs can be claimed as ITC (Input Tax Credit) or refunded on export.`)
  } else {
    notes.push(`GST is applied at ${inputs.gstPercent}%. Verify this rate against the applicable HSN code for ${inputs.productName || 'this product'}.`)
  }

  if (inputs.bufferPerKg && inputs.bufferPerKg > 0) {
    const bufferPercent = inputs.pricePerKg ? ((inputs.bufferPerKg / inputs.pricePerKg) * 100).toFixed(1) : 'N/A'
    notes.push(`A price buffer of ₹${inputs.bufferPerKg}/Kg (${bufferPercent}% of base price) is included to account for market price fluctuations between quotation and actual procurement.`)
  } else {
    notes.push('No price buffer has been added. The base price is used as-is. Consider adding a buffer (₹2-5/Kg) to protect against market volatility.')
  }

  if (!inputs.freightCost && !inputs.insuranceCost) {
    notes.push('Freight and insurance costs are not included. The CIF price shown equals the FOB price. For accurate CIF pricing, add actual freight and insurance quotes.')
  }

  if (inputs.freightCost && inputs.freightCost > 0) {
    notes.push(`Freight cost of ${formatINR(inputs.freightCost)} is included in the CIF calculation. This should be based on an actual carrier quotation for the specified route and container type.`)
  }

  if (inputs.insuranceCost && inputs.insuranceCost > 0) {
    notes.push(`Marine insurance of ${formatINR(inputs.insuranceCost)} is included. Standard marine insurance is typically 0.5-1.5% of the CIF value, covering ICC(A) all-risks clause.`)
  }

  if (inputs.creditDays && inputs.creditDays > 0) {
    notes.push(`A credit period of ${inputs.creditDays} days is factored in at ${inputs.annualInterestRate || 0}% annual interest. This represents the cost of funds for the payment collection period and reduces effective profit.`)
  } else {
    notes.push('No credit period is assumed. Payment is expected at sight or in advance. If offering DA/LC terms, factor in the cost of credit.')
  }

  if (inputs.profitMarginPercent !== undefined) {
    if (inputs.profitMarginPercent < 5) {
      notes.push(`Profit margin is set at ${inputs.profitMarginPercent}%, which is below the typical 8-15% range for spice exports. This may be suitable for market entry pricing but is not sustainable long-term.`)
    } else if (inputs.profitMarginPercent >= 5 && inputs.profitMarginPercent <= 15) {
      notes.push(`Profit margin of ${inputs.profitMarginPercent}% is within the standard range for spice exports (8-15%). This provides a healthy buffer while remaining competitive.`)
    } else if (inputs.profitMarginPercent > 15) {
      notes.push(`Profit margin is set at ${inputs.profitMarginPercent}%, which is above the typical range. Ensure this is justified by product quality, niche positioning, or limited market competition.`)
    }
  }

  if (inputs.rodtepPercent && inputs.rodtepPercent > 0) {
    notes.push(`RoDTEP benefit of ${inputs.rodtepPercent}% on FOB value is included. Verify the current RoDTEP rate applicable to your HS code as rates are updated periodically by DGFT.`)
  }

  if (inputs.drawbackPercent && inputs.drawbackPercent > 0) {
    notes.push(`Duty drawback of ${inputs.drawbackPercent}% on FOB value is included. Check the current All Industry Rate (AIR) of drawback for the applicable tariff item.`)
  }

  if (inputs.exchangeRate) {
    notes.push(`Exchange rate used: 1 USD = ₹${inputs.exchangeRate}. For final pricing, use the prevailing rate at the time of shipment or as agreed in the sales contract. Consider hedging for large orders.`)
  }

  if (inputs.quantityKg && inputs.quantityKg >= 20000) {
    notes.push(`Large order quantity of ${inputs.quantityKg.toLocaleString()} Kg. Consider negotiating better procurement rates, volume-based freight discounts, and FCL (Full Container Load) shipping for cost optimization.`)
  }

  return notes
}

/**
 * Generate a plain-English explanation of how the pricing was calculated.
 *
 * @param {Object} results - The output from generateFullPricing()
 * @returns {string} Human-readable pricing explanation
 */
export const explainCalculation = (results) => {
  if (!results) return 'No calculation results available to explain.'

  const inputs = results.inputs || {}
  const lines = []

  lines.push('PRICING CALCULATION BREAKDOWN')
  lines.push('═'.repeat(45))
  lines.push('')

  // Step 1: Base Price
  lines.push('1️⃣  BASE PRICE')
  lines.push(`   Base price per Kg: ${formatINR(inputs.pricePerKg || 0)}`)
  if (inputs.bufferPerKg && inputs.bufferPerKg > 0) {
    lines.push(`   + Buffer per Kg: ${formatINR(inputs.bufferPerKg)}`)
  }
  lines.push(`   = Effective base price: ${formatINR(results.basePrice)}/Kg`)
  lines.push('')

  // Step 2: GST
  lines.push('2️⃣  GST ON PROCUREMENT')
  if (inputs.gstPercent && inputs.gstPercent > 0) {
    lines.push(`   ${formatINR(results.basePrice)} × ${inputs.gstPercent}% GST = ${formatINR(results.gstAmount)} GST per Kg`)
    lines.push(`   Price with GST: ${formatINR(results.basePriceWithGST)}/Kg`)
  } else {
    lines.push(`   GST: 0% (exempt or under LUT)`)
    lines.push(`   Price remains: ${formatINR(results.basePriceWithGST)}/Kg`)
  }
  lines.push('')

  // Step 3: Procurement
  lines.push('3️⃣  TOTAL PROCUREMENT COST')
  lines.push(`   ${formatINR(results.basePriceWithGST)}/Kg × ${(inputs.quantityKg || 0).toLocaleString()} Kg = ${formatINR(results.procurementCost)}`)
  lines.push('')

  // Step 4: Packaging & Charges
  const pkgTotal = results.packagingCharges?.total || 0
  if (pkgTotal > 0) {
    lines.push('4️⃣  PACKAGING & LOCAL CHARGES')
    const pkg = results.packagingCharges || {}
    const chargeItems = [
      { label: 'Packaging', value: pkg.packagingCost },
      { label: 'Labor', value: pkg.laborCost },
      { label: 'Local Transport', value: pkg.localTransport },
      { label: 'Port Handling', value: pkg.portHandling },
      { label: 'CHA Charges', value: pkg.chaCharges },
      { label: 'Documentation', value: pkg.documentation }
    ].filter(item => item.value && item.value > 0)

    chargeItems.forEach(item => {
      lines.push(`   • ${item.label}: ${formatINR(item.value)}`)
    })
    lines.push(`   = Total charges: ${formatINR(pkgTotal)}`)
    lines.push('')
  }

  // Step 5: Landed Cost
  lines.push('5️⃣  LANDED COST (before profit)')
  lines.push(`   Procurement ${formatINR(results.procurementCost)} + Charges ${formatINR(pkgTotal)} = ${formatINR(results.landedCost)}`)
  lines.push('')

  // Step 6: Profit
  lines.push('6️⃣  PROFIT MARGIN')
  lines.push(`   ${formatINR(results.landedCost)} × ${results.profitMarginPercent || 0}% = ${formatINR(results.profitAmount)}`)
  lines.push('')

  // Step 7: FOB
  lines.push('7️⃣  FOB PRICE (Free on Board)')
  lines.push(`   Landed Cost + Profit = ${formatINR(results.landedCost)} + ${formatINR(results.profitAmount)} = ${formatINR(results.fobPrice)}`)
  lines.push(`   Per Kg: ${formatINR(results.fobPerKg)}`)
  lines.push(`   In USD: ${formatUSD(results.fobUSD)} (${formatUSD(results.fobPerKgUSD)}/Kg)`)
  lines.push('')

  // Step 8: CIF
  lines.push('8️⃣  CIF PRICE (Cost + Insurance + Freight)')
  lines.push(`   FOB ${formatINR(results.fobPrice)} + Freight ${formatINR(results.freightCost || 0)} + Insurance ${formatINR(results.insuranceCost || 0)} = ${formatINR(results.cifPrice)}`)
  lines.push(`   Per Kg: ${formatINR(results.cifPerKg)}`)
  lines.push(`   In USD: ${formatUSD(results.cifUSD)} (${formatUSD(results.cifPerKgUSD)}/Kg)`)
  lines.push('')

  // Step 9: Interest
  if (results.interestCost && results.interestCost > 0) {
    lines.push('9️⃣  CREDIT PERIOD COST')
    lines.push(`   ${formatINR(results.cifPrice)} × ${inputs.annualInterestRate || 0}% × ${inputs.creditDays || 0}/365 days = ${formatINR(results.interestCost)}`)
    lines.push(`   Profit after interest: ${formatINR(results.profitAfterInterest)}`)
    lines.push('')
  }

  // Step 10: Export Benefits
  const benefits = results.benefits || {}
  if (benefits.totalBenefits && benefits.totalBenefits > 0) {
    lines.push('🔟  EXPORT BENEFITS')
    if (benefits.rodtepAmount > 0) lines.push(`   • RoDTEP: ${formatINR(benefits.rodtepAmount)}`)
    if (benefits.drawbackAmount > 0) lines.push(`   • Duty Drawback: ${formatINR(benefits.drawbackAmount)}`)
    if (benefits.gstCashback > 0) lines.push(`   • GST Cashback: ${formatINR(benefits.gstCashback)}`)
    lines.push(`   = Total benefits: ${formatINR(benefits.totalBenefits)}`)
    lines.push('')
  }

  // Step 11: Net Profit
  lines.push('📊  NET PROFIT SUMMARY')
  lines.push(`   Net Profit: ${formatINR(results.netProfit)}`)
  lines.push(`   Net Margin: ${results.netMarginPercent}% of CIF`)
  lines.push('')

  lines.push('═'.repeat(45))
  lines.push(`Exchange Rate: 1 USD = ₹${results.exchangeRate || 83}`)

  return lines.join('\n')
}
