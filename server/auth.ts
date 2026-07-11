import { verifyToken } from '@clerk/backend'
import { eq } from 'drizzle-orm'
import { getDb } from './db/index.js'
import { organizationSettings, organizations } from './db/schema.js'
import { HttpError } from './http.js'

export interface AuthContext {
  userId: string
  clerkOrganizationId: string
  organizationId: string
  role: 'org:admin' | 'org:member'
}

export const parseClerkOrganizationClaims = (claims: Record<string, unknown>) => {
  const organizationClaims = claims.o && typeof claims.o === 'object' ? claims.o as Record<string, unknown> : null
  const userId = String(claims.sub || '')
  const clerkOrganizationId = String(organizationClaims?.id || claims.org_id || '')
  const rawRole = String(organizationClaims?.rol || claims.org_role || '')
  const role = rawRole === 'admin' || rawRole === 'org:admin' ? 'org:admin' as const : rawRole === 'member' || rawRole === 'org:member' ? 'org:member' as const : null
  return { userId, clerkOrganizationId, role }
}

export async function requireAuth(request: Request): Promise<AuthContext> {
  if (process.env.NODE_ENV === 'test' && request.headers.get('x-test-user-id')) {
    return {
      userId: request.headers.get('x-test-user-id')!, clerkOrganizationId: request.headers.get('x-test-org-id')!,
      organizationId: request.headers.get('x-test-org-uuid')!, role: request.headers.get('x-test-role') === 'org:admin' ? 'org:admin' : 'org:member'
    }
  }
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in is required')
  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey) throw new HttpError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured')
  if (process.env.NODE_ENV === 'production' && !process.env.CLERK_ORGANIZATION_ID) throw new HttpError(503, 'AUTH_NOT_CONFIGURED', 'The PNV organization is not configured')
  const authorizedParties = (process.env.CLERK_AUTHORIZED_PARTIES || '').split(',').map(value => value.trim()).filter(Boolean)
  if (process.env.NODE_ENV === 'production' && authorizedParties.length === 0) throw new HttpError(503, 'AUTH_NOT_CONFIGURED', 'Authorized Clerk application origins are not configured')
  let payload: Awaited<ReturnType<typeof verifyToken>>
  try { payload = await verifyToken(token, { secretKey, jwtKey: process.env.CLERK_JWT_KEY || undefined, authorizedParties: authorizedParties.length ? authorizedParties : undefined }) }
  catch { throw new HttpError(401, 'INVALID_SESSION', 'Session token is invalid or expired') }
  const claims = payload as unknown as Record<string, unknown>
  const { userId, clerkOrganizationId, role } = parseClerkOrganizationClaims(claims)
  if (!userId || !clerkOrganizationId || !role) throw new HttpError(403, 'ORGANIZATION_REQUIRED', 'An active PNV organization membership is required')
  if (process.env.CLERK_ORGANIZATION_ID && clerkOrganizationId !== process.env.CLERK_ORGANIZATION_ID) throw new HttpError(403, 'ORGANIZATION_NOT_ALLOWED', 'This organization cannot access the application')

  const db = getDb()
  await db.insert(organizations).values({ clerkOrganizationId }).onConflictDoNothing({ target: organizations.clerkOrganizationId })
  const [organization] = await db.select().from(organizations).where(eq(organizations.clerkOrganizationId, clerkOrganizationId)).limit(1)
  if (!organization) throw new HttpError(500, 'ORGANIZATION_SYNC_FAILED', 'Organization could not be initialized')
  await db.insert(organizationSettings).values({ organizationId: organization.id }).onConflictDoNothing()
  return { userId, clerkOrganizationId, organizationId: organization.id, role }
}

export const requireAdmin = (auth: AuthContext) => {
  if (auth.role !== 'org:admin') throw new HttpError(403, 'ADMIN_REQUIRED', 'Administrator access is required')
}
