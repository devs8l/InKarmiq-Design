// @ts-check
// The site's date picker: a button showing the date, opening a calendar with month and year dropdowns (so a
// birth year is two taps away, not forty "previous" clicks). A hidden input carries YYYY-MM-DD for forms.
// Keyboard: arrows move a day/week, PageUp/PageDown a month, Enter picks, Escape closes.
import { popover } from './popover.js';
import { iconElement } from '../assets/icons.js';
import { enhanceSelect } from './select.js';
import { intlLocale, uiWord } from './i18n.js';

/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');
/** @param {Date} d */
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** @param {string} s */
const parse = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};



/**
 * @param {{ name: string, value?: string, min?: string, max?: string, lang?: string, label: string,
 *   openAt?: string, onChange?: (value: string) => void }} options openAt: month shown when no date is set yet
 * @returns {{ element: HTMLElement, input: HTMLInputElement, setValue: (v: string) => void, button: HTMLButtonElement }}
 */
export function createDateField({ name, value = '', min = '1900-01-01', max, lang = 'en', label, openAt, onChange }) {
  const minDate = /** @type {Date} */ (parse(min));
  const maxDate = parse(max ?? '') ?? new Date(new Date().getFullYear() + 50, 11, 31);
  const locale = intlLocale(lang);

  const element = document.createElement('div');
  element.className = 'ui-date';
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = name;
  input.value = value;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ui-field-btn';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  const text = document.createElement('span');
  text.className = 'ui-select-text';
  button.append(text, iconElement('calendar', 'ui-field-icon'));
  element.append(input, button);

  const dialog = document.createElement('div');
  dialog.className = 'ui-cal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-label', label);

  const head = document.createElement('div');
  head.className = 'ui-cal-head';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'ui-icon-btn';
  prev.setAttribute('aria-label', uiWord('prevMonth', lang));
  prev.append(iconElement('chevronLeft', 'ui-chevron'));
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'ui-icon-btn';
  next.setAttribute('aria-label', uiWord('nextMonth', lang));
  next.append(iconElement('chevronRight', 'ui-chevron'));
  const monthSelect = document.createElement('select');
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long' });
  for (let m = 0; m < 12; m += 1) monthSelect.add(new Option(monthName.format(new Date(2000, m, 1)), String(m)));
  const yearSelect = document.createElement('select');
  for (let y = maxDate.getFullYear(); y >= minDate.getFullYear(); y -= 1) yearSelect.add(new Option(String(y), String(y)));
  const selects = document.createElement('div');
  selects.className = 'ui-cal-selects';
  selects.append(monthSelect, yearSelect);
  head.append(prev, selects, next);

  const weekdays = document.createElement('div');
  weekdays.className = 'ui-cal-week';
  weekdays.setAttribute('aria-hidden', 'true');
  const dayName = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  for (let d = 0; d < 7; d += 1) {
    const cell = document.createElement('span');
    cell.textContent = dayName.format(new Date(2024, 0, 1 + d)); // 1 Jan 2024 is a Monday
    weekdays.append(cell);
  }
  const grid = document.createElement('div');
  grid.className = 'ui-cal-grid';
  grid.setAttribute('role', 'grid');
  dialog.append(head, weekdays, grid);
  enhanceSelect(monthSelect, { className: 'ui-select-quiet', label: uiWord('month', lang) });
  enhanceSelect(yearSelect, { className: 'ui-select-quiet', label: uiWord('year', lang) });

  const panel = popover(button, dialog, { minWidth: 296 });
  const longDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  /** @type {Date} */
  let view = parse(value) ?? new Date();
  /** @type {Date} */
  let focusDay = view;

  /** @param {Date} d */
  const clamp = (d) => (d < minDate ? minDate : d > maxDate ? maxDate : d);
  const sync = () => {
    const picked = parse(input.value);
    text.textContent = picked ? shortDate.format(picked) : uiWord('pickDate', lang);
    text.classList.toggle('is-placeholder', !picked);
    button.setAttribute('aria-label', `${label}: ${picked ? longDate.format(picked) : uiWord('pickDate', lang)}`);
  };

  const render = (focus = false) => {
    monthSelect.value = String(view.getMonth());
    yearSelect.value = String(view.getFullYear());
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7; // weeks start on Monday
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const picked = input.value;
    const today = iso(new Date());
    const cells = [];
    for (let i = 0; i < lead; i += 1) cells.push(document.createElement('span'));
    for (let d = 1; d <= days; d += 1) {
      const date = new Date(view.getFullYear(), view.getMonth(), d);
      const day = document.createElement('button');
      day.type = 'button';
      day.className = 'ui-day';
      day.textContent = String(d);
      day.dataset.date = iso(date);
      day.setAttribute('aria-label', longDate.format(date));
      day.tabIndex = iso(date) === iso(focusDay) ? 0 : -1;
      if (iso(date) === picked) day.setAttribute('aria-pressed', 'true');
      if (iso(date) === today) day.classList.add('is-today');
      if (date < minDate || date > maxDate) day.disabled = true;
      cells.push(day);
    }
    grid.replaceChildren(...cells);
    prev.disabled = new Date(view.getFullYear(), view.getMonth(), 0) < minDate;
    next.disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) > maxDate;
    if (focus) /** @type {HTMLElement | null} */ (grid.querySelector('[tabindex="0"]'))?.focus();
  };

  /** @param {Date} d @param {boolean} [focus] */
  const moveTo = (d, focus = true) => {
    focusDay = clamp(d);
    view = new Date(focusDay.getFullYear(), focusDay.getMonth(), 1);
    render(focus);
  };

  /** @param {string} v */
  const setValue = (v) => {
    input.value = v;
    sync();
  };

  button.addEventListener('click', () => {
    if (panel.isOpen()) { panel.close(); return; }
    focusDay = clamp(parse(input.value) ?? parse(openAt ?? '') ?? new Date());
    view = new Date(focusDay.getFullYear(), focusDay.getMonth(), 1);
    panel.open();
    render(true);
    panel.reposition();
  });
  prev.addEventListener('click', () => moveTo(new Date(view.getFullYear(), view.getMonth() - 1, 1), false));
  next.addEventListener('click', () => moveTo(new Date(view.getFullYear(), view.getMonth() + 1, 1), false));
  monthSelect.addEventListener('change', () => moveTo(new Date(view.getFullYear(), Number(monthSelect.value), 1), false));
  yearSelect.addEventListener('change', () => moveTo(new Date(Number(yearSelect.value), view.getMonth(), 1), false));
  grid.addEventListener('click', (e) => {
    const day = /** @type {HTMLButtonElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('.ui-day'));
    if (!day || day.disabled) return;
    setValue(day.dataset.date ?? '');
    panel.close();
    button.focus();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    onChange?.(input.value);
  });
  grid.addEventListener('keydown', (e) => {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in steps) {
      e.preventDefault();
      const d = new Date(focusDay);
      d.setDate(d.getDate() + steps[/** @type {keyof typeof steps} */ (e.key)]);
      moveTo(d);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      moveTo(new Date(focusDay.getFullYear(), focusDay.getMonth() + (e.key === 'PageUp' ? -1 : 1), focusDay.getDate()));
    }
  });

  sync();
  return { element, input, setValue, button };
}
