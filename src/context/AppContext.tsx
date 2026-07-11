/* oxlint-disable react/only-export-components */
import { createContext, useContext, useReducer, useEffect, useCallback, useMemo, type Dispatch, type ReactNode } from 'react'
import { useAuth } from '@clerk/react'
import { createApiClient, type ApiClient, type QuoteRecord } from '../services/apiClient'
import type { QuoteInputs, Settings } from '../contracts'

export interface ReferenceItem { id: string; type: string; name: string; metadata: Record<string, any>; sortOrder: number; active: boolean }
export interface UiFreightRate { id: string; version: number; airline?: string; provider?: string; route: string; freightRate?: number; seaFreightCost?: number; gstPercent: number; [key: string]: any }
export interface Templates {
  products: Array<{ id: string; name: string; defaultGrade: string; defaultOrigin: string }>; grades: string[]; routes: string[]; ports: string[]
  packaging: Array<{ id: string; name: string; cost: number }>; paymentTerms: string[]; deliveryTerms: string[]; airFreightRates: UiFreightRate[]; seaFreightRates: UiFreightRate[]
}
export interface ExchangeRate { rate: number; base: string; target: string; source: string; lastUpdated: string | null; timestamp?: string; currency?: string }
export interface ToastItem { id: number; message: string; type: 'success' | 'error' | 'warning' | 'info' }
interface State {
  settings: Settings | null; templates: Templates | null; referenceItems: ReferenceItem[]; quotes: QuoteRecord[]; currentQuote: QuoteRecord | null
  currentResults: Record<string, any> | null; freightOptions: UiFreightRate[]; toasts: ToastItem[]; exchangeRate: ExchangeRate | null; isLoading: boolean; loadError: string | null
}
interface Action { type: string; payload?: any }
interface AppContextValue extends State {
  api: ApiClient; dispatch: Dispatch<Action>; addToast: (message: string, type?: ToastItem['type'], duration?: number) => void
  updateSettings: (settings: Settings) => Promise<Settings>; updateTemplates: (changes: Partial<Templates>) => Promise<void>
  loadReferenceData: () => Promise<{ items: ReferenceItem[]; freightRates: any[] }>; refreshQuotes: () => Promise<QuoteRecord[]>
  refreshExchangeRate: () => Promise<ExchangeRate>; saveQuote: (inputs: QuoteInputs, status: QuoteRecord['status'], existing?: QuoteRecord | null) => Promise<QuoteRecord>
}

const AppContext = createContext<AppContextValue | undefined>(undefined)
const initialState: State = { settings: null, templates: null, referenceItems: [], quotes: [], currentQuote: null, currentResults: null, freightOptions: [], toasts: [], exchangeRate: null, isLoading: true, loadError: null }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_SETTINGS': return { ...state, settings: action.payload }
    case 'SET_TEMPLATES': return { ...state, templates: action.payload }
    case 'SET_REFERENCE_ITEMS': return { ...state, referenceItems: action.payload }
    case 'SET_QUOTES': return { ...state, quotes: action.payload }
    case 'SET_CURRENT_QUOTE': return { ...state, currentQuote: action.payload }
    case 'SET_CURRENT_RESULTS': return { ...state, currentResults: action.payload }
    case 'SET_FREIGHT_OPTIONS': return { ...state, freightOptions: action.payload }
    case 'SET_EXCHANGE_RATE': return { ...state, exchangeRate: action.payload }
    case 'SET_LOADING': return { ...state, isLoading: action.payload }
    case 'SET_LOAD_ERROR': return { ...state, loadError: action.payload }
    case 'ADD_TOAST': return { ...state, toasts: [...state.toasts, action.payload] }
    case 'REMOVE_TOAST': return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) }
    case 'UPDATE_CURRENT_QUOTE': return { ...state, currentQuote: { ...state.currentQuote, ...action.payload } }
    default: return state
  }
}

