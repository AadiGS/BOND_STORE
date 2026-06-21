import type {
  CollectionAfterLoginHook,
  CollectionAfterLogoutHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionConfig,
} from 'payload'

import { isSuperAdmin } from '../access'
import { logAudit } from '../lib/audit'

type UserData = {
  role?: string
  id?: string | number
}

/**
 * Reject any operation that would leave zero active super_admins.
 * Guards both demotion (role change) and deletion.
 */
const countOtherSuperAdmins = async (
  payload: import('payload').Payload,
  excludeId: string | number,
): Promise<number> => {
  const res = await payload.find({
    collection: 'users',
    where: {
      and: [
        { role: { equals: 'super_admin' } },
        { id: { not_equals: excludeId } },
      ],
    },
    limit: 1,
    depth: 0,
  })
  return res.totalDocs
}

const blockLastSuperAdminDemotion: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!originalDoc) return data
  const orig = originalDoc as UserData
  const next = data as UserData
  // Demotion only matters if the user WAS super_admin and is now becoming something else.
  if (orig.role !== 'super_admin') return data
  if (next.role === 'super_admin' || next.role === undefined) return data
  const others = await countOtherSuperAdmins(req.payload, orig.id!)
  if (others === 0) {
    throw new Error(
      'Cannot demote the last super_admin. Promote another user first.',
    )
  }
  return data
}

const auditLogin: CollectionAfterLoginHook = ({ req, user }) => {
  logAudit(req.payload, {
    eventType: 'login_success',
    user: user as { id?: string | number; email?: string; role?: string },
    req,
    targetCollection: 'users',
    targetId: (user as { id?: string | number }).id,
    targetDisplay: (user as { email?: string }).email,
    description: `Login: ${(user as { email?: string }).email ?? 'unknown'}`,
  })
}

const auditLogout: CollectionAfterLogoutHook = ({ req }) => {
  const u = req.user as { id?: string | number; email?: string; role?: string } | null
  if (!u) return
  logAudit(req.payload, {
    eventType: 'logout',
    user: u,
    req,
    targetCollection: 'users',
    targetId: u.id,
    targetDisplay: u.email,
    description: `Logout: ${u.email ?? 'unknown'}`,
  })
}

const blockLastSuperAdminDelete: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  const doc = await req.payload.findByID({
    collection: 'users',
    id,
    depth: 0,
  })
  if ((doc as UserData)?.role !== 'super_admin') return
  const others = await countOtherSuperAdmins(req.payload, id)
  if (others === 0) {
    throw new Error(
      'Cannot delete the last super_admin. Promote another user first.',
    )
  }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    // Auth hardening (Chunk 2.3): brute-force lockout, 2-hour session, manual account creation.
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000, // 15 minutes in ms
    tokenExpiration: 7200, // 2 hours in seconds
    verify: false,
    cookies: {
      // Cookie hardening (Chunk 2.4). Payload sets httpOnly:true by default.
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  access: {
    read: ({ req }) => isSuperAdmin(req),
    create: ({ req }) => isSuperAdmin(req),
    update: ({ req }) => isSuperAdmin(req),
    delete: ({ req }) => isSuperAdmin(req),
    admin: ({ req }) => Boolean(req.user), // any authed user can reach /admin; access funcs gate per-collection
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
    group: 'Admin',
    // Hide Users sidebar item from non-super_admin (sales / content_editor / product_manager).
    hidden: ({ user }) =>
      !user || (user as { role?: string }).role !== 'super_admin',
    description:
      'Manage admin users and their roles. Super admin only. To view a user\'s audit trail, open the user, then click the link in their description to /admin/collections/audit-logs?where[userId][equals]=<their id>.',
  },
  hooks: {
    beforeChange: [blockLastSuperAdminDemotion],
    beforeDelete: [blockLastSuperAdminDelete],
    afterLogin: [auditLogin],
    afterLogout: [auditLogout],
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      // Least-dangerous default: new admin-invited users land as content_editor.
      defaultValue: 'content_editor',
      options: [
        {
          label: 'Super Admin — full access to every collection, global, and user management',
          value: 'super_admin',
        },
        {
          label: 'Content Editor — Pages, Insights, Banners, FAQs, Tags, Badges, Media, Menus, Team',
          value: 'content_editor',
        },
        {
          label: 'Product Manager — Bonds, Mutual Funds, Other Products, Issuers, AMCs',
          value: 'product_manager',
        },
        {
          label: 'Sales — Leads only (read + edit; cannot delete)',
          value: 'sales',
        },
      ],
      admin: {
        description:
          'Determines which collections this user can see and edit. Only super_admin can change roles. The last super_admin cannot be demoted or deleted.',
      },
    },
  ],
}

export default Users
