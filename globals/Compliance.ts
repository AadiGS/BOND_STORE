import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateRequiredEmail } from './_validators'
import { globalRevalidateLayout } from '../lib/audit-hooks'

export const Compliance: GlobalConfig = {
  slug: 'compliance',
  label: 'Compliance',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Single source of truth for all registration numbers, AP codes, and grievance contact. The footer and product cards read from here — never hardcode these values anywhere else.',
  },
  hooks: {
    afterChange: [globalRevalidateLayout('compliance')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Principal Brokers',
          description:
            'Principal brokers Satyakii works with, as a registered sub-broker (Prudent Corporate) or a referral partner (SMC Global, Kedia Capital).',
          fields: [
            {
              name: 'smcGlobal',
              type: 'group',
              label: 'SMC Global',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                {
                  name: 'legalName',
                  type: 'text',
                  defaultValue: 'SMC Global Securities Ltd',
                },
                {
                  name: 'sebiRegistrationNumber',
                  type: 'text',
                  admin: { description: 'Format: INZ000XXXXXXX' },
                },
                {
                  name: 'relationship',
                  type: 'select',
                  defaultValue: 'referral',
                  options: [
                    { label: 'Registered sub-broker', value: 'sub_broker' },
                    { label: 'Referral partner', value: 'referral' },
                  ],
                  admin: {
                    description:
                      'How Satyakii is associated with this principal. Drives the footer wording.',
                  },
                },
              ],
            },
            {
              name: 'prudentCorporate',
              type: 'group',
              label: 'Prudent Corporate',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                {
                  name: 'legalName',
                  type: 'text',
                  defaultValue: 'Prudent Corporate Advisory Services Ltd',
                },
                {
                  name: 'sebiRegistrationNumber',
                  type: 'text',
                  admin: { description: 'Format: INZ000XXXXXXX' },
                },
                {
                  name: 'relationship',
                  type: 'select',
                  defaultValue: 'sub_broker',
                  options: [
                    { label: 'Registered sub-broker', value: 'sub_broker' },
                    { label: 'Referral partner', value: 'referral' },
                  ],
                  admin: {
                    description:
                      'How Satyakii is associated with this principal. Drives the footer wording.',
                  },
                },
              ],
            },
            {
              name: 'kediaCapital',
              type: 'group',
              label: 'Kedia Capital',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                {
                  name: 'legalName',
                  type: 'text',
                  defaultValue: 'Kedia Capital Services Private Limited',
                },
                {
                  name: 'sebiRegistrationNumber',
                  type: 'text',
                  defaultValue: 'INZ000042238',
                  admin: { description: 'Format: INZ000XXXXXXX' },
                },
                {
                  name: 'relationship',
                  type: 'select',
                  defaultValue: 'referral',
                  options: [
                    { label: 'Registered sub-broker', value: 'sub_broker' },
                    { label: 'Referral partner', value: 'referral' },
                  ],
                  admin: {
                    description:
                      'How Satyakii is associated with this principal. Drives the footer wording.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'AP Codes',
          description: 'Broker / referral codes by principal and exchange.',
          fields: [
            {
              name: 'apCodes',
              type: 'array',
              labels: { singular: 'AP code', plural: 'AP codes' },
              fields: [
                {
                  name: 'principal',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'SMC Global', value: 'SMC Global' },
                    { label: 'Prudent Corporate', value: 'Prudent Corporate' },
                    { label: 'Kedia Capital', value: 'Kedia Capital' },
                  ],
                },
                {
                  name: 'exchange',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'NSE', value: 'NSE' },
                    { label: 'BSE', value: 'BSE' },
                  ],
                },
                { name: 'code', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Other Registrations',
          description:
            'Entity-level registrations. Leave blank if not applicable — fields without values are not rendered on the site.',
          fields: [
            {
              name: 'llpRegistrationNumber',
              type: 'text',
              label: 'LLP Registration Number',
              admin: { description: 'Format: AAA-XXXX' },
            },
            {
              name: 'amfiArn',
              type: 'text',
              label: 'AMFI ARN',
              admin: {
                description:
                  'Only if Satyakii directly distributes mutual funds. Format: ARN-XXXXXX',
              },
            },
            {
              name: 'irdaiRegistrationNumber',
              type: 'text',
              label: 'IRDAI Registration Number',
              admin: { description: 'Only if Satyakii directly sells insurance.' },
            },
            { name: 'gstin', type: 'text', label: 'GSTIN' },
            { name: 'panNumber', type: 'text', label: 'PAN Number' },
            {
              name: 'registeredAddress',
              type: 'textarea',
              label: 'Registered Office Address',
              admin: {
                description:
                  'Full postal address of Satyakii Finadvisors LLP. Referenced as {{compliance.registeredAddress}} on the Privacy Policy, Terms of Use, and Grievance Redressal pages.',
              },
            },
          ],
        },
        {
          label: 'Data Retention',
          description:
            'Retention windows referenced on the Privacy Policy page. Defaults align with the audit-log cleanup endpoint and standard SEBI / income-tax recordkeeping practice. Adjust on legal counsel\'s advice.',
          fields: [
            {
              name: 'retention',
              type: 'group',
              label: 'Retention Periods',
              fields: [
                {
                  name: 'leadsYears',
                  type: 'number',
                  label: 'Lead records — years',
                  defaultValue: 7,
                  admin: {
                    description:
                      'Years for which enquiry records and associated consent are retained. Referenced as {{compliance.retention.leadsYears}}.',
                  },
                },
                {
                  name: 'serverLogsDays',
                  type: 'number',
                  label: 'Server logs — days',
                  defaultValue: 90,
                  admin: {
                    description:
                      'Days for which server logs are retained for security and fraud-prevention. Referenced as {{compliance.retention.serverLogsDays}}.',
                  },
                },
                {
                  name: 'auditLogsDays',
                  type: 'number',
                  label: 'Audit logs — days',
                  defaultValue: 90,
                  admin: {
                    description:
                      'Days for which admin audit logs are retained. Matches the default in /api/admin/audit-logs/cleanup. Referenced as {{compliance.retention.auditLogsDays}}.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Grievance',
          description: 'Public-facing grievance officer contact and escalation copy.',
          fields: [
            {
              name: 'grievanceOfficer',
              type: 'group',
              label: 'Grievance Officer',
              fields: [
                { name: 'name', type: 'text', required: true },
                {
                  name: 'designation',
                  type: 'text',
                  defaultValue: 'Grievance Officer',
                },
                {
                  name: 'email',
                  type: 'text',
                  required: true,
                  validate: validateRequiredEmail,
                },
                { name: 'phone', type: 'text', required: true },
                {
                  name: 'acknowledgementTimelineDays',
                  type: 'number',
                  defaultValue: 3,
                  admin: {
                    description:
                      'Days within which receipt of a grievance is acknowledged. Referenced as {{compliance.grievanceOfficer.acknowledgementTimelineDays}} on the Privacy Policy and Grievance Redressal pages.',
                  },
                },
                {
                  name: 'responseTimelineDays',
                  type: 'number',
                  defaultValue: 30,
                  admin: {
                    description:
                      'Days within which grievances are substantively addressed. Distinct from acknowledgement. Referenced as {{compliance.grievanceOfficer.responseTimelineDays}}.',
                  },
                },
                {
                  name: 'workingHours',
                  type: 'text',
                  admin: {
                    description:
                      'Free-text working hours, e.g. "Mon–Fri, 10:00–18:00 IST". Referenced as {{compliance.grievanceOfficer.workingHours}}.',
                  },
                },
              ],
            },
            {
              name: 'escalationPath',
              type: 'textarea',
              admin: {
                description:
                  'Text describing escalation if grievance not resolved. Will be shown on the Grievance Redressal page.',
              },
            },
          ],
        },
      ],
    },
  ],
}

export default Compliance
