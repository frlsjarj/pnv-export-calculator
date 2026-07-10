import { useState } from 'react'
import { Plus, Trash2, Trophy, Ship } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { compareFreightOptions } from '../engine/freight'
import { formatINR } from '../engine/calculator'

const EMPTY_OPTION = {
  provider: '', route: '', quantityKg: '', freightRate: '',
  tspCharges: 0, unloadingCharges: 0, otherCharges: 0, cgCharges: 0, gstOnFreightPercent: 18
}

export default function FreightPage() {
  const { templates, addToast } = useApp()
  const [options, setOptions] = useState([{ ...EMPTY_OPTION, id: 1 }])

  const addOption = () => {
    setOptions(prev => [...prev, { ...EMPTY_OPTION, id: Date.now() }])
  }

  const removeOption = (id) => {
    if (options.length <= 1) return
    setOptions(prev => prev.filter(o => o.id !== id))
  }

  const updateOption = (id, field, value) => {
    setOptions(prev => prev.map(o => o.id === id ? { ...o, [field]: value } : o))
  }

  const compared = compareFreightOptions(
    options.filter(o => o.provider && o.quantityKg > 0).map(o => ({
      ...o,
      quantityKg: Number(o.quantityKg) || 0,
      freightRate: Number(o.freightRate) || 0,
      tspCharges: Number(o.tspCharges) || 0,
      unloadingCharges: Number(o.unloadingCharges) || 0,
      otherCharges: Number(o.otherCharges) || 0,
      cgCharges: Number(o.cgCharges) || 0,
      gstOnFreightPercent: Number(o.gstOnFreightPercent) || 0
    }))
  )

  return (
    <Layout title="Freight Comparison" subtitle="Compare shipping options to find the best rate">
      <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
        <div className="card-header">
          <h2 className="card-title"><Ship size={20} style={{ marginRight: 8, verticalAlign: 'middle' }} />Freight Options</h2>
          <button className="btn btn-primary btn-sm" onClick={addOption}><Plus size={14} /> Add Option</button>
        </div>

        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Route</th>
                <th>Qty (Kg)</th>
                <th>Rate/Kg (₹)</th>
                <th>TSP</th>
                <th>Unloading</th>
                <th>Other</th>
                <th>CG</th>
                <th>GST%</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {options.map(opt => (
                <tr key={opt.id}>
                  <td>
                    <select className="form-select" value={opt.provider} onChange={e => updateOption(opt.id, 'provider', e.target.value)} style={{ minWidth: 130 }}>
                      <option value="">Select</option>
                      {(templates?.freightProviders || []).map(fp => (
                        <option key={fp.id} value={fp.name}>{fp.name} ({fp.type})</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select className="form-select" value={opt.route} onChange={e => updateOption(opt.id, 'route', e.target.value)} style={{ minWidth: 150 }}>
                      <option value="">Select</option>
                      {(templates?.routes || []).map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td><input type="number" className="form-input" value={opt.quantityKg} onChange={e => updateOption(opt.id, 'quantityKg', e.target.value)} style={{ width: 90 }} min="0" /></td>
                  <td><input type="number" className="form-input" value={opt.freightRate} onChange={e => updateOption(opt.id, 'freightRate', e.target.value)} style={{ width: 90 }} min="0" step="0.5" /></td>
                  <td><input type="number" className="form-input" value={opt.tspCharges} onChange={e => updateOption(opt.id, 'tspCharges', e.target.value)} style={{ width: 80 }} min="0" /></td>
                  <td><input type="number" className="form-input" value={opt.unloadingCharges} onChange={e => updateOption(opt.id, 'unloadingCharges', e.target.value)} style={{ width: 80 }} min="0" /></td>
                  <td><input type="number" className="form-input" value={opt.otherCharges} onChange={e => updateOption(opt.id, 'otherCharges', e.target.value)} style={{ width: 80 }} min="0" /></td>
                  <td><input type="number" className="form-input" value={opt.cgCharges} onChange={e => updateOption(opt.id, 'cgCharges', e.target.value)} style={{ width: 80 }} min="0" /></td>
                  <td><input type="number" className="form-input" value={opt.gstOnFreightPercent} onChange={e => updateOption(opt.id, 'gstOnFreightPercent', e.target.value)} style={{ width: 70 }} min="0" /></td>
                  <td>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => removeOption(opt.id)} disabled={options.length <= 1}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button className="freight-add-btn" onClick={addOption} style={{ marginTop: 'var(--space-md)' }}>
          <Plus size={16} /> Add Another Freight Option
        </button>
      </div>

      {/* Results */}
      {compared.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Trophy size={20} style={{ marginRight: 8, verticalAlign: 'middle', color: 'var(--muted-gold)' }} />Comparison Results</h2>
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Provider</th>
                  <th>Route</th>
                  <th>Freight Cost</th>
                  <th>Other Charges</th>
                  <th>GST</th>
                  <th>Total w/ GST</th>
                  <th>Cost/Kg</th>
                  <th>Other/Kg</th>
                </tr>
              </thead>
              <tbody>
                {compared.map((opt, i) => (
                  <tr key={i} className={opt.isBest ? 'freight-best' : ''}>
                    <td>{opt.isBest && <span className="badge badge-green"><Trophy size={10} /> Best</span>}</td>
                    <td style={{ fontWeight: 600 }}>{opt.provider}</td>
                    <td>{opt.route || '—'}</td>
                    <td>{formatINR(opt.freightCost)}</td>
                    <td>{formatINR(opt.totalOtherCharges)}</td>
                    <td>{formatINR(opt.gstOnFreight)}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(opt.totalWithGST)}</td>
                    <td style={{ fontWeight: 700, color: opt.isBest ? 'var(--success)' : 'var(--soft-black)' }}>
                      {formatINR(opt.costPerKg)}
                    </td>
                    <td>{formatINR(opt.otherChargesPerKg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  )
}
