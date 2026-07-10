import { useEffect, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { calcFreightOptionCost } from '../../engine/freight'
import { formatINR } from '../../engine/calculator'
import { AIR_FREIGHT_DEFAULTS } from '../../engine/airFreightDefaults'
import { getTemplates } from '../../services/storage'

export default function FreightInsuranceStep({ data, onChange, errors }) {
  const { templates, settings } = useApp()
  const freightMode = data.freightMode || 'air'
  const persistedTemplates = getTemplates()
  const airFreightRates = templates?.airFreightRates?.length ? templates.airFreightRates : persistedTemplates.airFreightRates
  const seaFreightRates = templates?.seaFreightRates?.length ? templates.seaFreightRates : (persistedTemplates.seaFreightRates || [])
  const savedItems = freightMode === 'sea' ? seaFreightRates : airFreightRates
  const selectedItem = savedItems.find(item => item.id === data.freightItemId)
  const freightOption = useMemo(() => {
    if (selectedItem) {
      return freightMode === 'sea'
        ? { ...selectedItem, transportMode: 'sea', gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 }
        : { ...selectedItem, transportMode: 'air', fixedFreightCharges: selectedItem.cg || 0, gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 }
    }
    return freightMode === 'sea'
      ? { transportMode: 'sea', seaFreightCost: 0, seaLogisticsCharges: 0, gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 }
      : { transportMode: 'air', ...AIR_FREIGHT_DEFAULTS, fixedFreightCharges: AIR_FREIGHT_DEFAULTS.cg, gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 }
  }, [selectedItem, freightMode, settings])
  const freightCalculation = calcFreightOptionCost({ ...freightOption, grossWeightKg: Number(data.grossWeightKg) || 0 })

  useEffect(() => {
    if (data.portHandling !== freightCalculation.logisticsChargesWithGST) onChange('portHandling', freightCalculation.logisticsChargesWithGST)
  }, [freightCalculation.logisticsChargesWithGST, data.portHandling, onChange])

  const selectMode = (mode) => {
    onChange('freightMode', mode)
    onChange('freightItemId', '')
    onChange('freightOption', null)
  }

  const selectFreightItem = (id) => {
    const item = savedItems.find(candidate => candidate.id === id)
    const option = item && (freightMode === 'sea'
      ? { ...item, transportMode: 'sea', gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 }
      : { ...item, transportMode: 'air', fixedFreightCharges: item.cg || 0, gstOnFreightPercent: settings?.defaultFreightGSTPercent ?? 18 })
    onChange('freightItemId', id)
    onChange('freightOption', option || null)
    if (item) onChange('route', item.route || '')
  }

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Freight & Insurance</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Select a saved freight item to attach its rates and charges to this quote.</p>

      <div className="form-row">
        <div className="form-group"><label className="form-label">Freight Mode</label><select className="form-select" value={freightMode} onChange={e => selectMode(e.target.value)}><option value="air">Air</option><option value="sea">Sea</option></select></div>
        <div className="form-group"><label className="form-label">Saved Freight Item</label><select className="form-select" value={data.freightItemId || ''} onChange={e => selectFreightItem(e.target.value)}><option value="">Use default charges only</option>{savedItems.map(item => <option key={item.id} value={item.id}>{item.airline || item.provider || 'Unnamed'}{item.route ? ` — ${item.route}` : ''}</option>)}</select>{freightMode === 'sea' && savedItems.length === 0 && <span className="form-hint">No Sea freight items yet.</span>}</div>
      </div>

      <div className="form-row">
        <div className="form-group"><label className="form-label" htmlFor="grossWeightKg">Gross Weight (Kg)</label><input id="grossWeightKg" type="number" className={`form-input ${errors?.grossWeightKg ? 'form-input-error' : ''}`} value={data.grossWeightKg || ''} onChange={e => onChange('grossWeightKg', parseFloat(e.target.value) || 0)} min="0" />{errors?.grossWeightKg && <span className="form-error">{errors.grossWeightKg}</span>}</div>
        <div className="form-group"><label className="form-label" htmlFor="insuranceCost">Insurance Cost</label><div className="input-group"><span className="input-prefix">₹</span><input id="insuranceCost" type="number" className="form-input" value={data.insuranceCost || ''} onChange={e => onChange('insuranceCost', parseFloat(e.target.value) || 0)} min="0" step="0.01" style={{ paddingLeft: 32 }} /></div></div>
      </div>

      <div className="summary-highlight" style={{ marginTop: 'var(--space-md)' }}>
        <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--deep-green)', fontWeight: 600, marginBottom: 8 }}>Calculated from selected freight item</div>
        <div className="calc-live-row"><span className="calc-live-label">Freight incl. GST</span><span className="calc-live-value">{formatINR(freightCalculation.freightWithGST)}</span></div>
        <div className="calc-live-row" style={{ borderBottom: 'none' }}><span className="calc-live-label">Port Handling, CHA & Documentation</span><span className="calc-live-value highlight">{formatINR(freightCalculation.logisticsChargesWithGST)}</span></div>
      </div>

      <div className="form-row" style={{ marginTop: 'var(--space-lg)' }}>
        <div className="form-group"><label className="form-label">Destination</label><input className="form-input" value={data.destination || ''} onChange={e => onChange('destination', e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Port of Dispatch</label><select className="form-select" value={data.portOfDispatch || ''} onChange={e => onChange('portOfDispatch', e.target.value)}><option value="">Select port</option>{(templates?.ports || []).map(port => <option key={port} value={port}>{port}</option>)}</select></div>
      </div>
    </div>
  )
}
