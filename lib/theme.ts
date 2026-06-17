import { cache } from 'react'

import { getPayloadClient } from './payload'

export type ThemeTokens = {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  backgroundColor: string
  textColor: string
  mutedTextColor: string
  borderColor: string
  fontHeading: string
  fontBody: string
  borderRadius: string
  buttonStyle: string
}

const DEFAULT_TOKENS: ThemeTokens = {
  primaryColor: '#1A2B6D',
  secondaryColor: '#2563EB',
  accentColor: '#60A5FA',
  backgroundColor: '#FFFFFF',
  textColor: '#0F172A',
  mutedTextColor: '#64748B',
  borderColor: '#E2E8F0',
  fontHeading: 'fraunces',
  fontBody: 'inter',
  borderRadius: 'md',
  buttonStyle: 'solid',
}

const RADIUS_MAP: Record<string, string> = {
  none: '0',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
}

/**
 * Fetch the Theme global and merge with defaults. Cached per request.
 * Never throws — falls back silently if the DB isn't reachable so static
 * builds and error paths still render.
 */
export const getThemeTokens = cache(async (): Promise<ThemeTokens> => {
  try {
    const payload = await getPayloadClient()
    const theme = (await payload.findGlobal({ slug: 'theme' })) as Partial<ThemeTokens>
    return { ...DEFAULT_TOKENS, ...theme }
  } catch {
    return DEFAULT_TOKENS
  }
})

/**
 * Convert theme tokens to a flat record of CSS variables.
 * Apply this object as `style` on the layout's root element.
 */
export const themeToCssVars = (
  t: ThemeTokens,
): Record<string, string> => ({
  '--theme-primary': t.primaryColor,
  '--theme-secondary': t.secondaryColor,
  '--theme-accent': t.accentColor,
  '--theme-bg': t.backgroundColor,
  '--theme-text': t.textColor,
  '--theme-muted-text': t.mutedTextColor,
  '--theme-border': t.borderColor,
  '--theme-radius': RADIUS_MAP[t.borderRadius] ?? RADIUS_MAP.md!,
})
