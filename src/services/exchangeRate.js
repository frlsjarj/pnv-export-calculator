const API_URL = 'https://api.exchangerate-api.com/v4/latest/USD'

export const fetchExchangeRate = async (baseCurrency = 'USD', targetCurrency = 'INR') => {
  try {
    const response = await fetch(API_URL)
    if (!response.ok) throw new Error('Failed to fetch exchange rate')
    const data = await response.json()
    const rate = data.rates[targetCurrency]
    if (!rate) throw new Error(`Rate for ${targetCurrency} not found`)
    return {
      rate: Math.round(rate * 100) / 100,
      base: baseCurrency,
      target: targetCurrency,
      lastUpdated: new Date().toISOString(),
      source: 'exchangerate-api.com'
    }
  } catch (error) {
    console.error('Exchange rate fetch failed:', error)
    return {
      rate: 83,
      base: baseCurrency,
      target: targetCurrency,
      lastUpdated: null,
      source: 'fallback',
      error: error.message
    }
  }
}
