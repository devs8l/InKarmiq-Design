// @ts-check
// Keeps the sky map calm: under the wheel only a short hint and a "More options" button show. The button opens the
// wheel controls (version, zoom, Naadimansha) and the extra date controls (week/month jumps, sliders, speeds).
// Everything still works the same once it is open; nothing is removed.

const WORDS = {
  en: {
    hint: 'Tap a planet to see its sign, nakshatra and the signs it looks at',
    short: 'Tap a planet to learn more',
    more: 'More options',
    less: 'Fewer options',
  },
  hi: {
    hint: 'किसी ग्रह पर टैप करें: उसकी राशि, नक्षत्र और दृष्टि देखें',
    short: 'ग्रह पर टैप करें',
    more: 'और विकल्प',
    less: 'कम विकल्प',
  },
};

/** @param {string} lang */
const words = (lang) => (lang === 'en' ? WORDS.en : WORDS.hi);

/**
 * @param {{ getLanguage: () => string }} app
 * @returns {{ setLanguage: (lang: string) => void }}
 */
export function setupWheelOptions({ getLanguage }) {
  const pane = document.querySelector('.visual-pane');
  const dock = document.querySelector('.transit-controls-dock');
  if (!pane || !dock) return { setLanguage: () => {} };

  const bar = document.createElement('div');
  bar.className = 'wo-bar';
  const hint = document.createElement('p');
  hint.className = 'wo-hint';
  // Phones get the short hint (CSS picks one), so the wheel stays close to the date controls.
  const hintLong = document.createElement('span');
  hintLong.className = 'wo-hint-long';
  const hintShort = document.createElement('span');
  hintShort.className = 'wo-hint-short';
  hint.append(hintLong, hintShort);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wo-toggle';
  button.id = 'btn-more-options';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'floating-controls-panel');
  const label = document.createElement('span');
  const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  chevron.setAttribute('viewBox', '0 0 24 24');
  chevron.setAttribute('aria-hidden', 'true');
  chevron.classList.add('wo-chevron');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M6 9l6 6 6-6');
  chevron.append(path);
  button.append(label, chevron);
  bar.append(hint, button);
  dock.append(bar); // after the date panel: right above the wheel on phones; moved up on desktop by CSS

  const sync = () => {
    const open = pane.classList.contains('is-options-open');
    const w = words(getLanguage());
    hintLong.textContent = w.hint;
    hintShort.textContent = w.short;
    label.textContent = open ? w.less : w.more;
    button.setAttribute('aria-expanded', String(open));
  };

  button.addEventListener('click', () => {
    pane.classList.toggle('is-options-open');
    sync();
    window.dispatchEvent(new Event('resize')); // the wheel re-measures its space
  });

  sync();
  return { setLanguage: sync };
}
