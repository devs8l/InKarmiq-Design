// @ts-check
// Words for the "today's sky" panel. English is plain everyday language with the astrology term as a small hint;
// every other language uses the Hindi set, as this panel always has.

const STRINGS = {
  en: {
    loading: 'Reading the sky',
    moonIn: 'The Moon is in',
    sign: 'sign',
    quarterOf: (/** @type {number} */ n) => `quarter ${n} of 4`,
    throughNakshatra: (/** @type {string} */ name) => `Through ${name}`,
    throughQuarter: 'Through this quarter',
    nextIn: (/** @type {string} */ time) => `next in ${time}`,
    comingUp: 'Coming up',
    comingUpHint: 'The next moves in the sky',
    sinceYesterday: 'Since yesterday',
    sinceYesterdayHint: 'What moved overnight',
    nothingChanged: 'No planet changed sign or nakshatra since yesterday',
    wherePlanets: 'Where each planet is',
    wherePlanetsHint: 'Sign and nakshatra of every planet right now',
    colPlanet: 'Planet',
    colSign: 'Sign',
    colNakshatra: 'Nakshatra',
    colMotion: 'Daily motion',
    perDay: (/** @type {string} */ deg) => `${deg}° a day`,
    next: 'next',
    inTime: (/** @type {string} */ time) => `in ${time}`,
    term: 'Vedic term',
  },
  hi: {
    loading: 'आकाश पढ़ा जा रहा है',
    moonIn: 'चंद्रमा अभी',
    sign: 'राशि',
    quarterOf: (/** @type {number} */ n) => `पद ${n} / 4`,
    throughNakshatra: (/** @type {string} */ name) => `${name} में यात्रा`,
    throughQuarter: 'इस पद में यात्रा',
    nextIn: (/** @type {string} */ time) => `अगला ${time} में`,
    comingUp: 'आगे क्या है',
    comingUpHint: 'आकाश में अगले बदलाव',
    sinceYesterday: 'कल से अब तक',
    sinceYesterdayHint: 'रात भर में क्या बदला',
    nothingChanged: 'कल से किसी ग्रह की राशि या नक्षत्र नहीं बदला',
    wherePlanets: 'हर ग्रह कहाँ है',
    wherePlanetsHint: 'अभी हर ग्रह की राशि और नक्षत्र',
    colPlanet: 'ग्रह',
    colSign: 'राशि',
    colNakshatra: 'नक्षत्र',
    colMotion: 'दैनिक गति',
    perDay: (/** @type {string} */ deg) => `${deg}° प्रतिदिन`,
    next: 'अगला',
    inTime: (/** @type {string} */ time) => `${time} में`,
    term: 'वैदिक शब्द',
  },
};

/** @param {string} lang */
export function strings(lang) {
  return lang === 'en' ? STRINGS.en : STRINGS.hi;
}

// Upcoming events from the engine, said plainly. The engine's own name stays as the term hint.
const EVENT_WORDS = {
  'Pada Change': 'moves to its next quarter',
  'Nakshatra Change': 'moves into the next nakshatra',
  'Sign Change': 'moves into a new sign',
  Combust: 'goes too close to the Sun',
};

/** @param {string} event */
export function plainEvent(event) {
  return EVENT_WORDS[/** @type {keyof typeof EVENT_WORDS} */ (event)] ?? event.toLowerCase();
}

// Planet states, plainly, with the Vedic term kept for people who know it.
const BADGE_WORDS = {
  retrograde: { en: 'Looks backward', term: 'Retrograde' },
  combust: { en: 'Near the Sun', term: 'Combust' },
  stationing: { en: 'Pausing', term: 'Stationing' },
  fast: { en: 'Fast', term: 'Fast' },
  slow: { en: 'Slow', term: 'Slow' },
};

/**
 * @param {{ type: string, label: string, labelHI: string }} badge
 * @param {string} lang
 */
export function plainBadge(badge, lang) {
  const words = BADGE_WORDS[/** @type {keyof typeof BADGE_WORDS} */ (badge.type)];
  if (lang !== 'en') return { text: badge.labelHI, term: '' };
  return { text: words?.en ?? badge.label, term: words && words.term !== words.en ? words.term : '' };
}

/**
 * "Moola P2" or "moved to Rohini Pada 2" → "Moola, quarter 2" style wording, English only.
 * @param {string} text
 * @param {string} lang
 */
export function plainPada(text, lang) {
  if (lang !== 'en') return text;
  return String(text).replace(/\s(?:Pada|P)\s?(\d)\b/g, ', quarter $1');
}
