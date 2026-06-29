import type { Field, GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateHexColor } from './_validators'
import { globalRevalidateLayout } from '../lib/audit-hooks'

const linkTypeOptions = [
  { label: 'Internal page', value: 'internal' },
  { label: 'External URL', value: 'external' },
]

type SiblingNavItem = {
  linkType?: 'internal' | 'external'
}

const leafNavFields: Field[] = [
  { name: 'label', type: 'text', required: true },
  {
    name: 'linkType',
    type: 'select',
    required: true,
    defaultValue: 'internal',
    options: linkTypeOptions,
  },
  {
    name: 'internalUrl',
    type: 'text',
    admin: {
      description: 'e.g. /bonds, /about',
      condition: (_data, siblingData) =>
        (siblingData as SiblingNavItem)?.linkType === 'internal',
    },
    validate: (value: unknown, { siblingData }: { siblingData: SiblingNavItem }) => {
      if (siblingData?.linkType === 'internal' && !value) {
        return 'Internal URL is required when link type is internal.'
      }
      return true
    },
  },
  {
    name: 'externalUrl',
    type: 'text',
    admin: {
      condition: (_data, siblingData) =>
        (siblingData as SiblingNavItem)?.linkType === 'external',
    },
    validate: (value: unknown, { siblingData }: { siblingData: SiblingNavItem }) => {
      if (siblingData?.linkType === 'external' && !value) {
        return 'External URL is required when link type is external.'
      }
      return true
    },
  },
  { name: 'openInNewTab', type: 'checkbox', defaultValue: false },
]

export const Header: GlobalConfig = {
  slug: 'header',
  label: 'Header',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description: 'Top navigation, primary CTA, and optional announcement bar.',
  },
  hooks: {
    afterChange: [globalRevalidateLayout('header')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Navigation',
          description: 'Top-level links shown in the header. One level of nested children is supported.',
          fields: [
            {
              name: 'navItems',
              type: 'array',
              maxRows: 8,
              labels: { singular: 'Nav item', plural: 'Nav items' },
              fields: [
                ...leafNavFields,
                {
                  name: 'children',
                  type: 'array',
                  maxRows: 6,
                  labels: { singular: 'Child link', plural: 'Child links' },
                  admin: {
                    description: 'Optional dropdown under this nav item.',
                  },
                  fields: leafNavFields,
                },
              ],
            },
            {
              name: 'ctaButton',
              type: 'group',
              label: 'CTA Button',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                { name: 'label', type: 'text', defaultValue: 'Enquire Now' },
                { name: 'link', type: 'text', defaultValue: '/enquire' },
              ],
            },
          ],
        },
        {
          label: 'Announcement Bar',
          description: 'Thin strip above the header. Disabled by default.',
          fields: [
            { name: 'announcementEnabled', type: 'checkbox', defaultValue: false },
            { name: 'announcementText', type: 'text' },
            { name: 'announcementLink', type: 'text' },
            {
              name: 'announcementBgColor',
              type: 'text',
              defaultValue: '#1A2B6D',
              validate: validateHexColor,
              admin: { description: 'Hex color e.g. #1A2B6D' },
            },
            {
              name: 'announcementTextColor',
              type: 'text',
              defaultValue: '#FFFFFF',
              validate: validateHexColor,
              admin: { description: 'Hex color e.g. #FFFFFF' },
            },
            { name: 'announcementDismissible', type: 'checkbox', defaultValue: true },
          ],
        },
      ],
    },
  ],
}

export default Header
