// @ts-check
// The one TanStack Query client (rule 7.2, ADR 0003). Data the site fetches or loads lazily goes through it, so
// caching, de-duplication and retries are set in one place. Persisting queries across visits
// (@tanstack/query-persist-client-core) is added with the first query that needs it.
import { QueryClient } from '@tanstack/query-core';
import { CACHE_TIMES } from './config.js';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: CACHE_TIMES.default,
      retry: 1,
      refetchOnWindowFocus: false, // nothing re-runs behind the visitor's back
      refetchOnReconnect: false,
    },
  },
});

/** Every query key in one place. */
export const queryKeys = Object.freeze({
  locations: () => /** @type {const} */ (['locations']),
});
