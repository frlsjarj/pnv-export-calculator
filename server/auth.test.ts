import { describe, expect, it } from 'vitest'
import { parseClerkOrganizationClaims } from './auth'

describe('Clerk organization claims', () => {
  it('parses current compact session claims', () => {
    expect(parseClerkOrganizationClaims({ sub: 'user_1', v: 2, o: { id: 'org_1', rol: 'admin' } })).toEqual({ userId: 'user_1', clerkOrganizationId: 'org_1', role: 'org:admin' })
  })

  it('parses legacy expanded session claims', () => {
    expect(parseClerkOrganizationClaims({ sub: 'user_2', org_id: 'org_2', org_role: 'org:member' })).toEqual({ userId: 'user_2', clerkOrganizationId: 'org_2', role: 'org:member' })
  })

  it('does not grant an unknown role', () => expect(parseClerkOrganizationClaims({ sub: 'user_3', o: { id: 'org_3', rol: 'viewer' } }).role).toBeNull())
})
