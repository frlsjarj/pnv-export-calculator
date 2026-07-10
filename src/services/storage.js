import { openDB } from 'idb'

const DB_NAME = 'pnv-export-calculator'
const DB_VERSION = 1

const getDB = async () => {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('quotes')) {
        const quoteStore = db.createObjectStore('quotes', { keyPath: 'id' })
        quoteStore.createIndex('quoteNumber', 'quoteNumber', { unique: true })
        quoteStore.createIndex('status', 'status')
        quoteStore.createIndex('createdAt', 'createdAt')
      }
      if (!db.objectStoreNames.contains('proposals')) {
        const proposalStore = db.createObjectStore('proposals', { keyPath: 'id' })
        proposalStore.createIndex('quoteId', 'quoteId')
        proposalStore.createIndex('createdAt', 'createdAt')
      }
    }
  })
}

// QUOTES
export const saveQuote = async (quote) => {
  const db = await getDB()
  quote.id = quote.id || crypto.randomUUID()
  quote.updatedAt = new Date().toISOString()
  if (!quote.createdAt) quote.createdAt = quote.updatedAt
  await db.put('quotes', quote)
  return quote
}

export const getQuote = async (id) => {
  const db = await getDB()
  return db.get('quotes', id)
}

export const getAllQuotes = async () => {
  const db = await getDB()
  const quotes = await db.getAll('quotes')
  return quotes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export const deleteQuote = async (id) => {
  const db = await getDB()
  await db.delete('quotes', id)
}

export const getQuotesByStatus = async (status) => {
  const db = await getDB()
  const quotes = await db.getAllFromIndex('quotes', 'status', status)
  return quotes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

// PROPOSALS
export const saveProposal = async (proposal) => {
  const db = await getDB()
  proposal.id = proposal.id || crypto.randomUUID()
  proposal.updatedAt = new Date().toISOString()
  if (!proposal.createdAt) proposal.createdAt = proposal.updatedAt
  await db.put('proposals', proposal)
  return proposal
}

export const getProposal = async (id) => {
  const db = await getDB()
  return db.get('proposals', id)
}

export const getProposalsByQuote = async (quoteId) => {
  const db = await getDB()
  return db.getAllFromIndex('proposals', 'quoteId', quoteId)
}

export const getAllProposals = async () => {
  const db = await getDB()
  const proposals = await db.getAll('proposals')
  return proposals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export const deleteProposal = async (id) => {
  const db = await getDB()
  await db.delete('proposals', id)
}

// SETTINGS
const SETTINGS_KEY = 'pnv-settings'

export const getDefaultSettings = () => ({
  defaultGSTPercent: 5,
  defaultMarginPercent: 15,
  defaultExchangeRate: 83,
  defaultInterestRate: 12,
  defaultCreditDays: 0,
  defaultRodtepPercent: 0.5,
  defaultDrawbackPercent: 0,
  defaultFreightGSTPercent: 18,
  companyName: 'PureNest Ventures',
  companyAddress: '',
  companyContact: '',
  geminiApiKey: '',
  lastExchangeRateUpdate: null
})

export const getSettings = () => {
  try {
    const data = localStorage.getItem(SETTINGS_KEY)
    return data ? { ...getDefaultSettings(), ...JSON.parse(data) } : getDefaultSettings()
  } catch {
    return getDefaultSettings()
  }
}

export const saveSettings = (settings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// TEMPLATES
const TEMPLATES_KEY = 'pnv-templates'

export const getDefaultTemplates = () => ({
  airFreightRates: [],
  products: [
    { id: '1', name: 'Turmeric Powder', defaultGrade: 'Premium', defaultOrigin: 'India' },
    { id: '2', name: 'Black Pepper', defaultGrade: 'FAQ', defaultOrigin: 'India' },
    { id: '3', name: 'Cumin Seeds', defaultGrade: 'Singapore Quality', defaultOrigin: 'India' },
    { id: '4', name: 'Red Chilli Powder', defaultGrade: 'Teja S17', defaultOrigin: 'India' },
    { id: '5', name: 'Coriander Powder', defaultGrade: 'Eagle Quality', defaultOrigin: 'India' }
  ],
  grades: ['Premium', 'FAQ', 'ASTA', 'Singapore Quality', 'Eagle Quality', 'Teja S17', 'S4 Finger', 'Alleppey Finger'],
  packaging: [
    { id: '1', name: '25 Kg PP Bag', cost: 35 },
    { id: '2', name: '50 Kg PP Bag', cost: 50 },
    { id: '3', name: '25 Kg Jute Bag', cost: 65 },
    { id: '4', name: '5 Kg Retail Pack', cost: 25 },
    { id: '5', name: '1 Kg Retail Pack', cost: 15 }
  ],
  freightProviders: [
    { id: '1', name: 'Maersk', type: 'Sea' },
    { id: '2', name: 'MSC', type: 'Sea' },
    { id: '3', name: 'Hapag-Lloyd', type: 'Sea' },
    { id: '4', name: 'Emirates SkyCargo', type: 'Air' },
    { id: '5', name: 'Air India Cargo', type: 'Air' }
  ],
  routes: ['Mundra - Dubai', 'Mundra - Jebel Ali', 'Nhava Sheva - Rotterdam', 'Chennai - Singapore', 'Kochi - Hamburg', 'Mumbai - New York', 'Delhi (Air) - Dubai', 'Mumbai (Air) - London'],
  ports: ['Mundra', 'Nhava Sheva', 'Chennai', 'Kochi', 'Tuticorin', 'Kolkata', 'Delhi (Air)', 'Mumbai (Air)'],
  paymentTerms: ['Advance Payment', 'LC at Sight', '30 Days LC', '60 Days LC', '90 Days LC', 'DA 30 Days', 'DA 60 Days', 'DA 90 Days', 'TT Transfer'],
  deliveryTerms: ['FOB', 'CIF', 'CFR', 'EXW', 'FCA']
})

export const getTemplates = () => {
  try {
    const data = localStorage.getItem(TEMPLATES_KEY)
    return data ? { ...getDefaultTemplates(), ...JSON.parse(data) } : getDefaultTemplates()
  } catch {
    return getDefaultTemplates()
  }
}

export const saveTemplates = (templates) => {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates))
}
