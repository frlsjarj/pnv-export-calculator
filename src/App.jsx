import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import DashboardPage from './pages/DashboardPage'
import CalculatorPage from './pages/CalculatorPage'
import AirFreightPage from './pages/AirFreightPage'
import SeaFreightPage from './pages/SeaFreightPage'
import ProposalPage from './pages/ProposalPage'
import QuoteHistoryPage from './pages/QuoteHistoryPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/freight/air" element={<AirFreightPage />} />
          <Route path="/freight/sea" element={<SeaFreightPage />} />
          <Route path="/proposal/:id?" element={<ProposalPage />} />
          <Route path="/history" element={<QuoteHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
