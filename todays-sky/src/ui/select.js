// @ts-check
// The site's dropdown. It dresses a real <select>: the select stays in the page (hidden) and keeps the value, so
// forms, "change" listeners and stored choices work as before; visitors see a calm button and a list they can use
// with mouse, touch or keyboard (arrows, Home/End, typing a letter, Enter, Escape).
import { popover } from './popover.js';
import { iconElement } from '../assets/icons.js';

let uid = 0;



/**
 * @param {HTMLSelectElement} select
 * @param {{ className?: string, label?: string }} [options] label: accessible name when the select has none
 * @returns {{ sync: () => void, button: HTMLButtonElement }}
 */
export function enhanceSelect(select, { className = '', label } = {}) {
  const id = `ui-select-${(uid += 1)}`;
  const wrap = document.createElement('div');
  wrap.className = `ui-select ${className}`.trim();
  select.replaceWith(wrap);
  select.classList.add('ui-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ui-select-btn';
  button.id = `${id}-btn`;
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  const text = document.createElement('span');
  text.className = 'ui-select-text';
  button.append(text, iconElement('chevronDown', 'ui-chevron'));
  wrap.append(select, button);

  const list = document.createElement('ul');
  list.className = 'ui-list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  button.setAttribute('aria-controls', list.id);
  const name = label || select.getAttribute('aria-label') || select.labels?.[0]?.textContent?.trim() || '';
  if (name) list.setAttribute('aria-label', name);

  let active = 0;
  const panel = popover(button, list, { minWidth: 160, onClose: () => list.removeAttribute('aria-activedescendant') });

  const sync = () => {
    const option = select.options[select.selectedIndex];
    text.textContent = option ? option.textContent : '';
    text.classList.toggle('is-placeholder', !option || option.value === '');
    button.setAttribute('aria-label', name ? `${name}: ${text.textContent}` : text.textContent ?? '');
    button.disabled = select.disabled;
  };

  /** @param {number} i */
  const setActive = (i) => {
    const items = /** @type {HTMLElement[]} */ ([...list.children]);
    if (!items.length) return;
    active = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((item, n) => item.classList.toggle('is-active', n === active));
    list.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  };

  const render = () => {
    list.replaceChildren(...[...select.options].map((option, i) => {
      const item = document.createElement('li');
      item.id = `${id}-opt-${i}`;
      item.setAttribute('role', 'option');
      item.dataset.value = option.value;
      item.dataset.index = String(i);
      item.setAttribute('aria-selected', String(i === select.selectedIndex));
      if (option.disabled) item.setAttribute('aria-disabled', 'true');
      item.textContent = option.textContent;
      return item;
    }));
  };

  const open = () => {
    if (select.disabled) return;
    render();
    panel.open();
    setActive(Math.max(0, select.selectedIndex));
    list.focus({ preventScroll: true });
  };

  /** @param {number} i */
  const choose = (i) => {
    if (select.options[i]?.disabled) return;
    const changed = select.selectedIndex !== i;
    select.selectedIndex = i;
    sync();
    panel.close();
    button.focus();
    if (changed) {
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  button.addEventListener('click', () => (panel.isOpen() ? panel.close() : open()));
  button.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
  });
  list.addEventListener('click', (e) => {
    const item = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[role="option"]'));
    if (item) choose(Number(item.dataset.index));
  });

  let typed = '';
  let typedAt = 0;
  list.addEventListener('keydown', (e) => {
    const page = 8;
    const moves = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: list.children.length - 1, PageDown: active + page, PageUp: active - page };
    if (e.key in moves) { e.preventDefault(); setActive(moves[/** @type {keyof typeof moves} */ (e.key)]); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); return; }
    if (e.key === 'Tab') { panel.close(); return; }
    if (e.key.length === 1) {
      const now = Date.now();
      typed = now - typedAt > 700 ? e.key.toLowerCase() : typed + e.key.toLowerCase();
      typedAt = now;
      const hit = [...select.options].findIndex((o) => (o.textContent ?? '').trim().toLowerCase().startsWith(typed));
      if (hit >= 0) setActive(hit);
    }
  });

  // Code elsewhere sets select.value directly (language, stored choices): keep the button in step.
  const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  const protoIndex = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  if (proto?.set && proto.get && protoIndex?.set && protoIndex.get) {
    const { get, set } = proto;
    const getIndex = protoIndex.get;
    const setIndex = protoIndex.set;
    Object.defineProperty(select, 'value', { configurable: true, get() { return get.call(this); }, set(v) { set.call(this, v); sync(); } });
    Object.defineProperty(select, 'selectedIndex', { configurable: true, get() { return getIndex.call(this); }, set(v) { setIndex.call(this, v); sync(); } });
  }
  select.addEventListener('change', sync);
  new MutationObserver(sync).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });

  sync();
  return { sync, button };
}
