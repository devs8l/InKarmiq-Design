// Anonymous usage counts: page views and kundali events. Never birth details.
// Each event carries only its name, the page path, an optional source, the
// referring site's host and a random visitor id kept in localStorage.
import { KEYS } from '../core/storage.js';

export const EVENTS = Object.freeze(['page_view', 'kundali_created', 'kundali_removed', 'kundali_example']);

const VISITOR_KEY = KEYS.visitorId;
const VISITOR_PATTERN = /^[a-z0-9]{16}$/;
const PROD_HOST = /^(?:www\.)?inkarmiq\.com$/;
const MAX_PAGE = 120;
const MAX_FIELD = 100;
const TRACK_PATH = '/track'; // convex/http.ts; the server checks every field again (convex/lib/events.ts)

export function pageKey(pathname) {
  const clean = String(pathname || '/').split(/[?#]/)[0].replace(/\/+$/, '');
  return (clean || '/').slice(0, MAX_PAGE);
}

export function refHost(referrer, ownHost) {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname;
    return host && host !== ownHost ? host.slice(0, MAX_FIELD) : null;
  } catch {
    return null;
  }
}

export function isTrackable({ hostname, doNotTrack, config }) {
  if (!config?.siteUrl) return false;
  if (doNotTrack === '1' || doNotTrack === 'yes') return false;
  return PROD_HOST.test(String(hostname || ''));
}

export function makeVisitorId() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}

export function buildEvent(name, { page, source = null, ref = null, visitor } = {}) {
  if (!EVENTS.includes(name)) return null;
  return Object.freeze({
    event: name,
    page: pageKey(page),
    source: source ? String(source).slice(0, 20) : null,
    ref: ref ? String(ref).slice(0, MAX_FIELD) : null,
    visitor,
  });
}

function readVisitor(storage) {
  try {
    const saved = storage.getItem(VISITOR_KEY);
    if (saved && VISITOR_PATTERN.test(saved)) return saved;
    const fresh = makeVisitorId();
    storage.setItem(VISITOR_KEY, fresh);
    return fresh;
  } catch {
    return makeVisitorId();
  }
}

// JSON sent as text/plain (no Content-Type header) is a "simple" cross-origin request: no preflight round trip,
// and keepalive lets it finish while the page unloads.
export async function sendToConvex(config, body, fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(`${config.siteUrl}${TRACK_PATH}`, {
    method: 'POST',
    keepalive: true,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`analytics event failed: ${res.status}`);
}

export function createTracker({ env, storage, send = sendToConvex }) {
  let visitor = null;
  let referrerUsed = false;

  async function track(name, { source = null } = {}) {
    if (!isTrackable(env)) return false;
    visitor = visitor ?? readVisitor(storage);
    const ref = referrerUsed ? null : refHost(env.referrer, env.hostname);
    referrerUsed = true;
    const body = buildEvent(name, { page: env.pathname, source, ref, visitor });
    if (!body) return false;
    try {
      await send(env.config, body);
      return true;
    } catch {
      // Analytics is best effort: an offline or blocked request must never break the page.
      return false;
    }
  }

  return Object.freeze({ track, pageView: () => track('page_view') });
}
