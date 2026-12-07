import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api.ts'

const listKey = (path: string) => ['catalogs', path] as const

/** `GET /api/ports` and the other catalog lists (sorted by name on the server). */
export function useCatalogList<T>(path: string) {
  return useQuery({ queryKey: listKey(path), queryFn: () => api<T[]>('GET', path) })
}

/** POST without an id, PATCH with one; refreshes the list on success. */
export function useSaveCatalog<T>(path: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: Record<string, unknown> }) =>
      id == null ? api<T>('POST', path, body) : api<T>('PATCH', `${path}/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: listKey(path) }),
  })
}
