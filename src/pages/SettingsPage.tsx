import { useState } from 'react'
import { Save, RotateCcw, Plus, Trash2 } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import type { Settings } from '../contracts'

const DEFAULT_SETTINGS: Settings = { defaultGSTPercent: 5, defaultMarginPercent: 15, defaultExchangeRate: 83, defaultInterestRate: 12, defaultCreditDays: 0, defaultRodtepPercent: 0.5, defaultDrawbackPercent: 0, defaultFreightGSTPercent: 18, companyName: 'PureNest Ventures', companyAddress: '', companyContact: '', lastExchangeRateUpdate: null }

export default function SettingsPage() {
  const { settings, templates, updateSettings, updateTemplates, addToast } = useApp()
  const [localSettings, setLocalSettings] = useState<Settings>(settings || DEFAULT_SETTINGS)
  const [activeTab, setActiveTab] = useState('general')

  const handleSave = async () => {
    try { await updateSettings(localSettings); addToast('Settings saved!', 'success') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Settings could not be saved', 'error') }
  }

  const handleReset = () => {
    const defaults = DEFAULT_SETTINGS
    setLocalSettings(defaults)
    updateSettings(defaults).then(() => addToast('Settings reset to defaults', 'info')).catch(error => addToast(error.message, 'error'))
  }

  const updateField = (field: keyof Settings, value: Settings[keyof Settings]) => {
    setLocalSettings(prev => ({ ...prev, [field]: value }))
  }

  // Template management helpers
  const addProduct = async () => {
    const name = prompt('Enter product name:')
    if (!name) return
    const grade = prompt('Default grade:') || ''
    const newProducts = [...(templates?.products || []), { id: String(Date.now()), name, defaultGrade: grade, defaultOrigin: 'India' }]
    try { await updateTemplates({ products: newProducts }); addToast(`Added product: ${name}`, 'success') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Product could not be added', 'error') }
  }

  const removeProduct = async (id: string) => {
    const newProducts = (templates?.products || []).filter(p => p.id !== id)
    try { await updateTemplates({ products: newProducts }); addToast('Product removed', 'info') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Product could not be removed', 'error') }
  }

  const addRoute = async () => {
    const route = prompt('Enter route (e.g., "Mundra - Dubai"):')
    if (!route) return
    const newRoutes = [...(templates?.routes || []), route]
    try { await updateTemplates({ routes: newRoutes }); addToast(`Added route: ${route}`, 'success') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Route could not be added', 'error') }
  }

  const removeRoute = async (route: string) => {
    const newRoutes = (templates?.routes || []).filter(r => r !== route)
    try { await updateTemplates({ routes: newRoutes }); addToast('Route removed', 'info') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Route could not be removed', 'error') }
  }

  const tabs = [
    { key: 'general', label: 'General' },
    { key: 'defaults', label: 'Default Values' },
    { key: 'products', label: 'Products' },
    { key: 'routes', label: 'Routes & Ports' }
  ]

  return (
    <Layout title="Settings" subtitle="Configure defaults, templates, and preferences">
      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 'var(--space-xl)' }}>
        {/* Tabs */}
        <div className="card" style={{ padding: 'var(--space-sm)', height: 'fit-content' }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              className={`btn ${activeTab === tab.key ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab(tab.key)}
              style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 2 }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="card">
          {activeTab === 'general' && (
            <>
              <div className="summary-section-title">Company Information</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input type="text" className="form-input" value={localSettings.companyName || ''} onChange={e => updateField('companyName', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Company Address</label>
                <textarea className="form-textarea" value={localSettings.companyAddress || ''} onChange={e => updateField('companyAddress', e.target.value)} rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Information</label>
                <input type="text" className="form-input" value={localSettings.companyContact || ''} onChange={e => updateField('companyContact', e.target.value)} placeholder="Phone, email, website" />
              </div>
            </>
          )}

          {activeTab === 'defaults' && (
            <>
              <div className="summary-section-title">Default Calculation Values</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Default Procurement GST (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultGSTPercent} onChange={e => updateField('defaultGSTPercent', parseFloat(e.target.value) || 0)} min="0" step="0.5" />
                </div>
                <div className="form-group">
                  <label className="form-label">Default Profit Margin (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultMarginPercent} onChange={e => updateField('defaultMarginPercent', parseFloat(e.target.value) || 0)} min="0" step="0.5" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Default Exchange Rate (INR/USD)</label>
                  <input type="number" className="form-input" value={localSettings.defaultExchangeRate} onChange={e => updateField('defaultExchangeRate', parseFloat(e.target.value) || 0)} min="0" step="0.5" />
                </div>
                <div className="form-group">
                  <label className="form-label">Default Interest Rate (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultInterestRate} onChange={e => updateField('defaultInterestRate', parseFloat(e.target.value) || 0)} min="0" step="0.5" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Default Credit Period (Days)</label>
                  <input type="number" className="form-input" value={localSettings.defaultCreditDays} onChange={e => updateField('defaultCreditDays', parseInt(e.target.value) || 0)} min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Default RoDTEP (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultRodtepPercent} onChange={e => updateField('defaultRodtepPercent', parseFloat(e.target.value) || 0)} min="0" step="0.1" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Default Drawback (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultDrawbackPercent} onChange={e => updateField('defaultDrawbackPercent', parseFloat(e.target.value) || 0)} min="0" step="0.1" />
                </div>
                <div className="form-group">
                  <label className="form-label">Freight GST (%)</label>
                  <input type="number" className="form-input" value={localSettings.defaultFreightGSTPercent} onChange={e => updateField('defaultFreightGSTPercent', parseFloat(e.target.value) || 0)} min="0" step="0.5" />
                </div>
              </div>
            </>
          )}

          {activeTab === 'products' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
                <div className="summary-section-title" style={{ marginBottom: 0 }}>Product Templates</div>
                <button className="btn btn-primary btn-sm" onClick={addProduct}><Plus size={14} /> Add Product</button>
              </div>
              <div className="table-container" style={{ border: 'none' }}>
                <table className="data-table">
                  <thead><tr><th>Product</th><th>Grade</th><th>Origin</th><th></th></tr></thead>
                  <tbody>
                    {(templates?.products || []).map(p => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                        <td>{p.defaultGrade}</td>
                        <td>{p.defaultOrigin}</td>
                        <td><button className="btn btn-ghost btn-icon btn-sm" onClick={() => removeProduct(p.id)}><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'routes' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
                <div className="summary-section-title" style={{ marginBottom: 0 }}>Routes</div>
                <button className="btn btn-primary btn-sm" onClick={addRoute}><Plus size={14} /> Add Route</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                {(templates?.routes || []).map(r => (
                  <span key={r} className="badge badge-gray" style={{ padding: '6px 12px', fontSize: 'var(--text-sm)', cursor: 'pointer' }} onClick={() => removeRoute(r)}>
                    {r} <Trash2 size={10} style={{ marginLeft: 4 }} />
                  </span>
                ))}
              </div>
              <div className="summary-section-title" style={{ marginTop: 'var(--space-xl)' }}>Ports</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                {(templates?.ports || []).map(p => (
                  <span key={p} className="badge badge-blue" style={{ padding: '6px 12px', fontSize: 'var(--text-sm)' }}>{p}</span>
                ))}
              </div>
            </>
          )}

          {/* Save/Reset Buttons */}
          <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-xl)', paddingTop: 'var(--space-lg)', borderTop: '1px solid var(--warm-ivory-dark)' }}>
            <button className="btn btn-primary" onClick={handleSave}><Save size={16} /> Save Settings</button>
            <button className="btn btn-ghost" onClick={handleReset}><RotateCcw size={16} /> Reset to Defaults</button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
