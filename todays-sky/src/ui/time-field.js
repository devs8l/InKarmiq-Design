// @ts-check
// The site's time picker: hour and minute dropdowns and an AM/PM switch, the way people read a birth certificate.
// A hidden input carries 24-hour HH:MM for forms ("" until both hour and minute are chosen).
import { enhanceSelect } from './select.js';
import { uiWord } from './i18n.js';

/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {{ name: string, value?: string, lang?: string, label: string, onChange?: (value: string) => void }} options
 * @returns {{ element: HTMLElement, input: HTMLInputElement, setValue: (v: string) => void }}
 */
export function createTimeField({ name, value = '', lang = 'en', label, onChange }) {
  const element = document.createElement('div');
  element.className = 'ui-time';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', label);
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = name;

  const hour = document.createElement('select');
  hour.add(new Option(uiWord('hour', lang), ''));
  for (let h = 1; h <= 12; h += 1) hour.add(new Option(String(h), String(h)));
  const minute = document.createElement('select');
  minute.add(new Option(uiWord('minute', lang), ''));
  for (let m = 0; m < 60; m += 1) minute.add(new Option(pad(m), String(m)));

  const period = document.createElement('div');
  period.className = 'ui-seg';
  period.setAttribute('role', 'group');
  /** @type {Record<'am' | 'pm', HTMLButtonElement>} */
  const halves = /** @type {any} */ ({});
  for (const half of /** @type {const} */ (['am', 'pm'])) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = uiWord(half, lang);
    b.dataset.half = half;
    halves[half] = b;
    period.append(b);
  }

  const sep = document.createElement('span');
  sep.className = 'ui-time-sep';
  sep.textContent = ':';
  sep.setAttribute('aria-hidden', 'true');
  element.append(input, hour, sep, minute, period);
  enhanceSelect(hour, { label: `${label}: ${uiWord('hour', lang)}` });
  enhanceSelect(minute, { label: `${label}: ${uiWord('minute', lang)}` });

  let half = 'am';
  /** @param {string} h */
  const setHalf = (h) => {
    half = h;
    halves.am.setAttribute('aria-pressed', String(h === 'am'));
    halves.pm.setAttribute('aria-pressed', String(h === 'pm'));
  };

  const compose = () => {
    if (!hour.value || minute.value === '') return '';
    const h12 = Number(hour.value) % 12;
    return `${pad(half === 'pm' ? h12 + 12 : h12)}:${pad(Number(minute.value))}`;
  };

  const update = () => {
    input.value = compose();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    onChange?.(input.value);
  };

  /** @param {string} v HH:MM, 24-hour */
  const setValue = (v) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v || '');
    if (!m) { hour.value = ''; minute.value = ''; setHalf('am'); input.value = ''; return; }
    const h = Number(m[1]);
    hour.value = String(h % 12 === 0 ? 12 : h % 12);
    minute.value = String(Number(m[2]));
    setHalf(h >= 12 ? 'pm' : 'am');
    input.value = compose();
  };

  hour.addEventListener('change', update);
  minute.addEventListener('change', update);
  period.addEventListener('click', (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-half]');
    if (!(b instanceof HTMLElement)) return;
    setHalf(b.dataset.half ?? 'am');
    update();
  });

  setValue(value);
  return { element, input, setValue };
}
