import { useState, useMemo, useCallback, type ComponentType } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Save, FileText } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import ProductDetailsStep from '../components/Calculator/ProductDetailsStep'
import ProcurementStep from '../components/Calculator/ProcurementStep'
import PackagingChargesStep from '../components/Calculator/PackagingChargesStep'
import FreightInsuranceStep from '../components/Calculator/FreightInsuranceStep'
import MarginFinanceStep from '../components/Calculator/MarginFinanceStep'
import ExportBenefitsStep from '../components/Calculator/ExportBenefitsStep'
import PricingSummaryStep from '../components/Calculator/PricingSummaryStep'
import { useApp } from '../context/AppContext'
import { generateFullPricing, formatINR, formatUSD } from '../engine/calculator'
import { quoteInputsSchema, type Settings } from '../contracts'
import type { QuoteRecord } from '../services/apiClient'
import type { ExchangeRate } from '../context/AppContext'
import type { FormData, FormErrors } from '../ui-types'

const STEPS = [
  { key: 'product', label: 'Product', component: ProductDetailsStep },
  { key: 'procurement', label: 'Procurement', component: ProcurementStep },
  { key: 'packaging', label: 'Packaging', component: PackagingChargesStep },
  { key: 'freight', label: 'Freight', component: FreightInsuranceStep },
  { key: 'margin', label: 'Margin', component: MarginFinanceStep },
  { key: 'benefits', label: 'Benefits', component: ExportBenefitsStep },
  { key: 'summary', label: 'Summary', component: PricingSummaryStep }
]

const getInitialData = (settings: Settings | null, exchangeRate: ExchangeRate | null): FormData => ({
  productName: '', grade: '', origin: 'India', quantityKg: '', grossWeightKg: '', packagingType: '',
  pricePerKg: '', bufferPerKg: '', gstPercent: settings?.defaultGSTPercent || 5,
  exchangeRate: exchangeRate?.rate || settings?.defaultExchangeRate || 83,
  profitMarginPercent: settings?.defaultMarginPercent || 15,
  packagingLaborHandling: 0, localTransport: 0, portHandling: 0,
  freightCost: 0, insuranceCost: 0, route: '', destination: '', portOfDispatch: '',
  freightMode: 'air', freightItemId: '', freightOption: null,
  creditDays: settings?.defaultCreditDays || 0, annualInterestRate: settings?.defaultInterestRate || 12,
  paymentTerms: '', deliveryTerms: '',
  rodtepPercent: settings?.defaultRodtepPercent || 0.5, drawbackPercent: settings?.defaultDrawbackPercent || 0,
  eligibleGSTCharges: []
})

