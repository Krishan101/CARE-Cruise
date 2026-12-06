import '@fontsource/source-serif-4/400.css'
import '@fontsource/source-serif-4/500.css'
import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

/**
 * CARE Portal — DESIGN.md §System "Passenger portal". Warm paper, dark ink,
 * terracotta accent. Body 16px (scale base 16). Source Serif 4 is the heading
 * family, applied to level-1 headings only (page titles, boarding-card ship
 * name); every other heading stays Figtree.
 */
export const carePortalTheme = defineTheme({
  name: 'care-portal',
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: { family: 'Figtree', fallbacks: SANS },
    heading: { family: 'Source Serif 4', fallbacks: 'Georgia, serif' },
  },
  tokens: {
    '--color-background-body': ['#fbf8f3', '#fbf8f3'],
    '--color-background-surface': ['#ffffff', '#ffffff'],
    '--color-text-primary': ['#2a2520', '#2a2520'],
    '--color-text-secondary': ['#6b6258', '#6b6258'],
    '--color-border': ['#2a25201a', '#2a25201a'],
    '--color-accent': ['#a84b26', '#a84b26'],
    '--color-text-accent': ['#a84b26', '#a84b26'],
    '--color-icon-accent': ['#a84b26', '#a84b26'],
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-accent-muted': ['#f6e9e2', '#f6e9e2'],
    '--duration-fast': '120ms',
  },
  components: {
    heading: {
      base: { fontFamily: 'var(--font-family-body)', fontWeight: '600' },
      'level:1': { fontFamily: 'var(--font-family-heading)', fontWeight: '500' },
    },
  },
})
