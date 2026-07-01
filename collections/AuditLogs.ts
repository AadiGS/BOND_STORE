import type { CollectionConfig } from 'payload'

import { hiddenUnlessSuperAdmin, superAdminOnly } from '../access'

/**
 * Immutable audit trail.
 *
 *   - Reads + deletes: super_admin only.
 *   - Writes: system only (no admin UI; `create` returns false for everyone).
 *     The lib/audit.ts helper writes via the local Payload API which
 *     bypasses access control.
 *   - Updates: nobody ever. Logs are append-only.
 *
 * Retention is NOT auto-purged. Super admin can trigger
 * /api/admin/audit-logs/cleanup to remove rows older than 90 days
 * (see route handler).
 */
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: 'Audit log entry', plural: 'Audit logs' },
  defaultSort: '-timestamp',
  access: {
    read: superAdminOnly,
    create: () => false,
    update: () => false,
    delete: superAdminOnly,
  },
  admin: {
    hidden: hiddenUnlessSuperAdmin,
    useAsTitle: 'description',
    defaultColumns: [
      'timestamp',
      'eventType',
      'userEmail',
      'targetCollection',
      'targetDisplay',
      'ipAddress',
    ],
    group: 'Admin',
    pagination: { defaultLimit: 50 },
    description:
      'Append-only audit trail of admin and auth events. To view activity for a specific user, filter by their email or userId. Records are immutable; only super_admin can delete (use sparingly — prefer the cleanup endpoint for retention).',
  },
  fields: [
    {
      name: 'timestamp',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'eventType',
      type: 'select',
      required: true,
      options: [
        { label: 'Login (success)', value: 'login_success' },
        { label: 'Login (failure)', value: 'login_failure' },
        { label: 'Logout', value: 'logout' },
        { label: 'Create', value: 'create' },
        { label: 'Update', value: 'update' },
        { label: 'Delete', value: 'delete' },
        { label: 'Access denied', value: 'access_denied' },
        { label: 'Revalidate (on-demand)', value: 'revalidate' },
        { label: 'Invoice generated', value: 'invoice_generated' },
        { label: 'Secure file access', value: 'secure_file_access' },
      ],
      index: true,
    },
    {
      name: 'userId',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        description:
          'Reference to the acting user. Null for failed logins of unknown emails.',
      },
    },
    {
      name: 'userEmail',
      type: 'text',
      index: true,
      admin: {
        description:
          'Captured at the time of action; survives user deletion so historical logs remain meaningful.',
      },
    },
    {
      name: 'userRole',
      type: 'text',
      admin: { description: 'Captured at action time.' },
    },
    {
      name: 'targetCollection',
      type: 'text',
      index: true,
      admin: {
        description: 'Which collection was affected (e.g. "bonds", "leads").',
      },
    },
    {
      name: 'targetId',
      type: 'text',
      admin: { description: 'The document ID acted on.' },
    },
    {
      name: 'targetDisplay',
      type: 'text',
      admin: {
        description:
          'Human-readable label of what was acted on (e.g. bond display name, lead email).',
      },
    },
    { name: 'ipAddress', type: 'text', index: true },
    { name: 'userAgent', type: 'text' },
    {
      name: 'geolocation',
      type: 'text',
      admin: {
        description:
          'City, country if available from IP. TODO: integrate ipinfo.io post-launch.',
      },
    },
    {
      name: 'changedFields',
      type: 'json',
      admin: {
        description:
          'For update events: top-level field paths whose value changed. For create/delete: null. Values are NOT stored (privacy).',
      },
    },
    {
      name: 'metadata',
      type: 'json',
      admin: { description: 'Event-specific extra info (free-form JSON).' },
    },
    {
      name: 'description',
      type: 'text',
      admin: { description: 'Human-readable summary of the event.' },
    },
  ],
}

export default AuditLogs
