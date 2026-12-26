// @ts-check
// The site's city picker: type, see the best matches (src/core/place-search.js), pick with a click, a tap or the
// arrow keys and Enter. The full list loads on first use with a quiet loading row; typing a city's exact name and
// moving on picks it too, so nobody is told "pick a place" after typing one.
import { popover } from './popover.js';
import { iconElement } from '../assets/icons.js';
import { uiWord } from './i18n.js';
import { loadLocations, loadedLocations } from '../core/places.js';
import { cityOf, countryOf, rankPlaces } from '../core/place-search.js';

/** @typedef {import('../core/place-search.js').Place} Place */

let uid = 0;


/**
 * @param {{ name: string, value?: string, lang?: string, label: string, placeholder?: string,
 *   popular?: readonly Place[], onPick?: (place: Place | null) => void }} options
 * @returns {{ element: HTMLElement, input: HTMLInputElement, picked: () => Place | null, setPlace: (p: Place | null) => void }}
 */
export function createPlaceField({ name, value = '', lang = 'en', label, placeholder, popular = [], onPick }) {
  const id = `ui-place-${(uid += 1)}`;
  const element = document.createElement('div');
  element.className = 'ui-place';
  const input = document.createElement('input');
  input.type = 'text';
  input.name = name;
  input.value = value;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = placeholder ?? uiWord('searchCity', lang);
  input.className = 'ui-input';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-label', label);
  element.append(iconElement('pin', 'ui-field-icon'), input);

  const list = document.createElement('ul');
  list.className = 'ui-list ui-place-list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  input.setAttribute('aria-controls', list.id);
  const panel = popover(input, list, { minWidth: 240 });

  /** @type {Place | null} */
  let picked = null;
  /** @type {Place[]} */
  let results = [];
  let active = -1;

  /** @param {number} i */
  const setActive = (i) => {
    active = i;
    [...list.querySelectorAll('[role="option"]')].forEach((item, n) => item.classList.toggle('is-active', n === i));
    const item = list.querySelector(`#${id}-opt-${i}`);
    if (item) { input.setAttribute('aria-activedescendant', item.id); item.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  };

  /** @param {string} cls @param {string} text */
  const note = (cls, text) => {
    const li = document.createElement('li');
    li.className = cls;
    li.setAttribute('role', 'presentation');
    li.textContent = text;
    return li;
  };

  const show = () => {
    const q = input.value.trim();
    const loading = !loadedLocations();
    results = rankPlaces(q, loadedLocations() ?? popular, { popular, limit: 8 });
    const items = results.map((place, i) => {
      const li = document.createElement('li');
      li.id = `${id}-opt-${i}`;
      li.setAttribute('role', 'option');
      li.dataset.index = String(i);
      const city = document.createElement('span');
      city.className = 'ui-place-city';
      city.textContent = cityOf(place);
      const country = document.createElement('span');
      country.className = 'ui-place-country';
      country.textContent = countryOf(place);
      li.append(city, country);
      return li;
    });
    if (loading && q) items.push(note('ui-list-note ui-loading', uiWord('loadingPlaces', lang)));
    else if (!items.length && q) items.push(note('ui-list-note', uiWord('noPlace', lang)));
    list.replaceChildren(...items);
    if (!items.length) { panel.close(); return; }
    panel.open();
    panel.reposition();
    setActive(results.length && q ? 0 : -1);
  };

  /** @param {Place | null} place */
  const choose = (place) => {
    picked = place;
    if (place) input.value = place.name;
    panel.close();
    onPick?.(place);
  };

  input.addEventListener('focus', () => {
    loadLocations().then(() => { if (document.activeElement === input && panel.isOpen()) show(); }).catch(() => {});
  });
  input.addEventListener('input', () => {
    if (picked) { picked = null; onPick?.(null); }
    show();
    if (!loadedLocations()) loadLocations().then(() => { if (document.activeElement === input) show(); }).catch(() => {});
  });
  input.addEventListener('click', () => { if (!panel.isOpen() && !picked) show(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!panel.isOpen()) show(); else setActive(Math.min(results.length - 1, active + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
    else if (e.key === 'Enter' && panel.isOpen()) {
      e.preventDefault(); // pick, don't submit the form
      if (results[active]) choose(results[active]);
    }
  });
  // mousedown, not click: it fires before the input loses focus, so a tap always counts.
  list.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const item = /** @type {HTMLElement} */ (e.target).closest('[role="option"]');
    if (item instanceof HTMLElement) choose(results[Number(item.dataset.index)]);
  });
  input.addEventListener('blur', () => {
    setTimeout(() => {
      if (document.activeElement === input) return;
      panel.close();
      const q = input.value.trim().toLowerCase();
      const exact = results.find((p) => cityOf(p).toLowerCase() === q || p.name.toLowerCase() === q);
      if (!picked && exact) choose(exact);
    }, 120);
  });

  return {
    element,
    input,
    picked: () => picked,
    setPlace: (place) => { picked = place; input.value = place?.name ?? ''; },
  };
}
