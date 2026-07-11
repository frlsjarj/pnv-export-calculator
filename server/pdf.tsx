/* oxlint-disable react/only-export-components */
import React from 'react'
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: '#2c2c2c' },
  header: { backgroundColor: '#1b4332', color: '#ffffff', padding: 18, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 700 }, section: { marginBottom: 14 },
  heading: { fontSize: 12, fontWeight: 700, color: '#1b4332', borderBottomWidth: 1, borderBottomColor: '#c9a84c', paddingBottom: 4, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }, label: { color: '#666666' }, value: { fontWeight: 600 }
})

const value = (input: unknown) => String(input ?? 'N/A')
const Row = ({ label, value: rowValue }: { label: string; value: unknown }) => <View style={styles.row}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value(rowValue)}</Text></View>

export async function renderQuotePdf(quote: Record<string, unknown>, company: { name: string; address: string; contact: string }): Promise<Buffer> {
  const inputs = quote.inputs as Record<string, unknown>
  const results = quote.results as Record<string, unknown>
  return renderToBuffer(<Document><Page size="A4" style={styles.page}>
    <View style={styles.header}><Text style={styles.title}>{company.name}</Text><Text>Export Quotation {value(quote.quoteNumber)}</Text>{company.address && <Text>{company.address}</Text>}{company.contact && <Text>{company.contact}</Text>}</View>
    <View style={styles.section}><Text style={styles.heading}>Product Details</Text><Row label="Product" value={inputs.productName}/><Row label="Grade" value={inputs.grade}/><Row label="Origin" value={inputs.origin}/><Row label="Net Weight" value={`${value(inputs.quantityKg)} Kg`}/><Row label="Gross Weight" value={`${value(inputs.grossWeightKg)} Kg`}/></View>
    <View style={styles.section}><Text style={styles.heading}>Pricing</Text><Row label="FOB / Kg" value={`$${value(results.fobPerKgUSD)}`}/><Row label="FOB Total" value={`$${value(results.fobUSD)}`}/><Row label="CIF / Kg" value={`$${value(results.cifPerKgUSD)}`}/><Row label="CIF Total" value={`$${value(results.cifUSD)}`}/></View>
    <View style={styles.section}><Text style={styles.heading}>Shipping</Text><Row label="Port of Dispatch" value={inputs.portOfDispatch}/><Row label="Destination" value={inputs.destination}/><Row label="Route" value={inputs.route}/><Row label="Delivery Terms" value={inputs.deliveryTerms}/><Row label="Payment Terms" value={inputs.paymentTerms}/></View>
  </Page></Document>)
}
