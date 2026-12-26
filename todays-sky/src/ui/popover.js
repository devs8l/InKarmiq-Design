// @ts-check
// Floating panels for the shared controls (dropdown lists, the calendar). A panel is moved to <body> while open,
// so no parent with overflow or a transform can clip it, and is placed under its trigger (above when there is no
// room). Open panels form a stack: a click outside closes from the top down, Escape closes the top one, and a
// panel opened from inside another (the year list inside the calendar) keeps its parent open.

/** @typedef {{ anchor: HTMLElement, pop: HTMLElement, close: () => void }} Entry */

/** @type {Entry[]} */
const stack = [];
let listening = false;

/** @param {PointerEvent} e */
function onPointerDown(e) {
  const target = /** @type {Node} */ (e.target);
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    const { anchor, pop, close } = stack[i];
    if (pop.contains(target) || anchor.contains(target)) return;
    close();
  }
}

/** @param {KeyboardEvent} e */
function onKey(e) {
  if (e.key !== 'Escape' || !stack.length) return;
  const top = stack[stack.length - 1];
  e.stopPropagation();
  top.close();
  top.anchor.focus();
}

const reposition = () => stack.forEach((entry) => place(entry.anchor, entry.pop));

/** @param {boolean} on */
function listen(on) {
  if (on === listening) return;
  listening = on;
  if (on) {
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
  } else {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);
  }
}

const MARGIN = 8;
const GAP = 4;

/**
 * @param {HTMLElement} anchor
 * @param {HTMLElement} pop
 */
function place(anchor, pop) {
  const rect = anchor.getBoundingClientRect();
  const width = Math.max(rect.width, Number(pop.dataset.minWidth || 0));
  pop.style.setProperty('--ui-pop-w', `${Math.min(width, window.innerWidth - MARGIN * 2)}px`);
  const height = pop.offsetHeight;
  const below = window.innerHeight - rect.bottom - MARGIN;
  const up = below < height + GAP && rect.top > below;
  const top = up ? Math.max(MARGIN, rect.top - height - GAP) : rect.bottom + GAP;
  const left = Math.min(Math.max(MARGIN, rect.left), window.innerWidth - pop.offsetWidth - MARGIN);
  pop.style.setProperty('--ui-pop-top', `${Math.round(top)}px`);
  pop.style.setProperty('--ui-pop-left', `${Math.round(left)}px`);
  pop.dataset.side = up ? 'top' : 'bottom';
}

/**
 * @param {HTMLElement} anchor the trigger the panel belongs to
 * @param {HTMLElement} pop the panel (class "ui-pop")
 * @param {{ onClose?: () => void, minWidth?: number }} [options]
 */
export function popover(anchor, pop, { onClose, minWidth = 0 } = {}) {
  pop.classList.add('ui-pop');
  pop.hidden = true;
  pop.dataset.minWidth = String(minWidth);

  /** @type {Entry} */
  const entry = {
    anchor,
    pop,
    close: () => {
      const i = stack.indexOf(entry);
      if (i === -1) return;
      stack.splice(i, 1);
      pop.classList.remove('is-open');
      pop.hidden = true;
      anchor.setAttribute('aria-expanded', 'false');
      if (!stack.length) listen(false);
      onClose?.();
    },
  };

  return {
    open() {
      if (stack.includes(entry)) return;
      document.body.append(pop);
      pop.hidden = false;
      place(anchor, pop);
      stack.push(entry);
      listen(true);
      anchor.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => pop.classList.add('is-open'));
    },
    close: entry.close,
    isOpen: () => stack.includes(entry),
    reposition: () => place(anchor, pop),
  };
}
