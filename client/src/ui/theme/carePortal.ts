import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

// Hallmark theme Loom (ecru colourway), applied at app scope (DESIGN.md §System).
const PAPER = 'oklch(95.5% 0.014 85)'
const PAPER_2 = 'oklch(92% 0.022 84)'
const INK = 'oklch(21% 0.012 60)'
const MUTED = 'oklch(46% 0.014 62)'
const RULE = 'oklch(83% 0.022 84)'
const INDIGO = 'oklch(34% 0.115 267)'
const INDIGO_2 = 'oklch(43% 0.125 267)'
const pair = (v: string) => [v, v] as [string, string]

/**
 * CARE Portal: Loom. Ecru paper with sand steps, warm near-black ink, Libre
 * Caslon Display for page titles over Hanken Grotesk, thin rules, square
 * corners, no shadows, one deep indigo as a fill or a line, never a wash.
 * Caslon breaks up under 32px, so only level-1 headings take it.
 */
export const carePortalTheme = defineTheme({
  name: 'care-portal',
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: { family: 'Hanken Grotesk', fallbacks: SANS },
    heading: { family: 'Libre Caslon Display', fallbacks: '"Libre Caslon Text", Georgia, serif' },
  },
  tokens: {
    '--color-background-body': pair(PAPER),
    '--color-background-surface': pair(PAPER),
    '--color-background-card': pair(PAPER),
    '--color-background-popover': pair(PAPER),
    '--color-background-muted': pair(PAPER_2),
    '--color-text-primary': pair(INK),
    '--color-text-secondary': pair(MUTED),
    '--color-border': pair(RULE),
    '--color-border-emphasized': pair(INK),
    '--color-border-control': pair(RULE),
    '--color-accent': pair(INDIGO),
    '--color-text-accent': pair(INDIGO_2),
    '--color-icon-accent': pair(INDIGO),
    '--color-on-accent': pair(PAPER),
    '--color-accent-muted': pair(PAPER_2),
    // Flat: depth is a paper step, nothing casts a shadow; square everywhere.
    '--shadow-low': 'none',
    '--shadow-med': 'none',
    '--shadow-high': 'none',
    '--radius-inner': '0px',
    '--radius-element': '0px',
    '--radius-container': '0px',
    '--radius-page': '0px',
    '--duration-fast': '120ms',
  },
  components: {
    heading: {
      base: { fontFamily: 'var(--font-family-body)', fontWeight: '500' },
      'level:1': { fontFamily: 'var(--font-family-heading)', fontWeight: '400', letterSpacing: '-0.01em' },
    },
    button: { base: { borderRadius: '0px' } },
  },
})
