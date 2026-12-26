// @ts-check
// "Start here": three short steps shown above today's sky until the visitor closes it, so a first visit has a
// direction: choose your city, read the wheel, then see what the sky means for you (My Kundali).
import { KEYS, readString, writeString } from '../../core/storage.js';
import { escapeHtml, setStaticHTML } from '../../core/dom.js';

const WORDS = {
  en: {
    title: 'Start here',
    close: 'Got it',
    steps: [
      { title: 'Choose your city', text: 'Planet positions are the same everywhere; the rising sign and timings follow your city.', action: 'Choose city' },
      { title: 'Read the wheel', text: 'Each dot is a planet. Where it sits on the ring shows its sign and nakshatra. Tap one to learn more.' },
      { title: 'See what it means for you', text: 'Add your birth details to see how today’s sky touches your own chart.', action: 'Open My Kundali' },
    ],
  },
  hi: {
    title: 'यहाँ से शुरू करें',
    close: 'समझ गया',
    steps: [
      { title: 'अपना शहर चुनें', text: 'ग्रहों की स्थिति हर जगह एक जैसी है; लग्न और समय आपके शहर से तय होते हैं।', action: 'शहर चुनें' },
      { title: 'चक्र पढ़ें', text: 'हर बिंदु एक ग्रह है। चक्र पर उसकी जगह उसकी राशि और नक्षत्र बताती है। जानने के लिए टैप करें।' },
      { title: 'जानें आपके लिए इसका अर्थ', text: 'अपनी जन्म जानकारी जोड़ें और देखें आज का आकाश आपकी कुंडली को कैसे छूता है।', action: 'मेरी कुंडली खोलें' },
    ],
  },
};

/**
 * Phones show only the wheel pane on the sky map, so there the guide moves right under the wheel (the wheel stays
 * the first thing seen; the guide is the next step). Wider screens keep it at the top of the right pane.
 * @param {HTMLElement} slot
 */
function placeForViewport(slot) {
  const phone = window.matchMedia('(max-width: 768px)');
  const home = slot.parentElement;
  const anchor = slot.nextElementSibling;
  const place = () => {
    const chart = document.querySelector('.visual-pane .visual-chart-container');
    if (phone.matches && chart) chart.after(slot);
    else if (home && slot.parentElement !== home) home.insertBefore(slot, anchor?.parentElement === home ? anchor : null);
    slot.classList.toggle('sg-in-wheel-pane', phone.matches && Boolean(chart));
  };
  place();
  phone.addEventListener('change', place);
}

/**
 * @param {string} slotId
 * @param {{ getLanguage: () => string, focusCitySearch: () => void }} app
 * @returns {{ setLanguage: () => void }}
 */
export function setupStartGuide(slotId, { getLanguage, focusCitySearch }) {
  const slot = document.getElementById(slotId);
  if (!slot || readString(KEYS.startGuide) === 'done') return { setLanguage: () => {} };

  const render = () => {
    const w = getLanguage() === 'en' ? WORDS.en : WORDS.hi;
    const [city, wheel, kundali] = w.steps;
    setStaticHTML(slot, `
      <section class="sg" aria-labelledby="sg-title">
        <header class="sg-head">
          <h2 id="sg-title">${escapeHtml(w.title)}</h2>
          <button type="button" class="sg-close" data-sg-close>${escapeHtml(w.close)}</button>
        </header>
        <ol class="sg-steps">
          <li class="sg-step">
            <span class="sg-num" aria-hidden="true">1</span>
            <div><h3>${escapeHtml(city.title)}</h3><p>${escapeHtml(city.text)}</p>
              <button type="button" class="sg-link" data-sg-city>${escapeHtml(city.action ?? '')}</button></div>
          </li>
          <li class="sg-step">
            <span class="sg-num" aria-hidden="true">2</span>
            <div><h3>${escapeHtml(wheel.title)}</h3><p>${escapeHtml(wheel.text)}</p></div>
          </li>
          <li class="sg-step">
            <span class="sg-num" aria-hidden="true">3</span>
            <div><h3>${escapeHtml(kundali.title)}</h3><p>${escapeHtml(kundali.text)}</p>
              <a class="sg-link" href="/#kundali">${escapeHtml(kundali.action ?? '')}</a></div>
          </li>
        </ol>
      </section>`);
    slot.querySelector('[data-sg-city]')?.addEventListener('click', focusCitySearch);
    slot.querySelector('[data-sg-close]')?.addEventListener('click', () => {
      writeString(KEYS.startGuide, 'done');
      const section = slot.querySelector('.sg');
      section?.classList.add('is-leaving');
      const remove = () => slot.replaceChildren();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !section) remove();
      else section.addEventListener('animationend', remove, { once: true });
    });
  };

  render();
  placeForViewport(slot);
  return { setLanguage: () => { if (slot.firstChild) render(); } };
}
