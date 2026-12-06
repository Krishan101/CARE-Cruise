import { Kbd } from '@astryxdesign/core/Kbd'

/**
 * A keyboard shortcut as keycaps. `mod` shows Ctrl on Windows and Cmd on a Mac.
 * Only shows the keys; the page listens for the shortcut itself.
 * Usage: `<KeyHint keys="mod+k" />`, `<KeyHint keys="/" />`
 */
export function KeyHint({ keys }: { keys: string }) {
  return <Kbd keys={keys} />
}
