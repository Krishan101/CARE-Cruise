import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

/**
 * CARE Staff — DESIGN.md §System. Neutral with one deep-blue accent (blue 40).
 * Light mode only for v1; tokens stay [light, dark] pairs so dark can follow.
 * Focus ring reads --color-accent, so it follows the override.
 */
export const careStaffTheme = defineTheme({
  name: 'care-staff',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#005cb8', '#005cb8'],
    '--color-text-accent': ['#005cb8', '#005cb8'],
    '--color-icon-accent': ['#005cb8', '#005cb8'],
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-accent-muted': ['#e8f2ff', '#e8f2ff'],
    // Headings use one weight (600).
    '--text-heading-3-weight': '600',
    '--text-heading-4-weight': '600',
    '--text-heading-5-weight': '600',
    '--text-heading-6-weight': '600',
    // Colour, background and opacity transitions run at 120ms.
    '--duration-fast': '120ms',
  },
  components: {
    // Sidebar 248px (DESIGN.md §Spacing).
    'side-nav': { base: { width: '248px' } },
    // Sticky table header in the supporting style.
    'table-header-cell': {
      base: {
        position: 'sticky',
        top: '0',
        zIndex: '1',
        backgroundColor: 'var(--color-background-surface)',
      },
    },
  },
})
