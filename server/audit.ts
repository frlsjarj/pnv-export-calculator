import { getDb } from './db/index.js'
import { auditEvents } from './db/schema.js'
import type { AuthContext } from './auth.js'

export const recordAudit = async (auth: AuthContext, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) => {
  await getDb().insert(auditEvents).values({ organizationId: auth.organizationId, actorId: auth.userId, action, entityType, entityId, metadata })
}
