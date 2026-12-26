// @ts-check
// The Data tab: one calm table of where each planet is on the date chosen with the time bar, for the chosen
// place. It follows the rest of the page (no separate date range), and offers the same rows as CSV or JSON.

import { calculateVedicPositions } from '../../engine/calculator.js';
import { NAKSHATRAS, PLANETS, RASHIS } from '../../engine/constants.js';
import { strengthKind, wordsFor } from './words.js';

const LANG_SUFFIX = { en: 'EN', hi: 'HI', ta: 'TA', te: 'TE', kn: 'KN', bn: 'BN', pa: 'PA', mr: 'MR', gu: 'GU' };

/**
 * @param {any} obj
 * @param {string} lang
 * @param {string} fallback
 */
function localName(obj, lang, fallback) {
  const suffix = LANG_SUFFIX[/** @type {keyof typeof LANG_SUFFIX} */ (lang)] || 'EN';
  return obj?.[`name${suffix}`] || obj?.nameEN || fallback;
}

/** @param {string} id @param {string} lang */
function planetName(id, lang) {
  const planet = PLANETS.find((p) => p.id === id || p.nameEN === id);
  return localName(planet, lang, id).replace(/^Mean /, '');
}

/** Degrees and minutes inside the sign, e.g. 6°40′. @param {number} longitude */
function degreeInSign(longitude) {
  const inSign = ((longitude % 30) + 30) % 30;
  let deg = Math.floor(inSign);
  let min = Math.round((inSign - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return `${deg}°${String(min).padStart(2, '0')}′`;
}

/** Local calendar date, never the UTC one (late-evening dates were a day behind). @param {Date} date */
function isoLocalDate(date) {
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** @param {Blob} blob @param {string} filename */
function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export class PositionsTable {
  /** @param {string} containerId */
  constructor(containerId) {
    this.container = /** @type {HTMLElement} */ (document.getElementById(containerId));
    this.date = new Date();
    this.location = { name: 'Ujjain', lat: 23.1765, lng: 75.7885 };
    this.language = 'en';
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.timer = undefined;
    /** @type {any} */
    this.result = null;
    this.render();
  }

  /** @param {string} lang */
  setLanguage(lang) { this.language = lang; this.render(); }

  /** @param {{name: string, lat: number, lng: number}} location */
  setLocation(location) { this.location = location; this.render(); }

  resetToToday() { this.date = new Date(); this.render(); }

  /** Called on every time-bar change; the table waits for a pause in scrubbing. @param {Date} date */
  setDateFromCalendar(date) {
    this.date = new Date(date);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.render(), 250);
  }

  render() {
    if (!this.container) return;
    const w = wordsFor(this.language);
    this.result = calculateVedicPositions(this.date, this.location.lat, this.location.lng);

    const card = el('div', 'pt-card');
    card.append(this.header(w), this.table(w));
    this.container.replaceChildren(card);
  }

  /** @param {ReturnType<typeof wordsFor>} w */
  header(w) {
    const head = el('div', 'pt-head');
    const titles = el('div', 'pt-titles');
    const when = this.date.toLocaleDateString(this.language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const time = this.date.toLocaleTimeString(this.language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' });
    titles.append(el('h2', 'pt-title', when), el('p', 'pt-when', `${time} ${w.at} ${String(this.location.name || '').split(',')[0]}`));

    const actions = el('div', 'pt-actions');
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', w.download);
    const csv = el('button', 'pt-download', w.csv);
    csv.setAttribute('type', 'button');
    csv.setAttribute('aria-label', `${w.download} ${w.csv}`);
    csv.addEventListener('click', () => this.exportCSV());
    const json = el('button', 'pt-download', w.json);
    json.setAttribute('type', 'button');
    json.setAttribute('aria-label', `${w.download} ${w.json}`);
    json.addEventListener('click', () => this.exportJSON());
    actions.append(csv, json);
    head.append(titles, actions);
    return head;
  }

  /** @param {ReturnType<typeof wordsFor>} w */
  table(w) {
    const wrap = el('div', 'pt-scroll');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', w.title);
    const table = el('table', 'pt-table');
    const head = el('thead');
    const headRow = el('tr');
    for (const label of [w.planet, w.sign, w.nakshatra, w.motion, w.strength]) {
      const th = el('th', '', label);
      th.setAttribute('scope', 'col');
      headRow.append(th);
    }
    head.append(headRow);

    const body = el('tbody');
    const planets = [...this.result.planets].sort((a, b) => Number(b.id === 'Ascendant') - Number(a.id === 'Ascendant'));
    for (const p of planets) body.append(this.row(p, w));
    table.append(head, body);
    wrap.append(table);
    return wrap;
  }

  /**
   * @param {any} p
   * @param {ReturnType<typeof wordsFor>} w
   */
  row(p, w) {
    const lang = this.language;
    const tr = el('tr');

    const name = el('th', 'pt-planet');
    name.setAttribute('scope', 'row');
    const dot = el('span', 'pt-dot');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.setProperty('--c', `var(--col-${String(p.id).toLowerCase()})`);
    name.append(dot, el('span', '', planetName(p.id, lang)));

    const rashi = RASHIS[Math.floor(p.rawLongitude / 30) % 12];
    const sign = el('td');
    sign.append(el('span', 'pt-main', localName(rashi, lang, p.rashi)), el('span', 'pt-sub pt-num', degreeInSign(p.rawLongitude)));

    const nak = NAKSHATRAS[Math.floor(p.rawLongitude / (360 / 27)) % 27];
    const nakCell = el('td');
    nakCell.append(
      el('span', 'pt-main', localName(nak, lang, p.nakshatra)),
      el('span', 'pt-sub', `${w.pada} ${p.pada} · ${w.ruledBy} ${planetName(p.nakshatraLord, lang)}`)
    );

    const motion = el('td');
    if (p.id === 'Ascendant') {
      motion.append(el('span', 'pt-sub', w.ascendantMotion));
    } else {
      const dir = el('span', p.isRetrograde ? 'pt-main pt-back' : 'pt-main', p.isRetrograde ? w.backward : w.forward);
      motion.append(dir, el('span', 'pt-sub pt-num', `${Math.abs(p.speed).toFixed(2)}${w.perDay}`));
    }

    const kind = strengthKind(p.dignity);
    const [plain, term] = w.strengths[/** @type {keyof typeof w.strengths} */ (kind)];
    const strength = el('td');
    if (plain) {
      strength.append(el('span', `pt-chip is-${kind}`, plain), el('span', 'pt-sub', term));
    }

    tr.append(name, sign, nakCell, motion, strength);
    return tr;
  }

  fileStem() {
    return `planet_positions_${isoLocalDate(this.date)}`;
  }

  exportJSON() {
    if (!this.result) return;
    download(new Blob([JSON.stringify(this.result, null, 2)], { type: 'application/json' }), `${this.fileStem()}.json`);
  }

  exportCSV() {
    if (!this.result) return;
    const day = isoLocalDate(this.date);
    let csv = 'Date,Planet,Longitude,Rashi,Nakshatra,Pada,Speed,Dignity,IsRetrograde\n';
    for (const p of this.result.planets) {
      csv += `"${day}","${p.nameEN}",${p.rawLongitude.toFixed(6)},"${p.rashi}","${p.nakshatra}",${p.pada},${p.speed.toFixed(6)},"${p.dignity}",${p.isRetrograde}\n`;
    }
    download(new Blob([csv], { type: 'text/csv' }), `${this.fileStem()}.csv`);
  }
}
