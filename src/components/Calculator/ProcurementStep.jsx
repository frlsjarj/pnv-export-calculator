import { useState } from 'react'
import { DollarSign, RefreshCw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { fetchExchangeRate } from '../../services/exchangeRate'
import { calcBasePrice, calcGSTAmount, calcWithGST, calcProcurementCost, formatINR } from '../../engine/calculator'

export default function ProcurementStep({ data, onChange, errors }) {
  const { exchangeRate, dispatch, addToast } = useApp()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefreshRate = async () => {
    setIsRefreshing(true)
    try {
      const rateData = await fetchExchangeRate()
      dispatch({ type: 'SET_EXCHANGE_RATE', payload: rateData })
      onChange('exchangeRate', rateData.rate)
      addToast('Exchange rate updated', 'success')
    } catch (e) {
      addToast('Failed to update exchange rate', 'error')
    } finally {
      setIsRefreshing(false)
    }
  }

  const currentRate = data.exchangeRate || exchangeRate?.rate || 0

  // Live calculation preview
  const basePrice = calcBasePrice(data.pricePerKg || 0, data.bufferPerKg || 0)
  const gstAmount = calcGSTAmount(basePrice, data.gstPercent || 0)
  const basePriceWithGST = calcWithGST(basePrice, data.gstPercent || 0)
  const procurement = calcProcurementCost(basePriceWithGST, data.quantityKg || 0)

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Procurement Costs</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Enter the base pricing and GST details</p>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="pricePerKg">Base Price per Kg</label>
          <div className="input-group">
            <span className="input-prefix">₹</span>
            <input
              id="pricePerKg"
              type="number"
              className={`form-input ${errors?.pricePerKg ? 'form-input-error' : ''}`}
              value={data.pricePerKg || ''}
              onChange={(e) => onChange('pricePerKg', parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              min="0"
              step="0.01"
              style={{ paddingLeft: '32px' }}
            />
          </div>
          {errors?.pricePerKg && <span className="form-error">{errors.pricePerKg}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="bufferPerKg">Buffer Amount per Kg</label>
          <div className="input-group">
            <span className="input-prefix">₹</span>
            <input
              id="bufferPerKg"
              type="number"
              className={`form-input ${errors?.bufferPerKg ? 'form-input-error' : ''}`}
              value={data.bufferPerKg || ''}
              onChange={(e) => onChange('bufferPerKg', parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              min="0"
              step="0.01"
              style={{ paddingLeft: '32px' }}
            />
          </div>
          {errors?.bufferPerKg && <span className="form-error">{errors.bufferPerKg}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="gstPercent">GST Percentage</label>
          <div className="input-group">
            <input
              id="gstPercent"
              type="number"
              className={`form-input ${errors?.gstPercent ? 'form-input-error' : ''}`}
              value={data.gstPercent ?? ''}
              onChange={(e) => onChange('gstPercent', parseFloat(e.target.value) || 0)}
              placeholder="5"
              min="0"
              max="100"
              step="0.5"
              style={{ paddingRight: '36px' }}
            />
            <span className="input-suffix">%</span>
          </div>
          {errors?.gstPercent && <span className="form-error">{errors.gstPercent}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="exchangeRate">Exchange Rate (USD/INR)</label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <div className="input-group" style={{ flex: 1 }}>
              <input
                id="exchangeRate"
                type="number"
                className={`form-input ${errors?.exchangeRate ? 'form-input-error' : ''}`}
                value={data.exchangeRate || currentRate || ''}
                onChange={(e) => onChange('exchangeRate', parseFloat(e.target.value) || 0)}
                placeholder="83.00"
                min="0"
                step="0.01"
              />
            </div>
            <button
              className="btn btn-ghost btn-icon"
              onClick={handleRefreshRate}
              disabled={isRefreshing}
              title="Fetch latest rate"
              style={{ marginTop: 0 }}
            >
              <RefreshCw size={16} className={isRefreshing ? 'spin' : ''} />
            </button>
          </div>
          {errors?.exchangeRate && <span className="form-error">{errors.exchangeRate}</span>}
        </div>
      </div>

      {/* Live Preview */}
      <div className="summary-highlight" style={{ marginTop: 'var(--space-lg)' }}>
        <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--deep-green)', fontWeight: 600, marginBottom: '12px' }}>Live Calculation Preview</div>
        <div className="calc-live-row">
          <span className="calc-live-label">Base Price + Buffer</span>
          <span className="calc-live-value">{formatINR(basePrice)}</span>
        </div>
        <div className="calc-live-row">
          <span className="calc-live-label">GST Amount ({data.gstPercent || 0}%)</span>
          <span className="calc-live-value">{formatINR(gstAmount)}</span>
        </div>
        <div className="calc-live-row">
          <span className="calc-live-label">Price with GST</span>
          <span className="calc-live-value">{formatINR(basePriceWithGST)}</span>
        </div>
        <div className="calc-live-row" style={{ borderBottom: 'none', paddingTop: '12px', borderTop: '2px solid var(--warm-ivory-dark)', marginTop: '4px' }}>
          <span className="calc-live-label" style={{ fontWeight: 600 }}>Total Procurement ({data.quantityKg || 0} Kg)</span>
          <span className="calc-live-value highlight">{formatINR(procurement)}</span>
        </div>
      </div>
    </div>
  )
}
