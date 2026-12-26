// @ts-check
// Site-wide settings that aren't secrets (rule 7.5). Backend and blog addresses still live in src/analytics/config.js
// and src/blog/config.js; they move here as those features are split (plan Phase 5).

/** Cache lifetimes for TanStack Query, in milliseconds. */
export const CACHE_TIMES = Object.freeze({
  /** Default: data is fresh for 5 minutes. */
  default: 5 * 60_000,
});
