// Browser entry for analytics: one tracker per page, wired to the real window.
import { browserStorage } from '../core/storage.js';
import { createTracker } from './track.js';
import { convexConfig } from './config.js';

function browserEnv() {
  if (typeof window === 'undefined') return { hostname: '', config: null };
  return {
    hostname: window.location.hostname,
    pathname: window.location.pathname,
    referrer: document.referrer,
    doNotTrack: navigator.doNotTrack ?? window.doNotTrack ?? null,
    config: convexConfig(),
  };
}

const tracker = createTracker({
  env: browserEnv(),
  storage: browserStorage(),
});

export const track = tracker.track;
export const trackPageView = tracker.pageView;
