import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateRequiredEmail } from './_validators'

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
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Principal Brokers',
          description: 'Principals whose products Satyakii is authorised to distribute.',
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
              ],
            },
          ],
        },
        {
          label: 'AP Codes',
          description: 'Authorised Person codes by principal and exchange.',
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
                  name: 'responseTimelineDays',
                  type: 'number',
                  defaultValue: 30,
                  admin: { description: 'Days within which grievances are addressed.' },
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
