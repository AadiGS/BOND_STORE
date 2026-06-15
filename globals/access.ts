import type { Access } from 'payload'

type UserWithRole = { role?: string } | null | undefined

export const superAdminOnly: Access = ({ req: { user } }) => {
  const u = user as UserWithRole
  return Boolean(u && u.role === 'super_admin')
}

export const readPublic: Access = () => true
