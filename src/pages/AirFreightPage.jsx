import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { AIR_FREIGHT_DEFAULTS } from '../engine/airFreightDefaults'

const createAirlineRate = () => ({
  id: crypto.randomUUID(), airline: '', route: '', freightRate: 0,
  ...AIR_FREIGHT_DEFAULTS
})

export default function AirFreightPage() {
  const { templates, updateTemplates, addToast } = useApp()
  const [rates, setRates] = useState([])

  useEffect(() => setRates(templates?.airFreightRates || []), [templates?.airFreightRates])

  const updateRate = (id, field, value) => setRates(prev => prev.map(rate => rate.id === id ? { ...rate, [field]: value } : rate))

  const saveRates = () => {
    updateTemplates({ airFreightRates: rates })
    addToast('Air freight rates saved', 'success')
  }

  const chargeFields = [
    ['awbFee', 'AWB Fee'], ['pcaFee', 'PCA Fee'], ['amsFee', 'AMS'], ['plantQuarantineFee', 'Plant Quarantine'],
    ['healthCertificateFee', 'Health Certificate'], ['handlingCharges', 'Handling Charges'], ['sampleTestingFee', 'Sample Testing']
  ]

  return (
    <Layout title="Air Freight" subtitle="Maintain airline rates and Air shipping charges">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)' }}>
        <p style={{ margin: 0, color: 'var(--soft-black-lighter)' }}>New entries start with the Air freight default charges. Adjust any value for the specific airline before saving.</p>
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexShrink: 0 }}><button className="btn btn-secondary" onClick={() => setRates(prev => [...prev, createAirlineRate()])}><Plus size={16} /> Add Airline</button><button className="btn btn-primary" onClick={saveRates}><Save size={16} /> Save Rates</button></div>
      </div>

      {rates.length === 0 ? <div className="empty-state"><div className="empty-state-title">No airline rates</div><div className="empty-state-text">Add airline entries to start maintaining Air freight rates.</div></div> : rates.map((rate, index) => (
        <div className="card" key={rate.id} style={{ marginBottom: 'var(--space-lg)' }}>
          <div className="card-header"><h2 className="card-title">Airline Rate {index + 1}</h2><button className="btn btn-ghost btn-sm" onClick={() => setRates(prev => prev.filter(item => item.id !== rate.id))}><Trash2 size={14} /> Remove</button></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Airline</label><input className="form-input" value={rate.airline} onChange={e => updateRate(rate.id, 'airline', e.target.value)} placeholder="e.g. Emirates SkyCargo" /></div>
            <div className="form-group"><label className="form-label">Route</label><input className="form-input" value={rate.route} onChange={e => updateRate(rate.id, 'route', e.target.value)} placeholder="e.g. COK → DXB" /></div>
            <div className="form-group"><label className="form-label">Freight Rate / Kg (₹)</label><input type="number" className="form-input" value={rate.freightRate || ''} onChange={e => updateRate(rate.id, 'freightRate', parseFloat(e.target.value) || 0)} min="0" step="0.01" /></div>
          </div>
          <div className="form-row">
            {[['tspChargePerKg', 'TSP / Kg'], ['unloadingChargePerKg', 'Unloading / Kg'], ['cg', 'CG']].map(([field, label]) => <div className="form-group" key={field}><label className="form-label">{label}</label><input type="number" className="form-input" value={rate[field] || ''} onChange={e => updateRate(rate.id, field, parseFloat(e.target.value) || 0)} min="0" step="0.01" /></div>)}
          </div>
          <div className="summary-section-title" style={{ marginTop: 'var(--space-md)' }}>Port Handling, CHA & Documentation</div>
          <div className="form-row">
            {chargeFields.map(([field, label]) => <div className="form-group" key={field}><label className="form-label">{label} (₹)</label><input type="number" className="form-input" value={rate[field] || ''} onChange={e => updateRate(rate.id, field, parseFloat(e.target.value) || 0)} min="0" step="0.01" /></div>)}
          </div>
        </div>
      ))}
    </Layout>
  )
}
