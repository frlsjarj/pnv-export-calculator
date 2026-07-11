import { AlertTriangle, TrendingUp } from 'lucide-react'
import { formatINR, formatUSD } from '../../engine/calculator'
import { validateCalculatorInputs } from '../../engine/validation'
import { useApp } from '../../context/AppContext'
import type { PricingSummaryProps } from '../../ui-types'

export default function PricingSummaryStep({ data, results }: PricingSummaryProps) {
  const { settings } = useApp()

  if (!results) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon"><TrendingUp size={48} /></div>
        <div className="empty-state-title">No Pricing Data</div>
        <div className="empty-state-text">Complete the previous steps to see your pricing summary.</div>
      </div>
    )
  }

  const validation = validateCalculatorInputs(data || {}, settings || {})

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Pricing Summary</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>
        Complete pricing breakdown for {data?.productName || 'your product'}
      </p>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="kpi-card">
          <div className="kpi-value">{formatINR(results.fobPrice)}</div>
          <div className="kpi-label">FOB Price</div>
          <div className="kpi-sub">{formatUSD(results.fobUSD)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value gold">{formatUSD(results.fobPerKgUSD)}</div>
          <div className="kpi-label">FOB per Kg</div>
          <div className="kpi-sub">{formatINR(results.fobPerKg)}</div>
        </div>
        <div className="kpi-card highlight">
          <div className="kpi-value">{formatINR(results.cifPrice)}</div>
          <div className="kpi-label">CIF Price</div>
          <div className="kpi-sub">{formatUSD(results.cifUSD)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value gold">{formatUSD(results.cifPerKgUSD)}</div>
          <div className="kpi-label">CIF per Kg</div>
          <div className="kpi-sub">{formatINR(results.cifPerKg)}</div>
        </div>
      </div>

      {/* Detail Grid */}
      <div className="summary-grid">
        {/* Cost Breakdown */}
        <div className="card">
          <div className="summary-section-title">Cost Breakdown</div>
          <div className="summary-row">
            <span className="summary-row-label">Base Price / Kg</span>
            <span className="summary-row-value">{formatINR(data?.pricePerKg || 0)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Buffer / Kg</span>
            <span className="summary-row-value">{formatINR(data?.bufferPerKg || 0)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Base + Buffer / Kg</span>
            <span className="summary-row-value">{formatINR(results.basePrice)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">GST Amount / Kg ({data?.gstPercent || 0}%)</span>
            <span className="summary-row-value">{formatINR(results.gstAmount)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Price with GST / Kg</span>
            <span className="summary-row-value">{formatINR(results.basePriceWithGST)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Procurement Total ({data?.quantityKg || 0} Kg)</span>
            <span className="summary-row-value">{formatINR(results.procurementCost)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Packaging & Charges</span>
            <span className="summary-row-value">{formatINR(results.packagingCharges?.total)}</span>
          </div>
          <div className="summary-row" style={{ background: 'rgba(27,67,50,0.04)', margin: '4px -16px', padding: '12px 16px', borderRadius: 'var(--radius-md)' }}>
            <span className="summary-row-label" style={{ fontWeight: 600, color: 'var(--soft-black)' }}>Landed Cost</span>
            <span className="summary-row-value summary-total">{formatINR(results.landedCost)}</span>
          </div>
        </div>

        {/* Profit Analysis */}
        <div className="card">
          <div className="summary-section-title">Profit Analysis</div>
          <div className="summary-row">
            <span className="summary-row-label">Gross Profit ({results.profitMarginPercent || 0}%)</span>
            <span className="summary-row-value positive">{formatINR(results.profitAmount)}</span>
          </div>
          {results.interestCost > 0 && (
            <div className="summary-row">
              <span className="summary-row-label">Interest Cost ({data?.creditDays}d)</span>
              <span className="summary-row-value negative">-{formatINR(results.interestCost)}</span>
            </div>
          )}
          <div className="summary-row">
            <span className="summary-row-label">Profit After Interest</span>
            <span className="summary-row-value">{formatINR(results.profitAfterInterest)}</span>
          </div>
          {results.benefits?.rodtepAmount > 0 && (
            <div className="summary-row">
              <span className="summary-row-label">RoDTEP Benefit</span>
              <span className="summary-row-value positive">+{formatINR(results.benefits.rodtepAmount)}</span>
            </div>
          )}
          {results.benefits?.drawbackAmount > 0 && (
            <div className="summary-row">
              <span className="summary-row-label">Drawback Benefit</span>
              <span className="summary-row-value positive">+{formatINR(results.benefits.drawbackAmount)}</span>
            </div>
          )}
          {results.benefits?.gstRecovery > 0 && (
            <div className="summary-row">
              <span className="summary-row-label">Eligible Input GST Recovery</span>
              <span className="summary-row-value positive">+{formatINR(results.benefits.gstRecovery)}</span>
            </div>
          )}
          {results.benefits?.totalBenefits > 0 && (
            <div className="summary-row">
              <span className="summary-row-label">Total Benefits</span>
              <span className="summary-row-value positive">+{formatINR(results.benefits.totalBenefits)}</span>
            </div>
          )}
          <div className="summary-row" style={{ background: 'rgba(39,174,96,0.06)', margin: '4px -16px', padding: '12px 16px', borderRadius: 'var(--radius-md)' }}>
            <span className="summary-row-label" style={{ fontWeight: 600, color: 'var(--soft-black)' }}>
              <TrendingUp size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />Net Profit
            </span>
            <span className="summary-row-value summary-total positive">{formatINR(results.netProfit)}</span>
          </div>
          <div className="summary-row" style={{ borderBottom: 'none' }}>
            <span className="summary-row-label" style={{ fontWeight: 600 }}>Net Margin</span>
            <span className="summary-row-value" style={{ color: results.netMarginPercent >= 10 ? 'var(--success)' : results.netMarginPercent >= 5 ? 'var(--warning)' : 'var(--error)', fontWeight: 700, fontSize: 'var(--text-lg)' }}>
              {results.netMarginPercent}%
            </span>
          </div>
        </div>

        {/* Logistics */}
        <div className="card">
          <div className="summary-section-title">Logistics & Terms</div>
          <div className="summary-row">
            <span className="summary-row-label">Route</span>
            <span className="summary-row-value">{data?.route || 'Not specified'}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Destination</span>
            <span className="summary-row-value">{data?.destination || 'Not specified'}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Port of Dispatch</span>
            <span className="summary-row-value">{data?.portOfDispatch || 'Not specified'}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Freight Cost</span>
            <span className="summary-row-value">{formatINR(results.freightCost)}</span>
          </div>
          {data?.freightOption && (
            <div className="summary-row">
              <span className="summary-row-label">Selected Freight Option</span>
              <span className="summary-row-value">{data.freightOption.provider || 'Custom'}{data.freightOption.route ? ` · ${data.freightOption.route}` : ''}</span>
            </div>
          )}
          {data?.freightOption && (
            <div className="summary-row">
              <span className="summary-row-label">GST-inclusive Logistics Charges</span>
              <span className="summary-row-value">{formatINR(data.freightOption.logisticsChargesWithGST)}</span>
            </div>
          )}
          <div className="summary-row">
            <span className="summary-row-label">Insurance Cost</span>
            <span className="summary-row-value">{formatINR(results.insuranceCost)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Payment Terms</span>
            <span className="summary-row-value">{data?.paymentTerms || 'Not specified'}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Delivery Terms</span>
            <span className="summary-row-value">{data?.deliveryTerms || 'Not specified'}</span>
          </div>
          <div className="summary-row" style={{ borderBottom: 'none' }}>
            <span className="summary-row-label">Exchange Rate</span>
            <span className="summary-row-value">₹{results.exchangeRate} / USD</span>
          </div>
        </div>

        {/* Packaging Detail */}
        <div className="card">
          <div className="summary-section-title">Packaging & Charges Detail</div>
          <div className="summary-row">
            <span className="summary-row-label">Packaging, Labour & Handling</span>
            <span className="summary-row-value">{formatINR(results.packagingCharges?.packagingLaborHandling)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Local Transport</span>
            <span className="summary-row-value">{formatINR(results.packagingCharges?.localTransport)}</span>
          </div>
          <div className="summary-row">
            <span className="summary-row-label">Port Handling, CHA & Documentation</span>
            <span className="summary-row-value">{formatINR(results.packagingCharges?.portHandling)}</span>
          </div>
          <div className="summary-row" style={{ borderBottom: 'none', background: 'rgba(27,67,50,0.04)', margin: '4px -16px', padding: '12px 16px', borderRadius: 'var(--radius-md)' }}>
            <span className="summary-row-label" style={{ fontWeight: 600 }}>Total</span>
            <span className="summary-row-value summary-total">{formatINR(results.packagingCharges?.total)}</span>
          </div>
        </div>
      </div>

      {/* Validation Warnings */}
      {(validation.warnings.length > 0 || validation.errors.length > 0) && (
        <div className="card" style={{ marginTop: 'var(--space-lg)', borderColor: 'var(--warning)' }}>
          <div className="summary-section-title" style={{ color: 'var(--warning)', borderBottomColor: 'var(--warning)' }}>
            <AlertTriangle size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Warnings & Notices
          </div>
          {validation.errors.map((err, i) => (
            <div key={`e-${i}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '8px 0', fontSize: 'var(--text-sm)', color: 'var(--error)' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{err.message}</span>
            </div>
          ))}
          {validation.warnings.map((warn, i) => (
            <div key={`w-${i}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '8px 0', fontSize: 'var(--text-sm)', color: warn.severity === 'warning' ? 'var(--warning)' : 'var(--info)' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{warn.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
