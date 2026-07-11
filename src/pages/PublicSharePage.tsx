import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

interface SharedQuote {
  quoteNumber: string; company: { name: string } | null
  product: { name: string; grade?: string; quantityKg: number; origin: string }
  pricing: { fobPerKgUSD: number; cifPerKgUSD: number; fobUSD: number; cifUSD: number }
  proposal: { text: string } | null
}

export default function PublicSharePage() {
  const { token } = useParams()
  const [data, setData] = useState<SharedQuote | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch(`/api/public/share/${encodeURIComponent(token || '')}`).then(async response => {
      const body = await response.json()
      if (!response.ok) throw new Error(body?.error?.message || 'This share link is unavailable')
      setData(body.data as SharedQuote)
    }).catch(reason => setError(reason.message))
  }, [token])
  if (error) return <main className="public-quote"><div className="card"><h1>Share link unavailable</h1><p>{error}</p></div></main>
  if (!data) return <main className="public-quote"><div className="spinner" /></main>
  return <main className="public-quote"><div className="card">
    <div className="card-header"><div><h1>{data.company?.name || 'PureNest Ventures'}</h1><p>Export quotation {data.quoteNumber}</p></div><span className="badge badge-green">Read only</span></div>
    <div className="summary-section-title">Product</div>
    <div className="summary-grid"><div><span>Product</span><strong>{data.product?.name}</strong></div><div><span>Grade</span><strong>{data.product?.grade || '—'}</strong></div><div><span>Quantity</span><strong>{data.product?.quantityKg} Kg</strong></div><div><span>Origin</span><strong>{data.product?.origin}</strong></div></div>
    <div className="summary-section-title">Pricing</div>
    <div className="summary-grid"><div><span>FOB / Kg</span><strong>${data.pricing?.fobPerKgUSD}</strong></div><div><span>CIF / Kg</span><strong>${data.pricing?.cifPerKgUSD}</strong></div><div><span>FOB total</span><strong>${data.pricing?.fobUSD}</strong></div><div><span>CIF total</span><strong>${data.pricing?.cifUSD}</strong></div></div>
    {data.proposal?.text && <><div className="summary-section-title">Proposal</div><div className="proposal-preview">{data.proposal.text}</div></>}
  </div></main>
}
