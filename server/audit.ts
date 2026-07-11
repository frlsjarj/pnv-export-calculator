import { getDb } from './db'
import { auditEvents } from './db/schema'
import type { AuthContext } from './auth'

export const recordAudit = async (auth: AuthContext, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) => {
  await getDb().insert(auditEvents).values({ organizationId: auth.organizationId, actorId: auth.userId, action, entityType, entityId, metadata })
}
