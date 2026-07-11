import React from 'react'
import ReactDOM from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import App from './App'
import './index.css'

if (import.meta.env.VITE_SENTRY_DSN) void import('./monitoring')

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const container = document.getElementById('root')
if (!container) throw new Error('Root element was not found')
const root = ReactDOM.createRoot(container)

root.render(<React.StrictMode>{publishableKey
  ? <ClerkProvider publishableKey={publishableKey}><App /></ClerkProvider>
  : <div className="auth-setup-error"><h1>Authentication is not configured</h1><p>Set VITE_CLERK_PUBLISHABLE_KEY for this environment.</p></div>
}</React.StrictMode>)
