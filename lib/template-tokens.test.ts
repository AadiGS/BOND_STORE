import { describe, expect, it } from 'vitest'

import { substituteInLayout, substituteString } from './template-tokens'

const compliance = {
  smcGlobal: { legalName: 'SMC Global Securities Ltd' },
  grievanceOfficer: {
    name: 'Saaransh Sonie',
    email: 'grievance@satyakii.com',
    phone: '+91-22-12345678',
    responseTimelineDays: 30,
    acknowledgementTimelineDays: 3,
  },
  llpRegistrationNumber: 'ABC-1234',
}

describe('substituteString', () => {
  it('replaces a single token with the resolved value', () => {
    const out = substituteString(
      'Officer: {{compliance.grievanceOfficer.name}}',
      { compliance, lastUpdated: null },
    )
    expect(out).toBe('Officer: Saaransh Sonie')
  })

  it('replaces multiple tokens in one string', () => {
    const out = substituteString(
      'Email {{compliance.grievanceOfficer.email}} / Phone {{compliance.grievanceOfficer.phone}}',
      { compliance, lastUpdated: null },
    )
    expect(out).toBe('Email grievance@satyakii.com / Phone +91-22-12345678')
  })

  it('coerces numeric values to strings', () => {
    const out = substituteString(
      'Within {{compliance.grievanceOfficer.responseTimelineDays}} days',
      { compliance, lastUpdated: null },
    )
    expect(out).toBe('Within 30 days')
  })

  it('leaves unresolved tokens literal so editors notice missing fields', () => {
    const out = substituteString(
      'Address: {{compliance.registeredAddress}}',
      { compliance, lastUpdated: null },
    )
    expect(out).toBe('Address: {{compliance.registeredAddress}}')
  })

  it('formats lastUpdated as DD Mon YYYY', () => {
    const d = new Date('2026-06-22T12:00:00Z')
    // Use UTC components to make this stable across timezones.
    const out = substituteString('Last updated: {{lastUpdated}}', {
      compliance,
      lastUpdated: d,
    })
    expect(out).toMatch(/^Last updated: \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 2026$/)
  })

  it('handles tokens with surrounding whitespace inside braces', () => {
    const out = substituteString(
      'Name: {{   compliance.grievanceOfficer.name   }}',
      { compliance, lastUpdated: null },
    )
    expect(out).toBe('Name: Saaransh Sonie')
  })

  it('does not crash when compliance is null', () => {
    const out = substituteString(
      'Officer: {{compliance.grievanceOfficer.name}}',
      { compliance: null, lastUpdated: null },
    )
    expect(out).toBe('Officer: {{compliance.grievanceOfficer.name}}')
  })
})

describe('substituteInLayout', () => {
  it('walks a Lexical doc and replaces tokens in every text node', () => {
    const layout = [
      {
        blockType: 'text-block',
        content: {
          root: {
            type: 'root',
            children: [
              {
                type: 'heading',
                tag: 'h2',
                children: [{ type: 'text', text: 'Grievance Officer' }],
              },
              {
                type: 'paragraph',
                children: [
                  { type: 'text', text: 'Name: {{compliance.grievanceOfficer.name}}' },
                ],
              },
            ],
          },
        },
      },
    ]
    const out = substituteInLayout(layout, {
      compliance,
      lastUpdated: null,
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const block = (out as any)[0]
    expect(block.content.root.children[1].children[0].text).toBe(
      'Name: Saaransh Sonie',
    )
    // Heading is untouched (no tokens).
    expect(block.content.root.children[0].children[0].text).toBe(
      'Grievance Officer',
    )
  })

  it('does not mutate the input layout', () => {
    const layout = [
      {
        blockType: 'text-block',
        content: {
          root: {
            type: 'root',
            children: [
              {
                type: 'paragraph',
                children: [
                  { type: 'text', text: 'Email: {{compliance.grievanceOfficer.email}}' },
                ],
              },
            ],
          },
        },
      },
    ]
    const snapshot = JSON.stringify(layout)
    substituteInLayout(layout, { compliance, lastUpdated: null })
    expect(JSON.stringify(layout)).toBe(snapshot)
  })
})
