import { GoogleGenAI } from '@google/genai'

export interface ProposalResult { text: string; source: 'template' | 'ai'; model?: string; promptVersion: string; inputTokens?: number; outputTokens?: number; errorCode?: string }

const fallbackProposal = (quote: Record<string, unknown>, tone: string) => {
  const inputs = quote.inputs as Record<string, unknown>
  const results = quote.results as Record<string, unknown>
  const heading = tone === 'whatsapp' ? 'Export quote' : 'EXPORT PRICE QUOTATION'
  return [
    heading, `Reference: ${String(quote.quoteNumber || 'Draft')}`, '',
    `Product: ${String(inputs.productName || 'N/A')}`,
    `Grade: ${String(inputs.grade || 'As specified')}`,
    `Origin: ${String(inputs.origin || 'India')}`,
    `Quantity: ${String(inputs.quantityKg || 0)} Kg`,
    `Packaging: ${String(inputs.packagingType || 'To be agreed')}`, '',
    `FOB: $${String(results.fobPerKgUSD || 0)}/Kg (total $${String(results.fobUSD || 0)})`,
    `CIF: $${String(results.cifPerKgUSD || 0)}/Kg (total $${String(results.cifUSD || 0)})`, '',
    `Route: ${String(inputs.route || 'To be confirmed')}`,
    `Destination: ${String(inputs.destination || 'To be confirmed')}`,
    `Delivery terms: ${String(inputs.deliveryTerms || 'To be agreed')}`,
    `Payment terms: ${String(inputs.paymentTerms || 'To be agreed')}`, '',
    'Freight availability and final shipment details are subject to confirmation.'
  ].join('\n')
}

export async function buildProposal(quote: Record<string, unknown>, tone: string, useAI: boolean): Promise<ProposalResult> {
  const fallback = fallbackProposal(quote, tone)
  if (!useAI || !process.env.GEMINI_API_KEY) return { text: fallback, source: 'template', promptVersion: 'template-v2' }
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const safeQuote = {
    quoteNumber: quote.quoteNumber,
    product: (quote.inputs as Record<string, unknown>)?.productName,
    grade: (quote.inputs as Record<string, unknown>)?.grade,
    origin: (quote.inputs as Record<string, unknown>)?.origin,
    quantityKg: (quote.inputs as Record<string, unknown>)?.quantityKg,
    packagingType: (quote.inputs as Record<string, unknown>)?.packagingType,
    destination: (quote.inputs as Record<string, unknown>)?.destination,
    route: (quote.inputs as Record<string, unknown>)?.route,
    deliveryTerms: (quote.inputs as Record<string, unknown>)?.deliveryTerms,
    paymentTerms: (quote.inputs as Record<string, unknown>)?.paymentTerms,
    fobUSD: (quote.results as Record<string, unknown>)?.fobUSD,
    cifUSD: (quote.results as Record<string, unknown>)?.cifUSD,
    fobPerKgUSD: (quote.results as Record<string, unknown>)?.fobPerKgUSD,
    cifPerKgUSD: (quote.results as Record<string, unknown>)?.cifPerKgUSD
  }
  try {
    const response = await ai.models.generateContent({
      model,
      contents: `Create a concise ${tone} export quotation using only the supplied facts. Do not invent certifications, timings, or legal claims. Return plain text.\n${JSON.stringify(safeQuote)}`
    })
    const text = response.text?.trim()
    return text ? {
      text, source: 'ai', model, promptVersion: 'gemini-v1',
      inputTokens: response.usageMetadata?.promptTokenCount, outputTokens: response.usageMetadata?.candidatesTokenCount
    } : { text: fallback, source: 'template', promptVersion: 'template-v2', errorCode: 'EMPTY_RESPONSE' }
  } catch {
    return { text: fallback, source: 'template', promptVersion: 'template-v2', errorCode: 'GENERATION_FAILED' }
  }
}
