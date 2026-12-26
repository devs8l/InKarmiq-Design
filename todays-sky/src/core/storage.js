// @ts-check
// The one place that touches browser storage (rule 7.1). Every key the site keeps is listed in KEYS; the names are
// frozen (tests/storage-contract.test.js, docs/data/storage.md). Helpers never throw: in private mode, with storage
// blocked or full, reads return null and writes return false, and the site carries on without remembering.
// Functions take an optional `storage` (anything with getItem/setItem/removeItem) so tests can pass a fake.

/** Storage keys. Never rename one: visitors' saved values would be lost. */
export const KEYS = Object.freeze({
  /** UI language code (transits and kundali pages). */
  lang: 'inkarmiq-lang',
  /** JSON { dataTab?, dailyDelta? }: last admin visibility settings (also read by the inline script in transits/index.html). */
  siteSettings: 'inkarmiq-site-settings',
  /** 'celestial' | 'classic'. */
  wheelVersion: 'inkarmiq-wheel-version',
  /** JSON birth details. PERSONAL: never leaves the browser. */
  birth: 'inkarmiq-birth-v1',
  /** '1' | '0': Daily Delta card unfolded. */
  deltaOpen: 'inkarmiq-delta-open',
  startGuide: 'inkarmiq-start-guide',
  /** 'light' | 'dark': the chosen theme, on every page (also read by the pre-paint script in each page's head). */
  theme: 'inkarmiq-mode',
  /** 'male' | 'female': which karaka the kundali page reads. */
  patrikaGender: 'inkarmiq-patrika-gender',
  /** Blog language mode. */
  blogLang: 'inkarmiq-blog-lang',
  /** Prefix: + feed URL → cached blog feed response. */
  blogFeedPrefix: 'inkarmiq-blog-feed:',
  /** Random anonymous visitor id sent with analytics events. */
  visitorId: 'inkarmiq-vid',
  /** Admin session token. PERSONAL. */
  adminToken: 'inkarmiq-admin-token',
  /** Admin refresh token. PERSONAL. */
  adminRefresh: 'inkarmiq-admin-refresh',
});

/** Keys holding personal data: cleared by clearPersonal(). */
export const PERSONAL_KEYS = Object.freeze([KEYS.birth, KEYS.adminToken, KEYS.adminRefresh]);

/**
 * @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void, removeItem?(key: string): void }} StorageLike
 */

/** @returns {StorageLike | null} the browser's localStorage, or null where there is none or it is blocked */
export function browserStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {StorageLike | null} [storage]
 * @returns {string | null}
 */
export function readString(key, storage = browserStorage()) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {string} value
 * @param {StorageLike | null} [storage]
 * @returns {boolean} whether it was saved
 */
export function writeString(key, value, storage = browserStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} key
 * @param {StorageLike | null} [storage]
 */
export function removeKey(key, storage = browserStorage()) {
  try {
    storage?.removeItem?.(key);
  } catch {
    // Nothing stored or storage blocked: nothing to remove.
  }
}

/**
 * @param {string} key
 * @param {StorageLike | null} [storage]
 * @returns {unknown} the parsed value, or null if missing or not valid JSON
 */
export function readJSON(key, storage = browserStorage()) {
  const raw = readString(key, storage);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {unknown} value
 * @param {StorageLike | null} [storage]
 * @returns {boolean} whether it was saved
 */
export function writeJSON(key, value, storage = browserStorage()) {
  return writeString(key, JSON.stringify(value), storage);
}

/**
 * Reads a string that must be one of `allowed`; anything else gives `fallback`.
 * @template {string} T
 * @param {string} key
 * @param {readonly T[]} allowed
 * @param {T} fallback
 * @param {StorageLike | null} [storage]
 * @returns {T}
 */
export function readChoice(key, allowed, fallback, storage = browserStorage()) {
  const value = readString(key, storage);
  return allowed.includes(/** @type {T} */ (value)) ? /** @type {T} */ (value) : fallback;
}

/** Removes every key that holds personal data (birth details, admin session). */
export function clearPersonal(storage = browserStorage()) {
  for (const key of PERSONAL_KEYS) removeKey(key, storage);
}
