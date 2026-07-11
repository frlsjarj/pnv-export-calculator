import 'dotenv/config'
import { getDb } from '../server/db'
import { organizationSettings, organizations, referenceItems } from '../server/db/schema'

const clerkOrganizationId = process.env.CLERK_ORGANIZATION_ID
if (!clerkOrganizationId) throw new Error('CLERK_ORGANIZATION_ID is required for seeding')

const db = getDb()
const [organization] = await db.insert(organizations).values({
  clerkOrganizationId, name: process.env.PNV_ORGANIZATION_NAME || 'PureNest Ventures'
}).onConflictDoUpdate({ target: organizations.clerkOrganizationId, set: { updatedAt: new Date() } }).returning()

await db.insert(organizationSettings).values({ organizationId: organization.id }).onConflictDoNothing()

const items = [
  ...[
    ['Turmeric Powder', 'Premium'], ['Black Pepper', 'FAQ'], ['Cumin Seeds', 'Singapore Quality'],
    ['Red Chilli Powder', 'Teja S17'], ['Coriander Powder', 'Eagle Quality']
  ].map(([name, defaultGrade], sortOrder) => ({ type: 'product', name, metadata: { defaultGrade, defaultOrigin: 'India' }, sortOrder })),
  ...['Premium', 'FAQ', 'ASTA', 'Singapore Quality', 'Eagle Quality', 'Teja S17', 'S4 Finger', 'Alleppey Finger'].map((name, sortOrder) => ({ type: 'grade', name, metadata: {}, sortOrder })),
  ...[
    ['25 Kg PP Bag', 35], ['50 Kg PP Bag', 50], ['25 Kg Jute Bag', 65], ['5 Kg Retail Pack', 25], ['1 Kg Retail Pack', 15]
  ].map(([name, cost], sortOrder) => ({ type: 'packaging', name: String(name), metadata: { cost }, sortOrder })),
  ...['Mundra - Dubai', 'Mundra - Jebel Ali', 'Nhava Sheva - Rotterdam', 'Chennai - Singapore', 'Kochi - Hamburg', 'Mumbai - New York', 'Delhi (Air) - Dubai', 'Mumbai (Air) - London'].map((name, sortOrder) => ({ type: 'route', name, metadata: {}, sortOrder })),
  ...['Mundra', 'Nhava Sheva', 'Chennai', 'Kochi', 'Tuticorin', 'Kolkata', 'Delhi (Air)', 'Mumbai (Air)'].map((name, sortOrder) => ({ type: 'port', name, metadata: {}, sortOrder })),
  ...['Advance Payment', 'LC at Sight', '30 Days LC', '60 Days LC', '90 Days LC', 'DA 30 Days', 'DA 60 Days', 'DA 90 Days', 'TT Transfer'].map((name, sortOrder) => ({ type: 'payment_term', name, metadata: {}, sortOrder })),
  ...['FOB', 'CIF', 'CFR', 'EXW', 'FCA'].map((name, sortOrder) => ({ type: 'delivery_term', name, metadata: {}, sortOrder }))
]

for (const item of items) {
  await db.insert(referenceItems).values({ organizationId: organization.id, ...item }).onConflictDoNothing()
}

console.log(`Seeded ${items.length} reference items for ${organization.name}`)
