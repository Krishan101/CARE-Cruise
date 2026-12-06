import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { isApiError } from './api.ts'

/**
 * One QueryClient for the app. No retries for answers that won't change on a
 * retry (4xx, 501); one retry for network errors and 502+.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, e) => count < 1 && isApiError(e) && (e.code === 'NETWORK' || e.status >= 502),
    },
    mutations: { retry: false },
  },
})

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
