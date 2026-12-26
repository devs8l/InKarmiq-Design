// One line on every screen that says what the visitor is looking at, so today's
// sky (the same for everyone) is never mistaken for a personal birth chart.
const INTROS = Object.freeze({
  'tab-visual': {
    title: { en: 'Today’s sky', hi: 'आज का आकाश' },
    text: { en: 'Where every planet is right now. It is the same for everyone.', hi: 'इस समय हर ग्रह कहाँ है। यह सबके लिए एक जैसा है।' },
  },
  'tab-kundali': {
    title: { en: 'Today’s sky as a chart', hi: 'आज का आकाश, कुंडली रूप में' },
    text: { en: 'This is the sky now, not your birth chart.', hi: 'यह अभी का आकाश है, आपकी जन्म कुंडली नहीं।' },
    link: { en: 'Open my Kundali', hi: 'मेरी कुंडली खोलें' },
  },
  'tab-panchang': {
    title: { en: 'Panchang', hi: 'पंचांग' },
    text: { en: 'The tithi, nakshatra and good timings of the day in your city.', hi: 'आपके शहर में दिन की तिथि, नक्षत्र और शुभ समय।' },
  },
  'tab-insights': {
    title: { en: 'Planet data', hi: 'ग्रह डेटा' },
    text: { en: 'Where each planet is at the time you picked, with its sign, nakshatra and strength.', hi: 'चुने गए समय पर हर ग्रह कहाँ है: राशि, नक्षत्र और बल।' },
  },
  'tab-about': {
    title: { en: 'About the maker', hi: 'निर्माता के बारे में' },
    text: { en: 'Who built InKarmiq, and why.', hi: 'InKarmiq किसने बनाया, और क्यों।' },
  },
});

const KUNDALI_URL = '/#kundali';

export function introFor(tabId, language) {
  const lang = language === 'hi' || language === 'mr' ? 'hi' : 'en';
  const intro = INTROS[tabId] ?? INTROS['tab-visual'];
  return Object.freeze({
    title: intro.title[lang],
    text: intro.text[lang],
    link: intro.link ? { label: intro.link[lang], href: KUNDALI_URL } : null,
  });
}

export function introHtml(tabId, language) {
  const { title, text, link } = introFor(tabId, language);
  const anchor = link ? ` <a href="${link.href}">${link.label}</a>` : '';
  return `<strong>${title}</strong><span>${text}${anchor}</span>`;
}

export function renderSectionIntro(tabId, language, doc = document) {
  doc.querySelectorAll('[data-section-intro]').forEach((el) => { el.innerHTML = introHtml(tabId, language); });
}
