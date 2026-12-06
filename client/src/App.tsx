import { LinkProvider } from '@astryxdesign/core/Link'
import { Theme } from '@astryxdesign/core/theme'
import { RouterProvider } from 'react-router-dom'
import { RouterLink } from './app/RouterLink.tsx'
import { router } from './app/router.tsx'
import { QueryProvider } from './lib/query.tsx'
import { careStaffTheme } from './ui/theme/index.ts'

/**
 * Root: Query client, the CARE Staff theme (light only; the portal layout
 * nests the CARE Portal theme), router-aware Astryx links.
 */
export default function App() {
  return (
    <QueryProvider>
      <Theme theme={careStaffTheme} mode="light">
        <LinkProvider component={RouterLink}>
          <RouterProvider router={router} />
        </LinkProvider>
      </Theme>
    </QueryProvider>
  )
}
