import { Package } from 'lucide-react'
import { calcPackagingCharges, formatINR } from '../../engine/calculator'

export default function PackagingChargesStep({ data, onChange, errors }) {
  const total = calcPackagingCharges({
    packagingCost: data.packagingCost || 0,
    laborCost: data.laborCost || 0,
    localTransport: data.localTransport || 0,
    portHandling: data.portHandling || 0,
    chaCharges: data.chaCharges || 0,
    documentation: data.documentation || 0
  })

  const fields = [
    { id: 'packagingCost', label: 'Packaging Cost' },
    { id: 'laborCost', label: 'Labor & Handling Cost' },
    { id: 'localTransport', label: 'Local Transport Cost' },
    { id: 'portHandling', label: 'Port Handling Charges' },
    { id: 'chaCharges', label: 'CHA Charges' },
    { id: 'documentation', label: 'Documentation Charges' }
  ]

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Packaging & Charges</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Enter all packaging, handling, and documentation charges</p>

      <div className="form-row">
        {fields.slice(0, 2).map((field) => (
          <div className="form-group" key={field.id}>
            <label className="form-label" htmlFor={field.id}>{field.label}</label>
            <div className="input-group">
              <span className="input-prefix">₹</span>
              <input
                id={field.id}
                type="number"
                className={`form-input ${errors?.[field.id] ? 'form-input-error' : ''}`}
                value={data[field.id] || ''}
                onChange={(e) => onChange(field.id, parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                min="0"
                step="0.01"
                style={{ paddingLeft: '32px' }}
              />
            </div>
            {errors?.[field.id] && <span className="form-error">{errors[field.id]}</span>}
          </div>
        ))}
      </div>

      <div className="form-row">
        {fields.slice(2, 4).map((field) => (
          <div className="form-group" key={field.id}>
            <label className="form-label" htmlFor={field.id}>{field.label}</label>
            <div className="input-group">
              <span className="input-prefix">₹</span>
              <input
                id={field.id}
                type="number"
                className={`form-input ${errors?.[field.id] ? 'form-input-error' : ''}`}
                value={data[field.id] || ''}
                onChange={(e) => onChange(field.id, parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                min="0"
                step="0.01"
                style={{ paddingLeft: '32px' }}
              />
            </div>
            {errors?.[field.id] && <span className="form-error">{errors[field.id]}</span>}
          </div>
        ))}
      </div>

      <div className="form-row">
        {fields.slice(4, 6).map((field) => (
          <div className="form-group" key={field.id}>
            <label className="form-label" htmlFor={field.id}>{field.label}</label>
            <div className="input-group">
              <span className="input-prefix">₹</span>
              <input
                id={field.id}
                type="number"
                className={`form-input ${errors?.[field.id] ? 'form-input-error' : ''}`}
                value={data[field.id] || ''}
                onChange={(e) => onChange(field.id, parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                min="0"
                step="0.01"
                style={{ paddingLeft: '32px' }}
              />
            </div>
            {errors?.[field.id] && <span className="form-error">{errors[field.id]}</span>}
          </div>
        ))}
      </div>

      {/* Total Summary */}
      <div className="summary-highlight" style={{ marginTop: 'var(--space-lg)' }}>
        <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--deep-green)', fontWeight: 600, marginBottom: '12px' }}>Total Packaging & Charges</div>
        {fields.map((field) => (
          <div className="calc-live-row" key={field.id}>
            <span className="calc-live-label">{field.label}</span>
            <span className="calc-live-value">{formatINR(data[field.id] || 0)}</span>
          </div>
        ))}
        <div className="calc-live-row" style={{ borderBottom: 'none', paddingTop: '12px', borderTop: '2px solid var(--warm-ivory-dark)', marginTop: '4px' }}>
          <span className="calc-live-label" style={{ fontWeight: 600 }}>Total</span>
          <span className="calc-live-value highlight">{formatINR(total)}</span>
        </div>
      </div>
    </div>
  )
}
