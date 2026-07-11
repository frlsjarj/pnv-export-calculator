import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, PlusCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { UserButton } from '@clerk/react'

export default function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const { exchangeRate, refreshExchangeRate, addToast } = useApp()
  const navigate = useNavigate()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefreshRate = async () => {
    setIsRefreshing(true)
    try {
      await refreshExchangeRate()
      addToast('Exchange rate updated successfully', 'success')
    } catch {
      addToast('Failed to update exchange rate', 'error')
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className="header">
      <div className="header-left">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      <div className="header-right">
        <div className="exchange-rate-badge">
          <span>USD/INR: </span>
          <strong>{exchangeRate?.rate ? exchangeRate.rate.toFixed(2) : '—'}</strong>
          <button
            className="btn-icon"
            onClick={handleRefreshRate}
            disabled={isRefreshing}
            title="Refresh exchange rate"
          >
            <RefreshCw size={16} className={isRefreshing ? 'spin' : ''} />
          </button>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/calculator')}>
          <PlusCircle size={18} />
          New Quote
        </button>
        <UserButton />
      </div>
    </div>
  )
}
