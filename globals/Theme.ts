import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { validateHexColor } from './_validators'
import { globalRevalidateLayout } from '../lib/audit-hooks'

const hex = (defaultValue: string, description?: string) =>
  ({
    type: 'text' as const,
    defaultValue,
    validate: validateHexColor,
    admin: { description: description ?? 'Hex color e.g. #1A2B6D' },
  })

export const Theme: GlobalConfig = {
  slug: 'theme',
  label: 'Theme',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Visual tokens (colors, fonts, radii) consumed by the public site. Hex colors only.',
  },
  hooks: {
    afterChange: [globalRevalidateLayout('theme')],
  },
  fields: [
    { name: 'primaryColor', ...hex('#1A2B6D') },
    { name: 'secondaryColor', ...hex('#2563EB') },
    { name: 'accentColor', ...hex('#60A5FA') },
    { name: 'backgroundColor', ...hex('#FFFFFF') },
    { name: 'textColor', ...hex('#0F172A') },
    { name: 'mutedTextColor', ...hex('#64748B') },
    { name: 'borderColor', ...hex('#E2E8F0') },
    {
      name: 'fontHeading',
      type: 'select',
      required: true,
      defaultValue: 'fraunces',
      options: [
        { label: 'Inter', value: 'inter' },
        { label: 'Fraunces', value: 'fraunces' },
        { label: 'Source Serif', value: 'source-serif' },
        { label: 'Playfair', value: 'playfair' },
        { label: 'Manrope', value: 'manrope' },
      ],
      admin: {
        description:
          'Font for headings. Loaded from Google Fonts. Note: changing fonts requires a small code update by your developer due to web font optimization. Contact your dev to switch.',
      },
    },
    {
      name: 'fontBody',
      type: 'select',
      required: true,
      defaultValue: 'inter',
      options: [
        { label: 'Inter', value: 'inter' },
        { label: 'Manrope', value: 'manrope' },
        { label: 'DM Sans', value: 'dm-sans' },
        { label: 'System', value: 'system' },
      ],
      admin: {
        description:
          'Font for body text. Note: changing fonts requires a small code update by your developer due to web font optimization. Contact your dev to switch.',
      },
    },
    {
      name: 'borderRadius',
      type: 'select',
      required: true,
      defaultValue: 'md',
      options: [
        { label: 'None', value: 'none' },
        { label: 'Small', value: 'sm' },
        { label: 'Medium', value: 'md' },
        { label: 'Large', value: 'lg' },
        { label: 'Extra Large', value: 'xl' },
      ],
    },
    {
      name: 'buttonStyle',
      type: 'select',
      required: true,
      defaultValue: 'solid',
      options: [
        { label: 'Solid', value: 'solid' },
        { label: 'Outline', value: 'outline' },
        { label: 'Soft', value: 'soft' },
      ],
    },
  ],
}

export default Theme
