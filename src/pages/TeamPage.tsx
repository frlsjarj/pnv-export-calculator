import { OrganizationProfile } from '@clerk/react'
import Layout from '../components/Layout/Layout'

export default function TeamPage() {
  return <Layout title="Team" subtitle="Manage PNV organization members and roles">
    <div className="card"><OrganizationProfile routing="hash" /></div>
  </Layout>
}
