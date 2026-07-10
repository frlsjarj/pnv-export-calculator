import { useApp } from '../../context/AppContext'
import { calcBasePrice, calcWithGST, calcProcurementCost, calcPackagingCharges, calcLandedCost, calcProfitAmount, calcFOBPrice, calcExportBenefits, formatINR } from '../../engine/calculator'

export default function ExportBenefitsStep({ data, onChange, errors }) {
  const { settings } = useApp()

  // Compute estimated FOB for preview
  const basePrice = calcBasePrice(data.pricePerKg || 0, data.bufferPerKg || 0)
  const basePriceWithGST = calcWithGST(basePrice, data.gstPercent || 0)
  const procurement = calcProcurementCost(basePriceWithGST, data.quantityKg || 0)
  const totalCharges = calcPackagingCharges({
    packagingCost: data.packagingCost || 0, laborCost: data.laborCost || 0,
    localTransport: data.localTransport || 0, portHandling: data.portHandling || 0,
    chaCharges: data.chaCharges || 0, documentation: data.documentation || 0
  })
  const landed = calcLandedCost(procurement, totalCharges)
  const profit = calcProfitAmount(landed, data.profitMarginPercent || 0)
  const fob = calcFOBPrice(landed, profit)

  const benefits = calcExportBenefits({
    fobPrice: fob,
    rodtepPercent: data.rodtepPercent || 0,
    drawbackPercent: data.drawbackPercent || 0,
    gstCashback: data.gstCashback || 0
  })

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Export Benefits</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Add applicable export incentives and benefits</p>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">RoDTEP Benefit</label>
          <div className="input-group">
            <input
              type="number"
              className="form-input"
              value={data.rodtepPercent ?? (settings?.defaultRodtepPercent || '')}
              onChange={e => onChange('rodtepPercent', parseFloat(e.target.value) || 0)}
              placeholder="0.5"
              min="0"
              max="10"
              step="0.1"
              style={{ paddingRight: '36px' }}
            />
            <span className="input-suffix">%</span>
          </div>
          <span className="form-hint">Remission of Duties and Taxes on Exported Products</span>
        </div>

        <div className="form-group">
          <label className="form-label">Duty Drawback</label>
          <div className="input-group">
            <input
              type="number"
              className="form-input"
              value={data.drawbackPercent || ''}
              onChange={e => onChange('drawbackPercent', parseFloat(e.target.value) || 0)}
              placeholder="0"
              min="0"
              max="20"
              step="0.1"
              style={{ paddingRight: '36px' }}
            />
            <span className="input-suffix">%</span>
          </div>
          <span className="form-hint">Percentage of FOB value</span>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">GST Cashback / Refund</label>
          <div className="input-group">
            <span className="input-prefix">₹</span>
            <input
              type="number"
              className="form-input"
              value={data.gstCashback || ''}
              onChange={e => onChange('gstCashback', parseFloat(e.target.value) || 0)}
              placeholder="0"
              min="0"
              style={{ paddingLeft: '32px' }}
            />
          </div>
          <span className="form-hint">Total GST refund amount (absolute value in ₹)</span>
        </div>
      </div>

      {fob > 0 && (
        <div className="summary-highlight" style={{ marginTop: 'var(--space-lg)' }}>
          <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--deep-green)', fontWeight: 600, marginBottom: '12px' }}>Estimated Benefits (based on FOB: {formatINR(fob)})</div>
          <div className="calc-live-row">
            <span className="calc-live-label">RoDTEP ({data.rodtepPercent || 0}%)</span>
            <span className="calc-live-value" style={{ color: 'var(--success)' }}>+{formatINR(benefits.rodtepAmount)}</span>
          </div>
          <div className="calc-live-row">
            <span className="calc-live-label">Drawback ({data.drawbackPercent || 0}%)</span>
            <span className="calc-live-value" style={{ color: 'var(--success)' }}>+{formatINR(benefits.drawbackAmount)}</span>
          </div>
          <div className="calc-live-row">
            <span className="calc-live-label">GST Cashback</span>
            <span className="calc-live-value" style={{ color: 'var(--success)' }}>+{formatINR(benefits.gstCashback)}</span>
          </div>
          <div className="calc-live-row" style={{ borderBottom: 'none', paddingTop: '12px', borderTop: '2px solid var(--warm-ivory-dark)', marginTop: '4px' }}>
            <span className="calc-live-label" style={{ fontWeight: 600 }}>Total Benefits</span>
            <span className="calc-live-value highlight">{formatINR(benefits.totalBenefits)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
