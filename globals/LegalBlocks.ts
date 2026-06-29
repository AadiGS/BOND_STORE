import type { GlobalConfig } from 'payload'

import { readPublic, superAdminOnly } from './access'
import { lexicalParagraph } from './_lexical'
import { globalRevalidateLayout } from '../lib/audit-hooks'

const BOND_DISCLAIMER =
  'All prices, YTM and yields shown are indicative only, sourced as of the previous trading day and subject to change without notice. YTM is computed at the indicative buy price assuming all coupons are reinvested at the same rate and the bond is held to maturity. Actual transaction price may differ. Accrued interest is estimated and will vary on the date of settlement. This card does not constitute an offer, solicitation or investment advice. Investments in debt securities are subject to risks including delay and/or default in payment. Please read the information memorandum and all offer-related documents carefully. Transactions are executed offline through the principal broker.'

const MF_DISCLAIMER =
  'Mutual fund investments are subject to market risks. Read all scheme-related documents carefully. NAV and returns shown are indicative and based on historical data; past performance is not indicative of future returns.'

export const LegalBlocks: GlobalConfig = {
  slug: 'legal-blocks',
  label: 'Legal Blocks',
  access: {
    read: readPublic,
    update: superAdminOnly,
  },
  admin: {
    description:
      'Reusable legal text snippets. Bond cards, MF cards, forms, and the footer pull from these — change once here to update everywhere.',
  },
  hooks: {
    afterChange: [globalRevalidateLayout('legal-blocks')],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Disclaimers',
          fields: [
            {
              name: 'standardBondDisclaimer',
              type: 'richText',
              defaultValue: lexicalParagraph(BOND_DISCLAIMER),
              admin: {
                description:
                  'Rendered below every bond card and on bond detail pages.',
              },
            },
            {
              name: 'standardMFDisclaimer',
              type: 'richText',
              label: 'Standard MF Disclaimer',
              defaultValue: lexicalParagraph(MF_DISCLAIMER),
              admin: {
                description:
                  'Rendered below every mutual fund card and on MF detail pages.',
              },
            },
          ],
        },
        {
          label: 'Enquiry Form Consent',
          description:
            'Three unbundled consent labels plus age confirmation. Each consent must remain a separate, unchecked checkbox on the form (Hard Rule 6).',
          fields: [
            {
              name: 'enquiryFormConsent',
              type: 'group',
              label: 'Consent Labels',
              fields: [
                {
                  name: 'contactConsent',
                  type: 'text',
                  defaultValue:
                    'I consent to Satyakii Finadvisors LLP storing and using my contact details to respond to my enquiry. I understand I can withdraw this consent at any time.',
                },
                {
                  name: 'marketingConsent',
                  type: 'text',
                  defaultValue:
                    "I'd like to receive updates about new bonds and offers (optional).",
                },
                {
                  name: 'whatsappConsent',
                  type: 'text',
                  defaultValue: 'Send me updates on WhatsApp (optional).',
                },
                {
                  name: 'ageConfirmation',
                  type: 'text',
                  defaultValue: 'I confirm I am 18 years of age or older.',
                },
              ],
            },
          ],
        },
        {
          label: 'Cookie Banner',
          fields: [
            {
              name: 'cookieBanner',
              type: 'group',
              label: 'Cookie Banner Copy',
              fields: [
                {
                  name: 'bannerText',
                  type: 'textarea',
                  defaultValue:
                    'We use cookies to enhance your experience, analyze traffic, and personalize content. You can choose which categories to allow.',
                },
                { name: 'acceptAllLabel', type: 'text', defaultValue: 'Accept All' },
                { name: 'rejectAllLabel', type: 'text', defaultValue: 'Reject All' },
                { name: 'customizeLabel', type: 'text', defaultValue: 'Customize' },
                { name: 'saveLabel', type: 'text', defaultValue: 'Save Preferences' },
              ],
            },
          ],
        },
        {
          label: 'Thank You Page',
          description:
            'Copy shown on /thank-you after an enquiry is submitted. Use {{responseTimelineDays}} placeholder to inject the timeline from the Compliance global.',
          fields: [
            {
              name: 'thankYouPage',
              type: 'group',
              label: 'Thank You Page Copy',
              fields: [
                {
                  name: 'headline',
                  type: 'text',
                  defaultValue: 'Thank you for your enquiry',
                },
                {
                  name: 'subheading',
                  type: 'textarea',
                  defaultValue:
                    'Our team will contact you within {{responseTimelineDays}} working days.',
                  admin: {
                    description:
                      'Use {{responseTimelineDays}} to inject the timeline from the Compliance global.',
                  },
                },
                {
                  name: 'additionalMessage',
                  type: 'textarea',
                  admin: {
                    description:
                      'Optional extra paragraph shown below the subheading.',
                  },
                },
                {
                  name: 'whatsappLabel',
                  type: 'text',
                  defaultValue: 'Message on WhatsApp',
                },
                {
                  name: 'callLabel',
                  type: 'text',
                  defaultValue: 'Call us',
                  admin: {
                    description:
                      "Label for the call button. The phone number is appended automatically (e.g. 'Call us +91…').",
                  },
                },
                {
                  name: 'browseBondsLabel',
                  type: 'text',
                  defaultValue: 'Browse bonds',
                },
                {
                  name: 'browseMFsLabel',
                  type: 'text',
                  defaultValue: 'Browse mutual funds',
                },
                {
                  name: 'backHomeLabel',
                  type: 'text',
                  defaultValue: 'Back home',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

export default LegalBlocks
