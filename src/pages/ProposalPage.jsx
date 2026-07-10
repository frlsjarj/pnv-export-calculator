import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { FileText, Download, Copy, Link2, RefreshCw, MessageSquare, Mail, Award, FileCheck } from 'lucide-react'
import Layout from '../components/Layout/Layout'
import { useApp } from '../context/AppContext'
import { generateProposal, generateAssumptionNotes, explainCalculation } from '../services/ai'
import { generatePDF, copyToClipboard, generateShareableLink } from '../services/pdf'
import { saveProposal } from '../services/storage'

const TONES = [
  { key: 'formal', label: 'Formal', icon: FileCheck },
  { key: 'premium', label: 'Premium Trade', icon: Award },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { key: 'email', label: 'Email', icon: Mail }
]

export default function ProposalPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { addToast } = useApp()

  const quote = location.state?.quote
  const [tone, setTone] = useState('formal')
  const [proposal, setProposal] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [showExplainer, setShowExplainer] = useState(false)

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
      const result = await generateProposal({ inputs: quote.inputs, results: quote.results, quoteNumber: quote.quoteNumber }, tone)
      setProposal(result)

      await saveProposal({
        quoteId: quote.id,
        quoteNumber: quote.quoteNumber,
        text: result.text,
        tone,
        isAI: result.isAI
      })
      addToast('Proposal generated!', 'success')
    } catch (err) {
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
      await generatePDF({ inputs: quote.inputs, results: quote.results, quoteNumber: quote.quoteNumber }, proposal?.text)
      addToast('PDF downloaded!', 'success')
    } catch (err) {
      addToast('PDF generation failed: ' + err.message, 'error')
    }
  }

  const handleShareLink = () => {
    const link = generateShareableLink({ inputs: quote.inputs, results: quote.results, quoteNumber: quote.quoteNumber })
    if (link) {
      copyToClipboard(link)
      addToast('Shareable link copied!', 'success')
    }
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
                  <button key={t.key} className={`tone-btn ${tone === t.key ? 'active' : ''}`} onClick={() => setTone(t.key)}>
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
