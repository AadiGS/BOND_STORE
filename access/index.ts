import type { Access } from 'payload'

type UserWithRole = { role?: string } | null | undefined

export const readPublic: Access = () => true

export const superAdminOnly: Access = ({ req: { user } }) => {
  const u = user as UserWithRole
  return Boolean(u && u.role === 'super_admin')
}

export const authenticated: Access = ({ req: { user } }) => Boolean(user)

/**
 * Public can read published docs; authenticated users can read any.
 * Use on collections with a `status` field that includes `published`.
 */
export const readPublishedOrAuth: Access = ({ req: { user } }) => {
  if (user) return true
  return { status: { equals: 'published' } }
}
