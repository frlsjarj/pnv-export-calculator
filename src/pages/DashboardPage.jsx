import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusCircle, FileText, TrendingUp, Clock, ArrowRight } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { formatINR, formatUSD } from '../engine/calculator'

const STATUS_MAP = {
  draft: { label: 'Draft', badge: 'badge-gold', dot: 'draft' },
  sent: { label: 'Sent', badge: 'badge-blue', dot: 'sent' },
  approved: { label: 'Approved', badge: 'badge-green', dot: 'approved' },
  rejected: { label: 'Rejected', badge: 'badge-red', dot: 'rejected' },
  revised: { label: 'Revised', badge: 'badge-gold', dot: 'revised' }
}

export default function DashboardPage() {
  const { quotes, exchangeRate, isLoading } = useApp()
  const navigate = useNavigate()

  const recentQuotes = quotes.slice(0, 5)
  const totalQuotes = quotes.length
  const draftCount = quotes.filter(q => q.status === 'draft').length
  const avgMargin = quotes.length > 0
    ? (quotes.reduce((sum, q) => sum + (q.results?.netMarginPercent || 0), 0) / quotes.length).toFixed(1)
    : 0

  if (isLoading) {
    return (
      <Layout title="Dashboard" subtitle="PNV Export Pricing Calculator">
        <div className="page-loader"><div className="spinner-lg" /><span style={{ color: 'var(--soft-black-lighter)' }}>Loading...</span></div>
      </Layout>
    )
  }

  return (
    <Layout title="Dashboard" subtitle="PNV Export Pricing Calculator">
      {/* Quick Stats */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="kpi-card card-hover" onClick={() => navigate('/calculator')} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(27,67,50,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PlusCircle size={24} color="var(--deep-green)" />
            </div>
          </div>
          <div className="kpi-label" style={{ fontWeight: 600, color: 'var(--deep-green)' }}>Create New Quote</div>
          <div className="kpi-sub">Start a new export pricing calculation</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{totalQuotes}</div>
          <div className="kpi-label">Total Quotes</div>
          <div className="kpi-sub">{draftCount} draft{draftCount !== 1 ? 's' : ''}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value gold">{avgMargin}%</div>
          <div className="kpi-label">Avg. Net Margin</div>
          <div className="kpi-sub">Across all quotes</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value" style={{ fontSize: 'var(--text-2xl)' }}>
            ₹{exchangeRate?.rate || '—'}
          </div>
          <div className="kpi-label">USD/INR Rate</div>
          <div className="kpi-sub">{exchangeRate?.source === 'fallback' ? 'Fallback rate' : 'Live rate'}</div>
        </div>
      </div>

      {/* Recent Quotes */}
      <div className="card" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="card-header">
          <h2 className="card-title">Recent Quotes</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/history')}>View All <ArrowRight size={14} /></button>
        </div>
        {recentQuotes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FileText size={48} /></div>
            <div className="empty-state-title">No quotes yet</div>
            <div className="empty-state-text">Create your first export quote to get started.</div>
            <button className="btn btn-primary" onClick={() => navigate('/calculator')}>
              <PlusCircle size={16} /> Create New Quote
            </button>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Quote #</th>
                  <th>Product</th>
                  <th>FOB/Kg</th>
                  <th>CIF/Kg</th>
                  <th>Margin</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentQuotes.map(q => {
                  const status = STATUS_MAP[q.status] || STATUS_MAP.draft
                  return (
                    <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/calculator', { state: { quote: q } })}>
                      <td style={{ fontWeight: 600, color: 'var(--deep-green)' }}>{q.quoteNumber}</td>
                      <td>{q.inputs?.productName || 'N/A'}</td>
                      <td>{formatUSD(q.results?.fobPerKgUSD)}</td>
                      <td>{formatUSD(q.results?.cifPerKgUSD)}</td>
                      <td>
                        <span style={{ color: (q.results?.netMarginPercent || 0) >= 10 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                          {q.results?.netMarginPercent || 0}%
                        </span>
                      </td>
                      <td><span className={`badge ${status.badge}`}>{status.label}</span></td>
                      <td style={{ color: 'var(--soft-black-lighter)', fontSize: 'var(--text-xs)' }}>
                        {new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--space-md)' }}>
        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => navigate('/freight')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'rgba(201,168,76,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={20} color="var(--muted-gold-dark)" />
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Freight Comparison</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--soft-black-lighter)' }}>Compare shipping options</div>
            </div>
          </div>
        </div>
        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => navigate('/settings')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'rgba(27,67,50,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} color="var(--deep-green)" />
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Settings</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--soft-black-lighter)' }}>Default rates & templates</div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
