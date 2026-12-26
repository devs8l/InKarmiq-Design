// @ts-check
// Words used by the shared controls. Hindi for every non-English language, as elsewhere on the site; month and
// day names come from Intl in the visitor's language.

const WORDS = {
  en: {
    pickDate: 'Pick a date',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    month: 'Month',
    year: 'Year',
    hour: 'Hour',
    minute: 'Minute',
    am: 'AM',
    pm: 'PM',
    loadingPlaces: 'Loading cities',
    noPlace: 'No city found. Try the nearest bigger town.',
    searchCity: 'Search city',
    today: 'Today',
  },
  hi: {
    pickDate: 'तिथि चुनें',
    prevMonth: 'पिछला महीना',
    nextMonth: 'अगला महीना',
    month: 'महीना',
    year: 'वर्ष',
    hour: 'घंटा',
    minute: 'मिनट',
    am: 'पूर्वाह्न',
    pm: 'अपराह्न',
    loadingPlaces: 'शहर लोड हो रहे हैं',
    noPlace: 'कोई शहर नहीं मिला। पास का बड़ा शहर लिखें।',
    searchCity: 'शहर खोजें',
    today: 'आज',
  },
};

/** @typedef {keyof typeof WORDS.en} Word */

/**
 * @param {Word} key
 * @param {string} [lang]
 */
export const uiWord = (key, lang = 'en') => (lang === 'en' ? WORDS.en : WORDS.hi)[key];

/** @param {string} [lang] */
export const intlLocale = (lang = 'en') => (lang === 'en' ? 'en-GB' : `${lang}-IN`);