export default function CalculatorPage() {
  const { settings, exchangeRate, addToast, refreshQuotes, saveQuote } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const editQuote = (location.state as { quote?: QuoteRecord } | null)?.quote || null
  const isEditMode = !!editQuote

  const [currentStep, setCurrentStep] = useState(0)
  const [formData, setFormData] = useState<FormData>(() => {
    if (editQuote?.inputs) {
      return { ...getInitialData(settings, exchangeRate), ...editQuote.inputs }
    }
    return getInitialData(settings, exchangeRate)
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSaving, setIsSaving] = useState(false)

  const handleChange = useCallback((field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setErrors(prev => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }, [])

  const results = useMemo(() => {
    const numericData: Record<string, any> = {}
    for (const [key, val] of Object.entries(formData)) {
      numericData[key] = typeof val === 'string' && !isNaN(Number(val)) && val !== '' ? Number(val) : val
    }
    return generateFullPricing(numericData)
  }, [formData])
  const step3Total = (results.packagingCharges?.packagingLaborHandling || 0) + (results.packagingCharges?.localTransport || 0)
  const step4Total = (results.packagingCharges?.portHandling || 0) + (results.freightCost || 0) + (results.insuranceCost || 0)

  const validateStep = (step: number) => {
    const newErrors: FormErrors = {}
    if (step === 0) {
      if (!formData.productName?.trim()) newErrors.productName = 'Required'
      if (!formData.quantityKg || Number(formData.quantityKg) <= 0) newErrors.quantityKg = 'Must be > 0'
    } else if (step === 1) {
      if (!formData.pricePerKg || Number(formData.pricePerKg) <= 0) newErrors.pricePerKg = 'Required'
      if (!formData.exchangeRate || Number(formData.exchangeRate) <= 0) newErrors.exchangeRate = 'Required'
    } else if (step === 3 && formData.freightItemId && (!formData.grossWeightKg || Number(formData.grossWeightKg) <= 0)) {
      newErrors.grossWeightKg = 'Gross weight is required for a selected freight option'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const goNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1))
    }
  }

  const goPrev = () => setCurrentStep(prev => Math.max(prev - 1, 0))

  const handleSave = async (status: QuoteRecord['status'] = 'draft') => {
    setIsSaving(true)
    try {
      const numericInputs = quoteInputsSchema.parse(Object.fromEntries(Object.entries(formData).map(([key, value]) => [key, typeof value === 'string' && value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value])))
      const saved = await saveQuote(numericInputs, status, editQuote)
      await refreshQuotes()
      addToast(`Quote ${saved.quoteNumber} ${isEditMode ? 'updated' : 'saved'}!`, 'success')
      if (status === 'draft') {
        navigate(`/proposal/${saved.id || ''}`, { state: { quote: saved } })
      } else {
        navigate('/history')
      }
    } catch (err) {
      addToast('Failed to save quote: ' + (err instanceof Error ? err.message : 'Unknown error'), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const StepComponent: ComponentType<any> = STEPS[currentStep].component
  const isLastStep = currentStep === STEPS.length - 1

  return (
    <Layout title={isEditMode ? `Edit Quote: ${editQuote.quoteNumber}` : 'New Export Quote'} subtitle={isEditMode ? 'Modify and recalculate this quote' : 'Calculate FOB, CIF pricing and generate proposals'}>
      {/* Stepper */}
      <div className="stepper">
        {STEPS.map((step, i) => (
          <div key={step.key} className="stepper-step" onClick={() => { if (i < currentStep) setCurrentStep(i) }}>
            {i < STEPS.length - 1 && (
              <div className={`stepper-connector ${i < currentStep ? 'completed' : ''}`} />
            )}
            <div className={`stepper-circle ${i === currentStep ? 'active' : i < currentStep ? 'completed' : ''}`}>
              {i < currentStep ? <Check size={16} /> : i + 1}
            </div>
            <span className={`stepper-label ${i === currentStep ? 'active' : i < currentStep ? 'completed' : ''}`}>
              {step.label}
            </span>
          </div>
        ))}
      </div>

      <div className="calc-layout">
        {/* Main Form Area */}
        <div className="calc-main">
          <div className="card">
            {isLastStep ? (
              <StepComponent data={formData} results={results} />
            ) : (
              <StepComponent data={formData} onChange={handleChange} errors={errors} />
            )}

            {/* Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-xl)', paddingTop: 'var(--space-lg)', borderTop: '1px solid var(--warm-ivory-dark)' }}>
              <button className="btn btn-ghost" onClick={goPrev} disabled={currentStep === 0}>
                <ChevronLeft size={16} /> Previous
              </button>
              <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                {isLastStep ? (
                  <>
                    <button className="btn btn-secondary" onClick={() => handleSave('draft')} disabled={isSaving}>
                      <Save size={16} /> {isSaving ? 'Saving...' : isEditMode ? 'Update & Generate Proposal' : 'Save & Generate Proposal'}
                    </button>
                    <button className="btn btn-primary" onClick={() => handleSave('sent')} disabled={isSaving}>
                      <FileText size={16} /> {isEditMode ? 'Update as Sent' : 'Save as Sent'}
                    </button>
                  </>
                ) : (
                  <button className="btn btn-primary" onClick={goNext}>
                    Next <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Sidebar */}
        <div className="calc-sidebar">
          <div className="card">
            <div style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-gold-dark)', fontWeight: 600, marginBottom: 'var(--space-md)' }}>
              Live Pricing Preview
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label">Product</span>
              <span className="calc-live-value">{formData.productName || '—'}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label">Quantity</span>
              <span className="calc-live-value">{formData.quantityKg ? `${formData.quantityKg} Kg` : '—'}</span>
            </div>
            <div style={{ height: 1, background: 'var(--warm-ivory-dark)', margin: '12px 0' }} />
            <div className="calc-live-row">
              <span className="calc-live-label" title="GST-inclusive base price (base price + buffer) × quantity" style={{ cursor: 'help' }}>Procurement</span>
              <span className="calc-live-value">{formatINR(results.procurementCost)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="Packaging, labour & handling + local transport" style={{ cursor: 'help' }}>Packaging & Transport</span>
              <span className="calc-live-value">{formatINR(step3Total)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="Freight + insurance + auto-calculated port charges" style={{ cursor: 'help' }}>Freight</span>
              <span className="calc-live-value">{formatINR(step4Total)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="Procurement + packaging, transport and port charges" style={{ cursor: 'help' }}>Landed Cost</span>
              <span className="calc-live-value">{formatINR(results.landedCost)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="Landed cost × profit margin percentage" style={{ cursor: 'help' }}>Gross Profit</span>
              <span className="calc-live-value" style={{ color: 'var(--success)' }}>{formatINR(results.profitAmount)}</span>
            </div>
            <div style={{ height: 1, background: 'var(--warm-ivory-dark)', margin: '12px 0' }} />
            <div className="calc-live-row">
              <span className="calc-live-label" title="Landed cost + gross profit, converted to USD" style={{ cursor: 'help' }}>FOB</span>
              <span className="calc-live-value highlight">{formatUSD(results.fobUSD)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="FOB ÷ quantity, converted to USD" style={{ cursor: 'help' }}>FOB/Kg</span>
              <span className="calc-live-value">{formatUSD(results.fobPerKgUSD)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="FOB + freight + insurance, converted to USD" style={{ cursor: 'help' }}>CIF</span>
              <span className="calc-live-value highlight">{formatUSD(results.cifUSD)}</span>
            </div>
            <div className="calc-live-row">
              <span className="calc-live-label" title="CIF ÷ quantity, converted to USD" style={{ cursor: 'help' }}>CIF/Kg</span>
              <span className="calc-live-value">{formatUSD(results.cifPerKgUSD)}</span>
            </div>
            <div style={{ height: 1, background: 'var(--warm-ivory-dark)', margin: '12px 0' }} />
            <div className="calc-live-row">
              <span className="calc-live-label" title="Gross profit − interest cost + export benefits" style={{ cursor: 'help' }}>Net Profit</span>
              <span className="calc-live-value" style={{ color: 'var(--success)' }}>{formatINR(results.netProfit)}</span>
            </div>
            <div className="calc-live-row" style={{ borderBottom: 'none' }}>
              <span className="calc-live-label" title="Net profit ÷ CIF × 100" style={{ cursor: 'help' }}>Net Margin</span>
              <span className="calc-live-value" style={{ color: results.netMarginPercent >= 10 ? 'var(--success)' : 'var(--warning)' }}>
                {results.netMarginPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
