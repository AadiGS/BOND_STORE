import type { Access, PayloadRequest } from 'payload'

type UserWithRole = { role?: string } | null | undefined

const getRole = (req: PayloadRequest): string | undefined => {
  const u = req.user as UserWithRole
  return u?.role
}

/* ─────────── Role helpers (boolean) ─────────── */

export const isSuperAdmin = (req: PayloadRequest): boolean =>
  getRole(req) === 'super_admin'

export const hasRole = (
  req: PayloadRequest,
  allowedRoles: string[],
): boolean => {
  const role = getRole(req)
  return Boolean(role) && allowedRoles.includes(role!)
}

/* ─────────── Access functions (Payload Access shape) ─────────── */

export const readPublic: Access = () => true

export const superAdminOnly: Access = ({ req }) => isSuperAdmin(req)

export const authenticated: Access = ({ req: { user } }) => Boolean(user)

/**
 * Public can read published docs; authenticated users (any role) can read any.
 * Use on collections with a `status` field that includes `published`.
 */
export const readPublishedOrAuth: Access = ({ req: { user } }) => {
  if (user) return true
  return { status: { equals: 'published' } }
}

/* ─────────── Role-gated access (per-feature) ─────────── */

/** Sales team needs Leads visibility; super_admin always. */
export const canReadLeads: Access = ({ req }) =>
  hasRole(req, ['super_admin', 'sales'])

/** Sales and super_admin can edit Leads (update). Delete is super_admin only. */
export const canEditLeads: Access = ({ req }) =>
  hasRole(req, ['super_admin', 'sales'])

/** Product manager owns Bonds / MFs / OtherProducts / Issuers / AMCs. */
export const canEditProducts: Access = ({ req }) =>
  hasRole(req, ['super_admin', 'product_manager'])

/** Content editor owns Pages / Insights / Banners / FAQs / Tags / Badges / Media / Menus / Team. */
export const canEditContent: Access = ({ req }) =>
  hasRole(req, ['super_admin', 'content_editor'])

/** Site Settings is super_admin only — flips feature flags / disables sections. */
export const canEditSiteSettings: Access = ({ req }) => isSuperAdmin(req)

/** User management is super_admin only. */
export const canEditUsers: Access = ({ req }) => isSuperAdmin(req)

/* ─────────── Sidebar visibility helpers (admin.hidden) ─────────── */
/* Each returns true to HIDE the collection from the sidebar for users not   */
/* in the allowed roles. Logged-out users see nothing (admin login screen).  */
/* Signature matches Payload's `admin.hidden: ({ user }: { user: ClientUser })`. */

import type { ClientUser } from 'payload'

const hiddenUnless =
  (allowed: string[]) =>
  ({ user }: { user: ClientUser }): boolean => {
    const role = (user as unknown as { role?: string } | null | undefined)?.role
    if (!role) return true
    return !allowed.includes(role)
  }

export const hiddenUnlessSuperAdmin = hiddenUnless(['super_admin'])
export const hiddenUnlessSales = hiddenUnless(['super_admin', 'sales'])
export const hiddenUnlessProducts = hiddenUnless([
  'super_admin',
  'product_manager',
])
export const hiddenUnlessContent = hiddenUnless([
  'super_admin',
  'content_editor',
])

