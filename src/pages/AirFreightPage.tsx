import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import type { UiFreightRate } from '../context/AppContext'
import { AIR_FREIGHT_DEFAULTS } from '../engine/airFreightDefaults'
import type { FreightRateInput } from '../contracts'

const createAirlineRate = (): UiFreightRate => ({
  id: `new-${crypto.randomUUID()}`, airline: '', route: '', freightRate: 0, version: 0,
  provider: '', gstPercent: 18,
  ...AIR_FREIGHT_DEFAULTS
})

export default function AirFreightPage() {
  const { templates, settings, loadReferenceData, addToast, api } = useApp()
  const [rates, setRates] = useState<UiFreightRate[]>([])
  const [deletedIds, setDeletedIds] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => setRates(templates?.airFreightRates || []), [templates?.airFreightRates])

  const updateRate = (id: string, field: string, value: string | number) => setRates(prev => prev.map(rate => rate.id === id ? { ...rate, [field]: value } : rate))

  const removeRate = (rate: UiFreightRate) => {
    if (!rate.id.startsWith('new-')) setDeletedIds(prev => [...prev, rate.id])
    setRates(prev => prev.filter(item => item.id !== rate.id))
  }

  const saveRates = async () => {
    setIsSaving(true)
    try {
      await Promise.all(deletedIds.map(id => api.deleteFreightRate(id)))
      for (const rate of rates) {
        const value: FreightRateInput = {
          mode: 'air', provider: (rate.airline || '').trim(), route: rate.route.trim(), baseRate: Number(rate.freightRate || 0),
          rateUnit: 'per_kg', gstPercent: Number(settings?.defaultFreightGSTPercent ?? 18), active: true,
          charges: {
            tspChargePerKg: Number(rate.tspChargePerKg || 0), unloadingChargePerKg: Number(rate.unloadingChargePerKg || 0), cg: Number(rate.cg || 0),
            awbFee: Number(rate.awbFee || 0), pcaFee: Number(rate.pcaFee || 0), amsFee: Number(rate.amsFee || 0), plantQuarantineFee: Number(rate.plantQuarantineFee || 0),
            healthCertificateFee: Number(rate.healthCertificateFee || 0), handlingCharges: Number(rate.handlingCharges || 0), sampleTestingFee: Number(rate.sampleTestingFee || 0)
          }
        }
        if (!value.provider) throw new Error('Every airline needs a name')
        if (rate.id.startsWith('new-')) await api.createFreightRate(value)
        else await api.updateFreightRate(rate.id, value, rate.version)
      }
      setDeletedIds([])
      await loadReferenceData()
      addToast('Air freight rates saved', 'success')
    } catch (error) { addToast(error instanceof Error ? error.message : 'Air freight rates could not be saved', 'error') }
    finally { setIsSaving(false) }
  }

  const chargeFields = [
    ['awbFee', 'AWB Fee'], ['pcaFee', 'PCA Fee'], ['amsFee', 'AMS'], ['plantQuarantineFee', 'Plant Quarantine'],
    ['healthCertificateFee', 'Health Certificate'], ['handlingCharges', 'Handling Charges'], ['sampleTestingFee', 'Sample Testing']
  ]

  return (
    <Layout title="Air Freight" subtitle="Maintain airline rates and Air shipping charges">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)' }}>
        <p style={{ margin: 0, color: 'var(--soft-black-lighter)' }}>New entries start with the Air freight default charges. Adjust any value for the specific airline before saving.</p>
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexShrink: 0 }}><button className="btn btn-secondary" onClick={() => setRates(prev => [...prev, createAirlineRate()])}><Plus size={16} /> Add Airline</button><button className="btn btn-primary" onClick={saveRates} disabled={isSaving}><Save size={16} /> {isSaving ? 'Saving…' : 'Save Rates'}</button></div>
      </div>

      {rates.length === 0 ? <div className="empty-state"><div className="empty-state-title">No airline rates</div><div className="empty-state-text">Add airline entries to start maintaining Air freight rates.</div></div> : rates.map((rate, index) => (
        <div className="card" key={rate.id} style={{ marginBottom: 'var(--space-lg)' }}>
          <div className="card-header"><h2 className="card-title">Airline Rate {index + 1}</h2><button className="btn btn-ghost btn-sm" onClick={() => removeRate(rate)}><Trash2 size={14} /> Remove</button></div>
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
