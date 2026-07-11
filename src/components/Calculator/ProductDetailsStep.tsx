import { useApp } from '../../context/AppContext'
import type { CalculatorStepProps } from '../../ui-types'

export default function ProductDetailsStep({ data, onChange, errors = {} }: CalculatorStepProps) {
  const { templates } = useApp()

  const products = templates?.products || []
  const grades = templates?.grades || []
  const packaging = templates?.packaging || []

  const handleProductSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    onChange('productName', value)

    const matchedProduct = products.find(
      (p) => p.name?.toLowerCase() === value.toLowerCase()
    )
    if (matchedProduct) {
      if (matchedProduct.defaultGrade) onChange('grade', matchedProduct.defaultGrade)
      if (matchedProduct.defaultOrigin) onChange('origin', matchedProduct.defaultOrigin)
    }
  }

  return (
    <div>
      <h3 style={{ margin: '0 0 4px', fontSize: 'var(--text-lg)', fontWeight: 600 }}>Product Details</h3>
      <p style={{ margin: '0 0 24px', fontSize: 'var(--text-sm)', color: 'var(--soft-black-lighter)' }}>Enter the product information for this export quote</p>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="productName">Product Name</label>
          <input
            id="productName"
            type="text"
            list="product-list"
            className={`form-input ${errors?.productName ? 'form-input-error' : ''}`}
            value={data.productName || ''}
            onChange={handleProductSelect}
            placeholder="Enter or select product name"
          />
          <datalist id="product-list">
            {products.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
          {errors?.productName && <span className="form-error">{errors.productName}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="grade">Grade</label>
          <select
            id="grade"
            className={`form-select ${errors?.grade ? 'form-input-error' : ''}`}
            value={data.grade || ''}
            onChange={(e) => onChange('grade', e.target.value)}
          >
            <option value="">Select Grade</option>
            {grades.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          {errors?.grade && <span className="form-error">{errors.grade}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="origin">Origin</label>
          <input
            id="origin"
            type="text"
            className={`form-input ${errors?.origin ? 'form-input-error' : ''}`}
            value={data.origin || 'India'}
            onChange={(e) => onChange('origin', e.target.value)}
            placeholder="Country of origin"
          />
          {errors?.origin && <span className="form-error">{errors.origin}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="packagingType">Packaging Type</label>
          <select
            id="packagingType"
            className={`form-select ${errors?.packagingType ? 'form-input-error' : ''}`}
            value={data.packagingType || ''}
            onChange={(e) => onChange('packagingType', e.target.value)}
          >
            <option value="">Select Packaging</option>
            {packaging.map((p) => (
              <option key={p.id} value={p.name}>{p.name} (₹{p.cost})</option>
            ))}
          </select>
          {errors?.packagingType && <span className="form-error">{errors.packagingType}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="quantityKg">Quantity (Kg)</label>
          <input
            id="quantityKg"
            type="number"
            className={`form-input ${errors?.quantityKg ? 'form-input-error' : ''}`}
            value={data.quantityKg || ''}
            onChange={(e) => onChange('quantityKg', parseFloat(e.target.value) || 0)}
            placeholder="Enter quantity in Kg"
            min="0"
          />
          {errors?.quantityKg && <span className="form-error">{errors.quantityKg}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="grossWeightKg">Gross Weight (Kg)</label>
          <input
            id="grossWeightKg"
            type="number"
            className={`form-input ${errors?.grossWeightKg ? 'form-input-error' : ''}`}
            value={data.grossWeightKg || ''}
            onChange={(e) => onChange('grossWeightKg', parseFloat(e.target.value) || 0)}
            placeholder="Enter gross weight in Kg"
            min="0"
          />
          {errors?.grossWeightKg && <span className="form-error">{errors.grossWeightKg}</span>}
        </div>
      </div>
    </div>
  )
}
