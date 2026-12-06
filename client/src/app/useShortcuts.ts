import { useEffect } from 'react'
import { PAGE_SEARCH_CLASS } from '../ui/DataTable.tsx'

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Console-wide keys (DESIGN.md §Keyboard): Ctrl/Cmd+K opens the command bar;
 * `/` focuses the page search. Esc is handled by each Drawer / palette.
 */
export function useShortcuts(openCommandBar: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openCommandBar()
        return
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) {
        const input = document.querySelector<HTMLInputElement>(`.${PAGE_SEARCH_CLASS} input`)
        if (input) {
          e.preventDefault()
          input.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openCommandBar])
}
