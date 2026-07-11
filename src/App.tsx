import { OrganizationList, SignIn, useAuth } from '@clerk/react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import DashboardPage from './pages/DashboardPage'
import CalculatorPage from './pages/CalculatorPage'
import AirFreightPage from './pages/AirFreightPage'
import SeaFreightPage from './pages/SeaFreightPage'
import ProposalPage from './pages/ProposalPage'
import QuoteHistoryPage from './pages/QuoteHistoryPage'
import SettingsPage from './pages/SettingsPage'
import PublicSharePage from './pages/PublicSharePage'
import TeamPage from './pages/TeamPage'
import type { ReactNode } from 'react'

function AdminOnly({ children }: { children: ReactNode }) {
  const { has } = useAuth()
  return has?.({ role: 'org:admin' }) ? children : <Navigate to="/" replace />
}

function OrganizationGate() {
  const { isLoaded, orgId } = useAuth()
  if (!isLoaded) return <div className="auth-shell"><div className="spinner" /></div>
  if (!orgId) return <div className="auth-shell"><div><h1>Select the PNV organization</h1><p>An active organization is required for access.</p><OrganizationList hidePersonal afterSelectOrganizationUrl="/" /></div></div>
  return <AppProvider><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/calculator" element={<CalculatorPage />} />
    <Route path="/freight/air" element={<AdminOnly><AirFreightPage /></AdminOnly>} />
    <Route path="/freight/sea" element={<AdminOnly><SeaFreightPage /></AdminOnly>} />
    <Route path="/proposal/:id?" element={<ProposalPage />} />
    <Route path="/history" element={<QuoteHistoryPage />} />
    <Route path="/settings" element={<AdminOnly><SettingsPage /></AdminOnly>} />
    <Route path="/team" element={<AdminOnly><TeamPage /></AdminOnly>} />
  </Routes></AppProvider>
}

function AuthBoundary() {
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded) return <div className="auth-shell"><div className="spinner" /></div>
  return isSignedIn ? <OrganizationGate /> : <div className="auth-shell"><SignIn routing="hash" /></div>
}

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/share/:token" element={<PublicSharePage />} />
    <Route path="*" element={<AuthBoundary />} />
  </Routes></BrowserRouter>
}
