// @ts-check
// Controls for the 3D view: three ready-made angles (from above, tilted, side on), zoom, a slow turn and a reset,
// plus a one-line hint that says how to use it and goes away once the visitor has dragged or zoomed.
// The view (orrery.js) owns the camera; this module only calls the methods it is given.

import { iconElement } from '../../assets/icons.js';
import { wordsFor } from './words.js';

/** @typedef {'above' | 'tilted' | 'side'} Preset */
/**
 * @typedef {object} OrreryView
 * @property {(preset: Preset) => void} preset
 * @property {(factor: number) => void} zoomBy
 * @property {() => void} reset
 * @property {(on: boolean) => void} setTurning
 */


/**
 * @param {string} className
 * @param {string} [icon]
 */
function button(className, icon) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  if (icon) b.append(iconElement(icon, 'oc-icon'));
  return b;
}

/**
 * @param {HTMLElement} wrapper the 3D view's own box (position: relative)
 * @param {OrreryView} view
 * @param {() => string} getLang
 */
export function mountOrreryControls(wrapper, view, getLang) {
  const bar = document.createElement('div');
  bar.className = 'oc-bar';
  bar.setAttribute('role', 'toolbar');
  // Presses on the bar must not start a drag of the wheel underneath.
  bar.addEventListener('pointerdown', (e) => e.stopPropagation());

  const presets = document.createElement('div');
  presets.className = 'oc-presets';
  /** @type {Record<Preset, HTMLButtonElement>} */
  const presetButtons = {
    above: button('oc-preset'),
    tilted: button('oc-preset'),
    side: button('oc-preset')
  };
  for (const [name, b] of Object.entries(presetButtons)) {
    b.dataset.preset = name;
    b.addEventListener('click', () => { view.preset(/** @type {Preset} */ (name)); setPreset(/** @type {Preset} */ (name)); });
    presets.append(b);
  }

  const zoomOut = button('oc-btn', 'minus');
  const zoomIn = button('oc-btn', 'plus');
  zoomOut.addEventListener('click', () => view.zoomBy(1 / 1.25));
  zoomIn.addEventListener('click', () => view.zoomBy(1.25));

  const turn = button('oc-btn oc-turn', 'orbit');
  let turning = false;
  turn.addEventListener('click', () => { turning = !turning; view.setTurning(turning); paint(); });

  const reset = button('oc-btn', 'reset');
  reset.addEventListener('click', () => { view.reset(); turning = false; view.setTurning(false); setPreset('tilted'); paint(); });

  const sep = () => { const s = document.createElement('span'); s.className = 'oc-sep'; s.setAttribute('aria-hidden', 'true'); return s; };
  bar.append(presets, sep(), zoomOut, zoomIn, sep(), turn, reset);

  const hint = document.createElement('p');
  hint.className = 'oc-hint';
  hint.setAttribute('aria-hidden', 'true');

  wrapper.append(hint, bar);

  /** @param {Preset | null} active */
  function setPreset(active) {
    for (const [name, b] of Object.entries(presetButtons)) b.setAttribute('aria-pressed', String(name === active));
  }

  function paint() {
    const w = wordsFor(getLang());
    bar.setAttribute('aria-label', w.group);
    presetButtons.above.textContent = w.above;
    presetButtons.tilted.textContent = w.tilted;
    presetButtons.side.textContent = w.side;
    for (const [b, label] of /** @type {[HTMLButtonElement, string][]} */ ([[zoomIn, w.zoomIn], [zoomOut, w.zoomOut], [reset, w.reset]])) {
      b.setAttribute('aria-label', label);
      b.title = label;
    }
    const turnLabel = turning ? w.stop : w.turn;
    turn.setAttribute('aria-label', turnLabel);
    turn.title = turnLabel;
    turn.setAttribute('aria-pressed', String(turning));
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    hint.textContent = touch ? w.hintTouch : w.hintMouse;
  }

  let hintTimer = 0;
  /** Show the hint each time the 3D view opens; it fades after a few seconds or on the first drag or zoom. */
  function showHint() {
    hint.classList.add('is-shown');
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(hideHint, 5000);
  }
  function hideHint() {
    hint.classList.remove('is-shown');
  }

  setPreset('tilted');
  paint();

  return {
    paint,
    showHint,
    hideHint,
    /** The camera was moved by hand: no preset is exact any more. */
    clearPreset: () => setPreset(null),
    /** @param {boolean} on */
    setTurning: (on) => { turning = on; paint(); }
  };
}
