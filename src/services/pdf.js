import html2pdf from 'html2pdf.js'

export const generatePDF = async (quoteData, proposalText) => {
  const { inputs = {}, results = {}, quoteNumber = '' } = quoteData
  const date = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })

  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; color: #2C2C2C; max-width: 700px; margin: 0 auto;">
      <div style="background: #1B4332; color: white; padding: 24px 32px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h1 style="margin: 0; font-size: 22px; font-weight: 700;">PureNest Ventures</h1>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.8;">Export Trade Specialists</p>
        </div>
        <div style="text-align: right;">
          <p style="margin: 0; font-size: 11px; opacity: 0.7;">Export Quotation</p>
          <p style="margin: 4px 0 0; font-size: 14px; font-weight: 600; color: #C9A84C;">${quoteNumber}</p>
        </div>
      </div>
      <div style="background: #FAF3E0; padding: 12px 32px; font-size: 12px; color: #4A4A4A; border-bottom: 1px solid #F0E6CC;">Date: ${date}</div>
      <div style="padding: 24px 32px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px; margin-top: 0;">Product Details</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px 0; color: #6B6B6B; width: 40%;">Product</td><td style="padding: 8px 0; font-weight: 500;">${inputs.productName || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Grade</td><td style="padding: 8px 0; font-weight: 500;">${inputs.grade || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Origin</td><td style="padding: 8px 0; font-weight: 500;">${inputs.origin || 'India'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Quantity</td><td style="padding: 8px 0; font-weight: 500;">${inputs.quantityKg || 0} Kg</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Gross Weight</td><td style="padding: 8px 0; font-weight: 500;">${inputs.grossWeightKg || 0} Kg</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Packaging</td><td style="padding: 8px 0; font-weight: 500;">${inputs.packagingType || 'Standard Export Packaging'}</td></tr>
        </table>
      </div>
      <div style="padding: 0 32px 24px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px;">Pricing</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px;">
          <tr style="background: #FAF3E0;"><td style="padding: 12px; font-weight: 600;">FOB Price</td><td style="padding: 12px; text-align: right; font-weight: 700; color: #1B4332;">$${results.fobPerKgUSD || 0}/Kg</td><td style="padding: 12px; text-align: right; color: #6B6B6B;">Total: $${results.fobUSD?.toLocaleString() || 0}</td></tr>
          <tr style="background: #1B4332; color: white;"><td style="padding: 12px; font-weight: 600;">CIF Price</td><td style="padding: 12px; text-align: right; font-weight: 700; color: #C9A84C;">$${results.cifPerKgUSD || 0}/Kg</td><td style="padding: 12px; text-align: right; opacity: 0.8;">Total: $${results.cifUSD?.toLocaleString() || 0}</td></tr>
        </table>
      </div>
      <div style="padding: 0 32px 24px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px;">Shipping Details</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px 0; color: #6B6B6B; width: 40%;">Port of Dispatch</td><td style="padding: 8px 0; font-weight: 500;">${inputs.portOfDispatch || 'TBD'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Destination</td><td style="padding: 8px 0; font-weight: 500;">${inputs.destination || 'TBD'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Route</td><td style="padding: 8px 0; font-weight: 500;">${inputs.route || 'TBD'}</td></tr>
        </table>
      </div>
      <div style="padding: 0 32px 24px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px;">Terms</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px 0; color: #6B6B6B; width: 40%;">Payment Terms</td><td style="padding: 8px 0; font-weight: 500;">${inputs.paymentTerms || 'To be discussed'}</td></tr>
          <tr><td style="padding: 8px 0; color: #6B6B6B;">Delivery Terms</td><td style="padding: 8px 0; font-weight: 500;">${inputs.deliveryTerms || 'FOB/CIF'}</td></tr>
        </table>
      </div>
      <div style="padding: 0 32px 24px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px;">Documents Provided</h2>
        <ul style="font-size: 12px; padding-left: 20px; color: #4A4A4A;">
          <li style="padding: 3px 0;">Commercial Invoice</li>
          <li style="padding: 3px 0;">Packing List</li>
          <li style="padding: 3px 0;">Bill of Lading / Airway Bill</li>
          <li style="padding: 3px 0;">Certificate of Origin</li>
          <li style="padding: 3px 0;">Phytosanitary Certificate</li>
          <li style="padding: 3px 0;">Quality / Lab Test Report</li>
        </ul>
      </div>
      <div style="padding: 0 32px 24px;">
        <h2 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B4332; border-bottom: 2px solid #C9A84C; padding-bottom: 8px;">Notes</h2>
        <ol style="font-size: 11px; padding-left: 20px; color: #6B6B6B; line-height: 1.8;">
          <li>Prices based on current procurement rate and exchange rate.</li>
          <li>Final quote may vary based on market movement and freight availability.</li>
          <li>Freight and insurance subject to confirmation at time of shipment.</li>
          <li>Quote validity: 7 working days from date of issue.</li>
        </ol>
      </div>
      <div style="background: #1B4332; color: white; padding: 16px 32px; text-align: center;">
        <p style="margin: 0; font-size: 12px; opacity: 0.8;">PureNest Ventures | Export Trade Specialists | India</p>
      </div>
    </div>
  `

  const container = document.createElement('div')
  container.innerHTML = html
  container.style.position = 'absolute'
  container.style.left = '-9999px'
  document.body.appendChild(container)

  try {
    await html2pdf().set({
      margin: [10, 15, 10, 15],
      filename: `${quoteNumber || 'PNV-Quote'}-${inputs.productName || 'Export'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(container).save()
  } finally {
    document.body.removeChild(container)
  }
}

export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    return true
  }
}

export const generateShareableLink = (quoteData) => {
  try {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(quoteData))))
    return `${window.location.origin}${window.location.pathname}#/share/${encoded}`
  } catch {
    return null
  }
}

export const decodeSharedQuote = (encodedData) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(encodedData))))
  } catch {
    return null
  }
}
