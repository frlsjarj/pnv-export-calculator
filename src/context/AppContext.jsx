import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import { getSettings, saveSettings, getTemplates, saveTemplates, getAllQuotes } from '../services/storage'
import { fetchExchangeRate } from '../services/exchangeRate'

const AppContext = createContext(null)

const initialState = {
  settings: null,
  templates: null,
  quotes: [],
  currentQuote: null,
  currentResults: null,
  freightOptions: [],
  toasts: [],
  exchangeRate: null,
  isLoading: true
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_SETTINGS': return { ...state, settings: action.payload }
    case 'SET_TEMPLATES': return { ...state, templates: action.payload }
    case 'SET_QUOTES': return { ...state, quotes: action.payload }
    case 'SET_CURRENT_QUOTE': return { ...state, currentQuote: action.payload }
    case 'SET_CURRENT_RESULTS': return { ...state, currentResults: action.payload }
    case 'SET_FREIGHT_OPTIONS': return { ...state, freightOptions: action.payload }
    case 'SET_EXCHANGE_RATE': return { ...state, exchangeRate: action.payload }
    case 'SET_LOADING': return { ...state, isLoading: action.payload }
    case 'ADD_TOAST': return { ...state, toasts: [...state.toasts, { id: Date.now(), ...action.payload }] }
    case 'REMOVE_TOAST': return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) }
    case 'UPDATE_CURRENT_QUOTE': return { ...state, currentQuote: { ...state.currentQuote, ...action.payload } }
    default: return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    const init = async () => {
      const settings = getSettings()
      const templates = getTemplates()
      const quotes = await getAllQuotes()
      dispatch({ type: 'SET_SETTINGS', payload: settings })
      dispatch({ type: 'SET_TEMPLATES', payload: templates })
      dispatch({ type: 'SET_QUOTES', payload: quotes })
      dispatch({ type: 'SET_LOADING', payload: false })
      try {
        const rateData = await fetchExchangeRate()
        dispatch({ type: 'SET_EXCHANGE_RATE', payload: rateData })
      } catch (e) {
        console.error('Failed to fetch exchange rate', e)
      }
    }
    init()
  }, [])

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    dispatch({ type: 'ADD_TOAST', payload: { message, type, id } })
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), duration)
  }, [])

  const updateSettings = useCallback((newSettings) => {
    const merged = { ...state.settings, ...newSettings }
    saveSettings(merged)
    dispatch({ type: 'SET_SETTINGS', payload: merged })
  }, [state.settings])

  const updateTemplates = useCallback((newTemplates) => {
    const merged = { ...state.templates, ...newTemplates }
    saveTemplates(merged)
    dispatch({ type: 'SET_TEMPLATES', payload: merged })
  }, [state.templates])

  const refreshQuotes = useCallback(async () => {
    const quotes = await getAllQuotes()
    dispatch({ type: 'SET_QUOTES', payload: quotes })
  }, [])

  return (
    <AppContext.Provider value={{ ...state, dispatch, addToast, updateSettings, updateTemplates, refreshQuotes }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
