// @ts-check
// The details card for the planet picked in the 3D view: sign, nakshatra, motion and when it next changes
// nakshatra. Built with DOM nodes and textContent, so nothing is parsed as HTML.

import { NAKSHATRAS, PLANETS, RASHIS } from '../../engine/constants.js';
import { localName, wordsFor } from './words.js';

const NAK = 360 / 27;

/** Degrees and minutes inside the sign, e.g. 6°41′. @param {number} lon */
function inSign(lon) {
  const d = ((lon % 30) + 30) % 30;
  let deg = Math.floor(d);
  let min = Math.round((d - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return `${deg}°${String(min).padStart(2, '0')}′`;
}

/** When the planet crosses into the next nakshatra at its current speed, or null if it is barely moving. */
function nextChange(/** @type {any} */ p, /** @type {Date} */ from) {
  const speed = p.speed || 0;
  if (Math.abs(speed) < 0.001) return null;
  const lon = ((p.rawLongitude % 360) + 360) % 360;
  const index = Math.floor(lon / NAK);
  const distance = speed > 0 ? (index + 1) * NAK - lon : lon - index * NAK;
  return {
    when: new Date(from.getTime() + (distance / Math.abs(speed)) * 86400000),
    nak: NAKSHATRAS[(index + (speed > 0 ? 1 : 26)) % 27]
  };
}

/**
 * @param {HTMLElement} host
 * @param {() => void} onClose
 */
export function mountPlanetCard(host, onClose) {
  const card = document.createElement('section');
  card.className = 'or-card';
  card.hidden = true;
  card.setAttribute('aria-live', 'polite');
  // Presses on the card must not start a drag of the wheel underneath.
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  host.append(card);

  /**
   * @param {any | null} p the engine's planet entry, or null to hide
   * @param {string} lang
   * @param {Date} date
   */
  function show(p, lang, date) {
    if (!p) { card.hidden = true; return; }
    const w = wordsFor(lang);
    const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';

    const head = document.createElement('header');
    head.className = 'or-card-head';
    const dot = document.createElement('span');
    dot.className = 'or-card-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.setProperty('--c', `var(--col-${String(p.id).toLowerCase()})`);
    const title = document.createElement('h3');
    title.className = 'or-card-title';
    title.textContent = localName(PLANETS.find((pl) => pl.id === p.id), lang, p.nameEN);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'or-card-close';
    close.setAttribute('aria-label', w.close);
    close.textContent = '×';
    close.addEventListener('click', onClose);
    head.append(dot, title, close);

    const rows = document.createElement('dl');
    rows.className = 'or-card-rows';
    const row = (/** @type {string} */ label, /** @type {string} */ value, sub = '') => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      if (sub) {
        const small = document.createElement('span');
        small.textContent = sub;
        dd.append(small);
      }
      rows.append(dt, dd);
    };

    const nakIndex = Math.floor((((p.rawLongitude % 360) + 360) % 360) / NAK);
    row(w.sign, `${localName(RASHIS[Math.floor(p.rawLongitude / 30) % 12], lang, p.rashi)} ${inSign(p.rawLongitude)}`);
    row(w.nakshatra, localName(NAKSHATRAS[nakIndex], lang, p.nakshatra),
      `${w.pada} ${p.pada} · ${w.ruledBy} ${localName(PLANETS.find((pl) => pl.id === p.nakshatraLord), lang, p.nakshatraLord)}`);
    row(w.motion, p.isRetrograde ? w.backward : w.forward, `${Math.abs(p.speed).toFixed(2)}${w.perDay}`);
    const next = nextChange(p, date);
    if (next) {
      const when = next.when.toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
      row(w.next, localName(next.nak, lang), when);
    } else {
      row(w.next, w.still);
    }

    card.replaceChildren(head, rows);
    card.hidden = false;
  }

  return { show, element: card };
}
