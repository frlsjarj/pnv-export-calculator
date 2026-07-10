import { useNavigate } from 'react-router-dom'
import { Ship } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function FreightInsuranceStep({ data, onChange, errors }) {
  const navigate = useNavigate()
  const { templates } = useApp()

  const routes = templates?.routes || []
  const ports = templates?.ports || []

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Freight & Insurance</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Enter shipping costs and route details</p>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="freightCost">Freight Charges</label>
          <div className="input-group">
            <span className="input-prefix">₹</span>
            <input
              id="freightCost"
              type="number"
              className={`form-input ${errors?.freightCost ? 'form-input-error' : ''}`}
              value={data.freightCost || ''}
              onChange={(e) => onChange('freightCost', parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              min="0"
              step="0.01"
              style={{ paddingLeft: '32px' }}
            />
          </div>
          {errors?.freightCost && <span className="form-error">{errors.freightCost}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="insuranceCost">Insurance Cost</label>
          <div className="input-group">
            <span className="input-prefix">₹</span>
            <input
              id="insuranceCost"
              type="number"
              className={`form-input ${errors?.insuranceCost ? 'form-input-error' : ''}`}
              value={data.insuranceCost || ''}
              onChange={(e) => onChange('insuranceCost', parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              min="0"
              step="0.01"
              style={{ paddingLeft: '32px' }}
            />
          </div>
          {errors?.insuranceCost && <span className="form-error">{errors.insuranceCost}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="route">Route</label>
          <select
            id="route"
            className={`form-select ${errors?.route ? 'form-input-error' : ''}`}
            value={data.route || ''}
            onChange={(e) => onChange('route', e.target.value)}
          >
            <option value="">Select Route</option>
            {routes.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
            <option value="custom">Custom Route</option>
          </select>
          {errors?.route && <span className="form-error">{errors.route}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="destination">Destination</label>
          <input
            id="destination"
            type="text"
            className={`form-input ${errors?.destination ? 'form-input-error' : ''}`}
            value={data.destination || ''}
            onChange={(e) => onChange('destination', e.target.value)}
            placeholder="Enter destination city/country"
          />
          {errors?.destination && <span className="form-error">{errors.destination}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="portOfDispatch">Port of Dispatch</label>
          <select
            id="portOfDispatch"
            className={`form-select ${errors?.portOfDispatch ? 'form-input-error' : ''}`}
            value={data.portOfDispatch || ''}
            onChange={(e) => onChange('portOfDispatch', e.target.value)}
          >
            <option value="">Select Port</option>
            {ports.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {errors?.portOfDispatch && <span className="form-error">{errors.portOfDispatch}</span>}
        </div>

        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/freight')}
          >
            <Ship size={16} />
            Compare Freight Options →
          </button>
        </div>
      </div>
    </div>
  )
}
