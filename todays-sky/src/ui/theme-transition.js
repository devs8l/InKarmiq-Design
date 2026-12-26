// @ts-check
// Switching day and night as a small sunrise or nightfall: the new theme spreads out as a circle from the button
// that was pressed, and a soft halo in the new theme's accent rides its edge.
// Built on the View Transitions API; browsers without it, and visitors who ask for less motion, get the plain
// switch. Styles in theme-transition.css.

import { applyTheme, currentTheme } from '../core/theme.js';

const DURATION = 650;

/**
 * Switches the theme, animating from `origin` when possible. Returns the new theme straight away.
 * @param {Element | null} [origin] the control that was pressed
 * @returns {'light' | 'dark'}
 */
export function toggleThemeFrom(origin) {
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  const doc = /** @type {Document & {startViewTransition?: (cb: () => void) => {finished: Promise<void>}}} */ (document);
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || calm) {
    applyTheme(next);
    return next;
  }

  const rect = origin?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : 0;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;
  root.style.setProperty('--tt-x', `${x}px`);
  root.style.setProperty('--tt-y', `${y}px`);
  root.style.setProperty('--tt-r', `${radius}px`);
  root.style.setProperty('--tt-duration', `${DURATION}ms`);
  root.dataset.themeSwitch = next === 'dark' ? 'night' : 'day';

  // The halo only exists in the new state, so the transition gives it its own layer to grow.
  const halo = document.createElement('div');
  halo.className = 'ui-theme-halo';
  halo.setAttribute('aria-hidden', 'true');

  const transition = doc.startViewTransition(() => {
    applyTheme(next);
    document.body.append(halo);
  });
  setTimeout(() => halo.classList.add('is-done'), DURATION - 30);
  transition.finished.finally(() => {
    halo.remove();
    delete root.dataset.themeSwitch;
  });
  return next;
}
