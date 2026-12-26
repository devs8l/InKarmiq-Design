// @ts-check
// One way to search places, used by every city field (transits header, birth form): ranked so the place people
// mean comes first ("Indo" → Indore before Indooroopilly), and a best guess of the standard time zone of a place.
// Pure functions: the list itself comes from src/core/places.js.

/** @typedef {{ name: string, lat: number, lng: number }} Place */

/** @param {string} value */
const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** @param {Place} place */
export const cityOf = (place) => place.name.split(',')[0].trim();

/** @param {Place} place */
export const countryOf = (place) => {
  const parts = place.name.split(',');
  return parts.length > 1 ? parts[parts.length - 1].trim() : '';
};

const INDIA = /^(india|in)$/i;

/** @typedef {{ place: Place, city: string, full: string, words: string[], india: boolean }} Entry */

/** Normalized once per list (the full list has ~70,000 places), so each keystroke only compares strings. */
/** @type {WeakMap<readonly Place[], Entry[]>} */
const indexes = new WeakMap();

/** @param {readonly Place[]} places */
function indexOf(places) {
  let index = indexes.get(places);
  if (!index) {
    index = places.map((place) => {
      const city = normalize(cityOf(place));
      return { place, city, full: normalize(place.name), words: city.split(' '), india: INDIA.test(countryOf(place)) };
    });
    indexes.set(places, index);
  }
  return index;
}

/**
 * Lower is better; Infinity means no match.
 * @param {Entry} e
 * @param {string} query normalized
 * @param {Set<string>} popular names of the popular places
 */
function score(e, query, popular) {
  let base;
  if (e.city === query) base = 0;
  else if (e.full === query) base = 1;
  else if (e.city.startsWith(query)) base = 2;
  else if (e.words.some((word) => word.startsWith(query))) base = 3;
  else if (e.full.startsWith(query)) base = 4;
  else if (e.city.includes(query)) base = 5;
  else if (e.full.includes(query)) base = 6;
  else return Infinity;
  const boost = (e.india ? 1 : 0) + (popular.has(e.place.name) ? 1.5 : 0);
  return base - boost + e.city.length / 1000; // shorter names first among equals
}

/**
 * @param {string} query what the visitor typed
 * @param {readonly Place[]} places the list to search
 * @param {{ limit?: number, popular?: readonly Place[] }} [options]
 * @returns {Place[]} best matches first
 */
export function rankPlaces(query, places, { limit = 12, popular = [] } = {}) {
  const q = normalize(query);
  if (!q) return popular.slice(0, limit);
  const popularNames = new Set(popular.map((p) => p.name));
  /** @type {{ place: Place, s: number }[]} */
  const hits = [];
  for (const entry of indexOf(places)) {
    const s = score(entry, q, popularNames);
    if (s !== Infinity) hits.push({ place: entry.place, s });
  }
  hits.sort((a, b) => a.s - b.s);
  /** @type {Place[]} */
  const out = [];
  const seen = new Set();
  for (const { place } of hits) {
    if (seen.has(place.name)) continue;
    seen.add(place.name);
    out.push(place);
    if (out.length >= limit) break;
  }
  return out;
}

// Countries with one standard time (minutes east of UTC). Others are guessed from longitude.
const COUNTRY_OFFSET = {
  india: 330, in: 330, it: 60, italy: 60, fr: 60, france: 60, de: 60, germany: 60, es: 60, spain: 60, nl: 60,
  gb: 0, uk: 0, uae: 240, nepal: 345, 'sri lanka': 330, pakistan: 300, bangladesh: 360, singapore: 480,
  china: 480, japan: 540, 'south korea': 540, thailand: 420, turkey: 180, 'saudi arabia': 180, egypt: 120,
  'south africa': 120, argentina: -180,
};

/**
 * The standard (not summer) time zone of a place, as minutes east of UTC, rounded to half hours when guessed.
 * @param {Place} place
 * @returns {{ minutes: number, guessed: boolean }}
 */
export function standardOffsetOf(place) {
  const known = COUNTRY_OFFSET[/** @type {keyof typeof COUNTRY_OFFSET} */ (countryOf(place).toLowerCase())];
  if (known !== undefined) return { minutes: known, guessed: false };
  return { minutes: Math.round((place.lng / 15) * 2) * 30, guessed: true };
}
