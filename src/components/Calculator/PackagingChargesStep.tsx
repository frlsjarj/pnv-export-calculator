import { calcPackagingCharges, formatINR } from '../../engine/calculator'
import type { CalculatorStepProps } from '../../ui-types'

export default function PackagingChargesStep({ data, onChange, errors = {} }: CalculatorStepProps) {
  const total = calcPackagingCharges({
    packagingLaborHandling: data.packagingLaborHandling || 0,
    localTransport: data.localTransport || 0
  })

  const fields = [
    { id: 'packagingLaborHandling', label: 'Packaging, Labour & Handling' },
    { id: 'localTransport', label: 'Local Transport Cost' }
  ]

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Packaging & Charges</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Enter packaging and local transport charges. Port Handling, CHA & Documentation is calculated automatically in Step 4.</p>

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
