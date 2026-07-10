import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, FileText, Eye, Search, Filter, Pencil } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { deleteQuote } from '../services/storage'
import { formatUSD } from '../engine/calculator'

const STATUS_MAP = {
  draft: { label: 'Draft', badge: 'badge-gold', dot: 'draft' },
  sent: { label: 'Sent', badge: 'badge-blue', dot: 'sent' },
  approved: { label: 'Approved', badge: 'badge-green', dot: 'approved' },
  rejected: { label: 'Rejected', badge: 'badge-red', dot: 'rejected' },
  revised: { label: 'Revised', badge: 'badge-gold', dot: 'revised' }
}

export default function QuoteHistoryPage() {
  const { quotes, refreshQuotes, addToast } = useApp()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showDeleteModal, setShowDeleteModal] = useState(null)

  const filtered = quotes.filter(q => {
    const matchesSearch = !search ||
      q.quoteNumber?.toLowerCase().includes(search.toLowerCase()) ||
      q.inputs?.productName?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleDelete = async (id) => {
    try {
      await deleteQuote(id)
      await refreshQuotes()
      addToast('Quote deleted', 'success')
      setShowDeleteModal(null)
    } catch {
      addToast('Failed to delete', 'error')
    }
  }

  const handleViewProposal = (quote) => {
    navigate(`/proposal/${quote.id}`, { state: { quote } })
  }

  return (
    <Layout title="Quote History" subtitle="View and manage all saved quotes">
      {/* Filters */}
      <div style={{ display: 'flex', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)', flexWrap: 'wrap' }}>
        <div className="input-group" style={{ flex: 1, minWidth: 200 }}>
          <span className="input-prefix"><Search size={14} /></span>
          <input
            type="text"
            className="form-input"
            placeholder="Search by quote # or product..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
          {['all', 'draft', 'sent', 'approved', 'rejected'].map(s => (
            <button
              key={s}
              className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : STATUS_MAP[s]?.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FileText size={48} /></div>
            <div className="empty-state-title">{search || statusFilter !== 'all' ? 'No matching quotes' : 'No quotes yet'}</div>
            <div className="empty-state-text">{search || statusFilter !== 'all' ? 'Try a different search or filter.' : 'Create your first export quote to get started.'}</div>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Quote #</th>
                  <th>Product</th>
                  <th>Grade</th>
                  <th>Qty (Kg)</th>
                  <th>FOB/Kg</th>
                  <th>CIF/Kg</th>
                  <th>Margin</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(q => {
                  const status = STATUS_MAP[q.status] || STATUS_MAP.draft
                  return (
                    <tr key={q.id}>
                      <td style={{ fontWeight: 600, color: 'var(--deep-green)' }}>{q.quoteNumber}</td>
                      <td>{q.inputs?.productName || 'N/A'}</td>
                      <td>{q.inputs?.grade || '—'}</td>
                      <td>{q.inputs?.quantityKg || 0}</td>
                      <td>{formatUSD(q.results?.fobPerKgUSD)}</td>
                      <td>{formatUSD(q.results?.cifPerKgUSD)}</td>
                      <td>
                        <span style={{ color: (q.results?.netMarginPercent || 0) >= 10 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                          {q.results?.netMarginPercent || 0}%
                        </span>
                      </td>
                      <td><span className={`badge ${status.badge}`}><span className={`status-dot ${status.dot}`} />{status.label}</span></td>
                      <td style={{ fontSize: 'var(--text-xs)', color: 'var(--soft-black-lighter)' }}>
                        {new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-icon btn-sm" title="Edit Quote" onClick={() => navigate('/calculator', { state: { quote: q } })}>
                            <Pencil size={14} />
                          </button>
                          <button className="btn btn-ghost btn-icon btn-sm" title="View Proposal" onClick={() => handleViewProposal(q)}>
                            <Eye size={14} />
                          </button>
                          <button className="btn btn-ghost btn-icon btn-sm" title="Delete" onClick={() => setShowDeleteModal(q.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Delete Quote</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowDeleteModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete this quote? This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDeleteModal(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(showDeleteModal)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
