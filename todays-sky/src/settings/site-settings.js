// Site switches admins set from /admin (backend: convex/settings.ts), applied live on open pages.
// Each hidden part gets a class on <html> (OFF_CLASSES) that calm.css uses to hide it.
// The last value seen is kept in localStorage, and an inline script in transits/index.html applies it before the
// first paint, so a hidden part doesn't flash on the next visit. With no backend configured, or before it
// answers the first time, everything stays visible.
import { KEYS, browserStorage } from '../core/storage.js';
import { convexConfig } from '../analytics/config.js';

export const STORAGE_KEY = KEYS.siteSettings;
export const OFF_CLASSES = Object.freeze({ dataTab: 'data-tab-off', dailyDelta: 'daily-delta-off' });

/** Only an explicit `false` hides anything: a missing or broken value leaves the site as it always was. */
export function parseSettings(value) {
  return Object.fromEntries(Object.keys(OFF_CLASSES).map((key) => [key, value?.[key] !== false]));
}

export function readSiteSettings(storage = browserStorage()) {
  try {
    return parseSettings(JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return parseSettings(null);
  }
}

function saveSiteSettings(settings, storage) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* not remembered; fine */ }
}

/** Puts each switch's class on <html> (or the element given): present when that part is hidden. */
export function applyVisibilityClasses(settings, root = document.documentElement) {
  for (const [key, cls] of Object.entries(OFF_CLASSES)) root.classList.toggle(cls, !settings[key]);
}

/**
 * Calls onChange with { dataTab, dailyDelta } now (from the cache) and again every time an admin changes a
 * switch. The Convex client is loaded only here, after the page is up, so it adds nothing to the first load.
 * Returns a function that stops watching.
 */
export function watchSiteSettings(onChange, { storage = browserStorage(), config = convexConfig() } = {}) {
  onChange(readSiteSettings(storage));
  if (!config.url) return () => {};

  let stopped = false;
  let stop = () => {};
  Promise.all([import('convex/browser'), import('../../convex/_generated/api.js')])
    .then(([{ ConvexClient }, { api }]) => {
      if (stopped) return;
      const client = new ConvexClient(config.url);
      const unsubscribe = client.onUpdate(
        api.settings.visibility,
        {},
        (value) => {
          const settings = parseSettings(value);
          saveSiteSettings(settings, storage);
          onChange(settings);
        },
        (error) => console.warn('Site settings unavailable', error),
      );
      stop = () => { unsubscribe(); client.close(); };
    })
    .catch((error) => console.warn('Site settings unavailable', error));

  return () => { stopped = true; stop(); };
}
