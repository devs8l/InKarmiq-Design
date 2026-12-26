// @ts-check
// Places: the full city list (~1 MB gzip) is loaded only when needed, through the TanStack Query client, so it is
// downloaded once and shared by every place search on the page.
import { queryClient, queryKeys } from './query.js';

/** @typedef {{ name: string, lat: number, lng: number }} Place */

/** @returns {Promise<Place[]>} every place; the first call downloads the list, later calls reuse it */
export function loadLocations() {
  return queryClient.fetchQuery({
    queryKey: queryKeys.locations(),
    queryFn: async () => (await import('../data/locations.js')).LOCATIONS,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 2,
  });
}

/** @returns {Place[] | null} the full list if it has loaded, else null (never waits) */
export function loadedLocations() {
  return queryClient.getQueryData(queryKeys.locations()) ?? null;
}

/** Starts loading the full list once the browser is idle, so a search later is instant. */
export function prefetchLocationsWhenIdle() {
  const start = () => { loadLocations().catch(() => {}); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(start, { timeout: 4000 });
  else setTimeout(start, 1500);
}
