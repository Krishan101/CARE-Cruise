import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

// Hallmark theme Refract (pool colourway), applied at app scope (DESIGN.md §System):
// the theme lends palette, faces, radius and surfaces; layout and density stay the console's.
// The live water light is a marketing-page surface and is left out: in a console motion is state only.
const PAPER = 'oklch(98.2% 0.006 95)'
const PAPER_3 = 'oklch(93.6% 0.008 95)'
const LIGHT = 'oklch(99.7% 0.004 95)'
const INK = 'oklch(23% 0.035 245)'
const MUTED = 'oklch(47% 0.025 240)'
const RULE = 'oklch(89.5% 0.008 230)'
const ACCENT = 'oklch(50% 0.12 234)'
const ACCENT_HI = 'oklch(44% 0.12 236)'
const ACCENT_INK = 'oklch(99% 0.003 95)'
const ACCENT_SOFT = 'oklch(94% 0.025 220)'
const SHADE = 'oklch(95.2% 0.018 212)'
const pair = (v: string) => [v, v] as [string, string]

/**
 * CARE Staff: Refract. Sunlit paper, deep pool-blue ink, one water-blue signal,
 * Funnel Display heads at a light weight over Funnel Sans, pill controls,
 * white wells, shadows tinted by the water and falling from one sun.
 * Light mode only for v1.
 */
export const careStaffTheme = defineTheme({
  name: 'care-staff',
  extends: neutralTheme,
  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: { family: 'Funnel Sans', fallbacks: SANS },
    heading: { family: 'Funnel Display', fallbacks: SANS },
  },
  tokens: {
    // Surfaces: the shell on paper-2, the work on paper, wells and popovers white.
    '--color-background-body': pair(PAPER),
    '--color-background-surface': pair(PAPER),
    '--color-background-card': pair(LIGHT),
    '--color-background-popover': pair(LIGHT),
    '--color-background-muted': pair(PAPER_3),
    '--color-text-primary': pair(INK),
    '--color-text-secondary': pair(MUTED),
    '--color-border': pair(RULE),
    '--color-border-emphasized': pair('oklch(84% 0.012 230)'),
    '--color-border-control': pair('oklch(78% 0.016 232)'),
    // One water signal: the primary action, the current selection, focus, links.
    '--color-accent': pair(ACCENT),
    '--color-text-accent': pair(ACCENT_HI),
    '--color-icon-accent': pair(ACCENT),
    '--color-on-accent': pair(ACCENT_INK),
    '--color-accent-muted': pair(ACCENT_SOFT),
    // Shadows carry the water's tint and fall down and right from one sun.
    '--color-shadow': pair('oklch(52% 0.09 220 / 0.18)'),
    '--shadow-low': '2px 3px 6px -2px oklch(40% 0.05 230 / 0.12), 6px 10px 20px -12px oklch(52% 0.09 220 / 0.28)',
    '--shadow-med': '2px 3px 6px -2px oklch(40% 0.05 230 / 0.12), 18px 28px 48px -26px oklch(52% 0.09 220 / 0.38)',
    '--shadow-high': '4px 6px 12px -4px oklch(40% 0.05 230 / 0.14), 28px 40px 70px -30px oklch(60% 0.11 212 / 0.45)',
    // Radius: wells inside panels; controls are pills (components below).
    '--radius-inner': '8px',
    '--radius-element': '12px',
    '--radius-container': '22px',
    // Colour, background and opacity transitions run at 120ms.
    '--duration-fast': '120ms',
  },
  components: {
    // Heads: Funnel Display 400 at the page-title sizes, 500 on the small working heads.
    heading: {
      base: { fontWeight: '500', letterSpacing: '-0.01em' },
      'level:1': { fontWeight: '400', letterSpacing: '-0.032em' },
      'level:2': { fontWeight: '400', letterSpacing: '-0.025em' },
    },
    button: { base: { borderRadius: 'var(--radius-full)' } },
    // Sidebar 248px (DESIGN.md §Spacing), on the pool's shade: the one place the water shows.
    'side-nav': { base: { width: '248px' } },
    'app-shell-sidenav': {
      base: { backgroundColor: SHADE, boxShadow: `inset -1px 0 0 ${RULE}` },
    },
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
