// @ts-check
// The languages the transits app speaks, and the visitor's saved choice. Adding a language starts here
// (docs/guides/adding-a-language.md). The kundali page keeps its own two-language list.
import { KEYS, readChoice, writeString } from '../storage.js';

export const LANG_CODES = Object.freeze(['en', 'hi', 'ta', 'te', 'kn', 'bn', 'pa', 'mr', 'gu']);

/** The saved language, or English. */
export function readSavedLanguage() {
  return readChoice(KEYS.lang, LANG_CODES, 'en');
}

/**
 * Remember the language; if storage is blocked the choice simply isn't remembered.
 * @param {string} lang
 */
export function saveLanguage(lang) {
  writeString(KEYS.lang, lang);
}
