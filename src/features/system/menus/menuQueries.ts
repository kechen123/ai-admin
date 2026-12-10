import { fetchMenus } from './menusApi'

export const menuDirectoryKey = 'demo-menus'

export const allMenusQuery = {
  queryKey: [menuDirectoryKey, 'all'],
  queryFn: ({ signal }: { signal: AbortSignal }) => fetchMenus(signal),
  retry: false as const,
}
