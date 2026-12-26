// @ts-check
// Day / night theme, the same on every page and remembered until the visitor changes it. The page's inline
// pre-paint script applies the saved choice (day theme on a first visit) before anything is drawn; this module
// reads and changes it afterwards.
import { KEYS, writeString } from './storage.js';

/** @returns {'light' | 'dark'} */
export function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** @param {'light' | 'dark'} theme */
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  writeString(KEYS.theme, theme);
}

/** @returns {'light' | 'dark'} the new theme */
export function toggleTheme() {
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  applyTheme(next);
  return next;
}
