import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FileText, Download, Copy, Link2, RefreshCw, MessageSquare, Mail, Award, FileCheck, Unlink } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { generateAssumptionNotes, explainCalculation } from '../services/ai'
import { copyToClipboard } from '../services/pdf'
import type { QuoteRecord } from '../services/apiClient'

type Tone = 'formal' | 'premium' | 'whatsapp' | 'email'
interface ProposalRecord { id: string; text: string; source: 'template' | 'ai'; isAI: boolean; tone: Tone }
interface ActiveShare { id: string; token: string; expiresAt: string }

const TONES = [
  { key: 'formal', label: 'Formal', icon: FileCheck },
  { key: 'premium', label: 'Premium Trade', icon: Award },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { key: 'email', label: 'Email', icon: Mail }
]

export default function ProposalPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { id } = useParams()
  const { addToast, api } = useApp()

  const initialQuote = (location.state as { quote?: QuoteRecord } | null)?.quote || null
  const [quote, setQuote] = useState<QuoteRecord | null>(initialQuote)
  const [tone, setTone] = useState<Tone>('formal')
  const [proposal, setProposal] = useState<ProposalRecord | null>(null)
  const [shareLink, setShareLink] = useState<ActiveShare | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [showExplainer, setShowExplainer] = useState(false)

  useEffect(() => {
    if (!quote && id) api.getQuote(id).then(setQuote).catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Quote could not be loaded', 'error'))
  }, [addToast, api, id, quote])

  if (!quote) {
    return (
      <Layout title="Proposal Generator" subtitle="Generate professional export proposals">
        <div className="empty-state">
          <div className="empty-state-icon"><FileText size={48} /></div>
          <div className="empty-state-title">No Quote Selected</div>
          <div className="empty-state-text">Create a quote first, then generate a proposal from the summary step.</div>
          <button className="btn btn-primary" onClick={() => navigate('/calculator')}>Create New Quote</button>
        </div>
      </Layout>
    )
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const result = await api.generateProposal(quote.id, tone, true)
      setProposal({ ...result, tone, isAI: result.source === 'ai' } as ProposalRecord)
      addToast('Proposal generated!', 'success')
    } catch {
      addToast('Failed to generate proposal', 'error')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = async () => {
    if (!proposal?.text) return
    await copyToClipboard(proposal.text)
    addToast('Copied to clipboard!', 'success')
  }

  const handlePDF = async () => {
    try {
      await api.downloadQuotePdf(quote.id, `${quote.quoteNumber}.pdf`)
      addToast('PDF downloaded!', 'success')
    } catch (err) {
      addToast('PDF generation failed: ' + (err instanceof Error ? err.message : 'Unknown error'), 'error')
    }
  }

  const handleShareLink = async () => {
    try {
      const share = await api.createShareLink(proposal?.id ? { proposalId: proposal.id, expiresInDays: 7 } : { quoteId: quote.id, expiresInDays: 7 })
      setShareLink(share)
      await copyToClipboard(`${window.location.origin}/share/${share.token}`)
      addToast('7-day share link copied!', 'success')
    } catch (error) { addToast(error instanceof Error ? error.message : 'Share link could not be created', 'error') }
  }

  const handleRevokeShare = async () => {
    if (!shareLink) return
    try { await api.revokeShareLink(shareLink.id); setShareLink(null); addToast('Share link revoked', 'success') }
    catch (error) { addToast(error instanceof Error ? error.message : 'Share link could not be revoked', 'error') }
  }

  const assumptions = generateAssumptionNotes(quote.inputs || {})
  const explanation = showExplainer ? explainCalculation(quote.results) : ''

  return (
    <Layout title="Proposal Generator" subtitle={`Quote: ${quote.quoteNumber || 'N/A'}`}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-xl)' }}>
        {/* Left: Controls */}
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
            <div className="card-header">
              <h3 className="card-title">Tone & Style</h3>
            </div>
            <div className="tone-selector">
              {TONES.map(t => {
                const Icon = t.icon
                return (
                  <button key={t.key} className={`tone-btn ${tone === t.key ? 'active' : ''}`} onClick={() => setTone(t.key as Tone)}>
                    <Icon size={14} style={{ marginRight: 4 }} /> {t.label}
                  </button>
                )
              })}
            </div>
            <button className="btn btn-primary btn-lg" onClick={handleGenerate} disabled={isGenerating} style={{ width: '100%' }}>
              {isGenerating ? <><div className="spinner" /> Generating...</> : <><RefreshCw size={16} /> Generate Proposal</>}
            </button>
          </div>

          {/* Actions */}
          {proposal && (
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="card-header">
                <h3 className="card-title">Export Options</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                <button className="btn btn-secondary" onClick={handlePDF}><Download size={16} /> Download PDF</button>
                <button className="btn btn-secondary" onClick={handleCopy}><Copy size={16} /> Copy to Clipboard</button>
                <button className="btn btn-secondary" onClick={handleShareLink}><Link2 size={16} /> Copy Shareable Link</button>
                {shareLink && <button className="btn btn-danger" onClick={handleRevokeShare}><Unlink size={16} /> Revoke Share Link</button>}
              </div>
            </div>
          )}

          {/* Explainer */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Calculation Explainer</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowExplainer(!showExplainer)}>
                {showExplainer ? 'Hide' : 'Show'}
              </button>
            </div>
            {showExplainer && (
              <div className="proposal-preview" style={{ fontSize: 'var(--text-sm)', fontFamily: 'var(--font-primary)', whiteSpace: 'pre-wrap' }}>
                {explanation}
              </div>
            )}
          </div>
        </div>

        {/* Right: Preview */}
        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Proposal Preview</h3>
              {proposal && <span className="badge badge-green">{proposal.isAI ? 'AI Generated' : 'Template'}</span>}
            </div>
            {proposal ? (
              <div className="proposal-preview">{proposal.text}</div>
            ) : (
              <div className="empty-state" style={{ padding: 'var(--space-2xl)' }}>
                <div className="empty-state-icon"><FileText size={40} /></div>
                <div className="empty-state-title">Select a tone and generate</div>
                <div className="empty-state-text">Your proposal will appear here</div>
              </div>
            )}
          </div>

          {/* Assumption Notes */}
          {assumptions.length > 0 && (
            <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
              <div className="summary-section-title">Assumption Notes</div>
              <ul style={{ paddingLeft: 20, margin: 0 }}>
                {assumptions.map((note, i) => (
                  <li key={i} style={{ fontSize: 'var(--text-sm)', color: 'var(--soft-black-light)', padding: '4px 0', lineHeight: 1.6 }}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
