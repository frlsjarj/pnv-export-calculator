import { useApp } from '../../context/AppContext'
import { calcLandedCost, calcProcurementCost, calcWithGST, calcBasePrice, calcPackagingCharges, calcProfitAmount, calcInterestCost, calcProfitAfterInterest, formatINR } from '../../engine/calculator'

export default function MarginFinanceStep({ data, onChange, errors }) {
  const { templates } = useApp()

  const basePrice = calcBasePrice(data.pricePerKg || 0, data.bufferPerKg || 0)
  const basePriceWithGST = calcWithGST(basePrice, data.gstPercent || 0)
  const procurement = calcProcurementCost(basePriceWithGST, data.quantityKg || 0)
  const totalCharges = calcPackagingCharges({
    packagingCost: data.packagingCost || 0,
    laborCost: data.laborCost || 0,
    localTransport: data.localTransport || 0,
    portHandling: data.portHandling || 0,
    chaCharges: data.chaCharges || 0,
    documentation: data.documentation || 0
  })
  const landed = calcLandedCost(procurement, totalCharges)
  const profit = calcProfitAmount(landed, data.profitMarginPercent || 0)
  const interest = calcInterestCost(landed + profit + (data.freightCost || 0) + (data.insuranceCost || 0), data.annualInterestRate || 0, data.creditDays || 0)
  const profitAfterInterest = calcProfitAfterInterest(profit, interest)

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Margin & Finance</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Set your profit margin, credit terms, and trade conditions</p>

      <div className="form-group">
        <label className="form-label">Profit Margin (%)</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <input
            type="range"
            min="0"
            max="50"
            step="0.5"
            value={data.profitMarginPercent || 0}
            onChange={e => onChange('profitMarginPercent', parseFloat(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--deep-green)' }}
          />
          <div className="input-group" style={{ width: '100px' }}>
            <input
              type="number"
              className={`form-input ${errors?.profitMarginPercent ? 'form-input-error' : ''}`}
              value={data.profitMarginPercent || ''}
              onChange={e => onChange('profitMarginPercent', parseFloat(e.target.value) || 0)}
              min="0"
              max="100"
              step="0.5"
            />
            <span className="input-suffix">%</span>
          </div>
        </div>
        {errors?.profitMarginPercent && <span className="form-error">{errors.profitMarginPercent}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Credit Period (Days)</label>
          <input
            type="number"
            className="form-input"
            value={data.creditDays || ''}
            onChange={e => onChange('creditDays', parseInt(e.target.value) || 0)}
            placeholder="0"
            min="0"
          />
          <span className="form-hint">Enter 0 if no credit period applies</span>
        </div>

        {(data.creditDays || 0) > 0 && (
          <div className="form-group">
            <label className="form-label">Annual Interest Rate (%)</label>
            <div className="input-group">
              <input
                type="number"
                className="form-input"
                value={data.annualInterestRate || ''}
                onChange={e => onChange('annualInterestRate', parseFloat(e.target.value) || 0)}
                placeholder="12"
                min="0"
                step="0.5"
                style={{ paddingRight: '36px' }}
              />
              <span className="input-suffix">%</span>
            </div>
          </div>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Payment Terms</label>
          <select
            className="form-select"
            value={data.paymentTerms || ''}
            onChange={e => onChange('paymentTerms', e.target.value)}
          >
            <option value="">Select Payment Terms</option>
            {(templates?.paymentTerms || []).map(term => (
              <option key={term} value={term}>{term}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Delivery Terms</label>
          <select
            className="form-select"
            value={data.deliveryTerms || ''}
            onChange={e => onChange('deliveryTerms', e.target.value)}
          >
            <option value="">Select Delivery Terms</option>
            {(templates?.deliveryTerms || []).map(term => (
              <option key={term} value={term}>{term}</option>
            ))}
          </select>
        </div>
      </div>

      {landed > 0 && (
        <div className="summary-highlight" style={{ marginTop: 'var(--space-lg)' }}>
          <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--deep-green)', fontWeight: 600, marginBottom: '12px' }}>Profit Preview</div>
          <div className="calc-live-row">
            <span className="calc-live-label">Landed Cost</span>
            <span className="calc-live-value">{formatINR(landed)}</span>
          </div>
          <div className="calc-live-row">
            <span className="calc-live-label">Gross Profit ({data.profitMarginPercent || 0}%)</span>
            <span className="calc-live-value" style={{ color: 'var(--success)' }}>{formatINR(profit)}</span>
          </div>
          {(data.creditDays || 0) > 0 && (
            <div className="calc-live-row">
              <span className="calc-live-label">Interest Cost ({data.creditDays}d @ {data.annualInterestRate || 0}%)</span>
              <span className="calc-live-value" style={{ color: 'var(--error)' }}>-{formatINR(interest)}</span>
            </div>
          )}
          <div className="calc-live-row" style={{ borderBottom: 'none', paddingTop: '12px', borderTop: '2px solid var(--warm-ivory-dark)', marginTop: '4px' }}>
            <span className="calc-live-label" style={{ fontWeight: 600 }}>Profit After Interest</span>
            <span className="calc-live-value highlight">{formatINR(profitAfterInterest)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
