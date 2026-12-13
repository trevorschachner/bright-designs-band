import { describe, expect, it } from 'vitest'
import { addAdminUserSchema } from '../admin-users'

// The role message was a zod v3 `errorMap`; in v4 it is `error`. It must cover
// every way the role can be wrong, as the errorMap did.
describe('addAdminUserSchema role message', () => {
  it.each([['an unknown role', 'admin'], ['a missing role', undefined], ['a null role', null]])('%s', (_label, role) => {
    const result = addAdminUserSchema.safeParse({ email: 'a@b.co', role })
    expect(result.success).toBe(false)
    expect(result.error!.issues).toEqual([expect.objectContaining({ path: ['role'], message: 'Role must be owner or editor' })])
  })

  it('normalises the email and keeps its own messages', () => {
    expect(addAdminUserSchema.parse({ email: '  Someone@School.ORG ', role: 'editor' })).toEqual({ email: 'someone@school.org', role: 'editor' })
    const bad = addAdminUserSchema.safeParse({ email: 'nope', role: 'editor' })
    expect(bad.error!.issues[0].message).toBe('Enter a valid email address')
  })
})