const toTemplates = (items: ReferenceItem[], freightRates: any[]): Templates => ({
  products: items.filter(i => i.type === 'product').map(i => ({ id: i.id, name: i.name, defaultGrade: i.metadata?.defaultGrade || '', defaultOrigin: i.metadata?.defaultOrigin || 'India' })),
  grades: items.filter(i => i.type === 'grade').map(i => i.name),
  routes: items.filter(i => i.type === 'route').map(i => i.name),
  ports: items.filter(i => i.type === 'port').map(i => i.name),
  packaging: items.filter(i => i.type === 'packaging').map(i => ({ id: i.id, name: i.name, cost: Number(i.metadata?.cost || 0) })),
  paymentTerms: items.filter(i => i.type === 'payment_term').map(i => i.name),
  deliveryTerms: items.filter(i => i.type === 'delivery_term').map(i => i.name),
  airFreightRates: freightRates.filter(i => i.mode === 'air').map(i => ({ id: i.id, version: i.version, airline: i.provider, provider: i.provider, route: i.route, freightRate: Number(i.baseRate), gstPercent: Number(i.gstPercent), ...i.charges })),
  seaFreightRates: freightRates.filter(i => i.mode === 'sea').map(i => ({ id: i.id, version: i.version, provider: i.provider, route: i.route, seaFreightCost: Number(i.baseRate), gstPercent: Number(i.gstPercent), ...i.charges }))
})

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { getToken } = useAuth()
  const api = useMemo(() => createApiClient(() => getToken()), [getToken])

  const addToast = useCallback((message: string, type: ToastItem['type'] = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    dispatch({ type: 'ADD_TOAST', payload: { message, type, id } })
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), duration)
  }, [])

  const loadReferenceData = useCallback(async () => {
    const [items, freightRates] = await Promise.all([api.getReferenceItems(), api.getFreightRates()])
    dispatch({ type: 'SET_REFERENCE_ITEMS', payload: items })
    dispatch({ type: 'SET_TEMPLATES', payload: toTemplates(items, freightRates) })
    return { items, freightRates }
  }, [api])

  const refreshQuotes = useCallback(async () => {
    const page = await api.getQuotes()
    dispatch({ type: 'SET_QUOTES', payload: page.items })
    return page.items
  }, [api])

  const refreshExchangeRate = useCallback(async () => {
    try {
      const value = await api.getExchangeRate()
      const rate = { ...value, base: 'USD', target: 'INR', lastUpdated: value.timestamp }
      dispatch({ type: 'SET_EXCHANGE_RATE', payload: rate })
      return rate
    } catch (error) {
      if (state.settings?.defaultExchangeRate) {
        const fallback = { rate: state.settings.defaultExchangeRate, base: 'USD', target: 'INR', source: 'fallback', lastUpdated: null }
        dispatch({ type: 'SET_EXCHANGE_RATE', payload: fallback })
        return fallback
      }
      throw error
    }
  }, [api, state.settings?.defaultExchangeRate])

  useEffect(() => {
    let active = true
    const init = async () => {
      dispatch({ type: 'SET_LOADING', payload: true })
      try {
        const [settings, items, freightRates, quotePage] = await Promise.all([api.getSettings(), api.getReferenceItems(), api.getFreightRates(), api.getQuotes()])
        if (!active) return
        dispatch({ type: 'SET_SETTINGS', payload: settings })
        dispatch({ type: 'SET_REFERENCE_ITEMS', payload: items })
        dispatch({ type: 'SET_TEMPLATES', payload: toTemplates(items, freightRates) })
        dispatch({ type: 'SET_QUOTES', payload: quotePage.items })
        dispatch({ type: 'SET_EXCHANGE_RATE', payload: { rate: settings.defaultExchangeRate, base: 'USD', target: 'INR', source: 'configured', lastUpdated: settings.lastExchangeRateUpdate } })
        api.getExchangeRate().then(value => active && dispatch({ type: 'SET_EXCHANGE_RATE', payload: { ...value, base: 'USD', target: 'INR', lastUpdated: value.timestamp } })).catch(() => {})
      } catch (error) {
        if (active) dispatch({ type: 'SET_LOAD_ERROR', payload: error instanceof Error ? error.message : 'Application data could not be loaded' })
      } finally { if (active) dispatch({ type: 'SET_LOADING', payload: false }) }
    }
    init()
    return () => { active = false }
  }, [api])

  const updateSettings = useCallback(async (newSettings: Settings) => {
    const merged: Settings = { ...(state.settings || newSettings), ...newSettings }
    const saved = await api.updateSettings(merged)
    dispatch({ type: 'SET_SETTINGS', payload: saved })
    return saved
  }, [api, state.settings])

  const updateTemplates = useCallback(async (changes: Partial<Templates>) => {
    const map: Record<string, string> = { products: 'product', grades: 'grade', routes: 'route', ports: 'port', packaging: 'packaging', paymentTerms: 'payment_term', deliveryTerms: 'delivery_term' }
    for (const [key, desired] of Object.entries(changes)) {
      const type = map[key]
      if (!type || !Array.isArray(desired)) continue
      const current = state.referenceItems.filter(item => item.type === type)
      const normalized = (desired as Array<string | { name: string; defaultGrade?: string; defaultOrigin?: string; cost?: number }>).map((item, sortOrder) => typeof item === 'string'
        ? { name: item, metadata: {}, sortOrder }
        : { name: item.name, metadata: type === 'product' ? { defaultGrade: item.defaultGrade || '', defaultOrigin: item.defaultOrigin || 'India' } : type === 'packaging' ? { cost: Number(item.cost || 0) } : {}, sortOrder })
      const desiredNames = new Set(normalized.map(item => item.name))
      await Promise.all(current.filter(item => !desiredNames.has(item.name)).map(item => api.deleteReferenceItem(item.id)))
      for (const item of normalized.filter(item => !current.some(existing => existing.name === item.name))) {
        await api.createReferenceItem({ type, ...item, active: true })
      }
    }
    await loadReferenceData()
  }, [api, loadReferenceData, state.referenceItems])

  const saveQuote = useCallback((inputs: QuoteInputs, status: QuoteRecord['status'], existing?: QuoteRecord | null) => existing
    ? api.updateQuote(existing.id, inputs, status, existing.version)
    : api.createQuote(inputs, status), [api])

  return <AppContext.Provider value={{ ...state, api, dispatch, addToast, updateSettings, updateTemplates, loadReferenceData, refreshQuotes, refreshExchangeRate, saveQuote }}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
