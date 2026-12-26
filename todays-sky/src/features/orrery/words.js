// Words for the 3D view. English is the fallback for every language without its own entry; planet, sign and
// nakshatra names come localised from the engine's constants.

const EN = {
  view: '3D sky wheel. Arrow keys turn it, plus and minus zoom, 0 resets. Click a planet for its details.',
  rising: 'Rising',
  group: '3D view controls',
  above: 'From above',
  tilted: 'Tilted',
  side: 'Side on',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  turn: 'Turn slowly',
  stop: 'Stop turning',
  reset: 'Reset view',
  hintMouse: 'Drag to turn · Scroll to zoom · Click a planet for details',
  hintTouch: 'Drag to turn · Pinch to zoom · Tap a planet for details',
  close: 'Close details',
  sign: 'Sign',
  nakshatra: 'Nakshatra',
  motion: 'Motion',
  next: 'Next nakshatra',
  pada: 'pada',
  ruledBy: 'ruled by',
  forward: 'Moving forward',
  backward: 'Moving backward (retrograde)',
  perDay: '° a day',
  still: 'Barely moving, no change soon',
  retro: 'Moving backward'
};

const HI = {
  view: '3D आकाश चक्र। तीर कुंजियों से घुमाएँ, प्लस और माइनस से ज़ूम, 0 से रीसेट। विवरण के लिए ग्रह पर क्लिक करें।',
  rising: 'लग्न',
  group: '3D दृश्य नियंत्रण',
  above: 'ऊपर से',
  tilted: 'तिरछा',
  side: 'बगल से',
  zoomIn: 'पास करें',
  zoomOut: 'दूर करें',
  turn: 'धीरे घुमाएँ',
  stop: 'घूमना रोकें',
  reset: 'दृश्य रीसेट करें',
  hintMouse: 'घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल करें · विवरण के लिए ग्रह पर क्लिक करें',
  hintTouch: 'घुमाने के लिए खींचें · ज़ूम के लिए पिंच करें · विवरण के लिए ग्रह को छुएँ',
  close: 'विवरण बंद करें',
  sign: 'राशि',
  nakshatra: 'नक्षत्र',
  motion: 'गति',
  next: 'अगला नक्षत्र',
  pada: 'पद',
  ruledBy: 'स्वामी',
  forward: 'मार्गी',
  backward: 'वक्री (पीछे की ओर)',
  perDay: '° प्रतिदिन',
  still: 'लगभग स्थिर, जल्द बदलाव नहीं',
  retro: 'वक्री'
};

/** @param {string} lang */
export function wordsFor(lang) {
  return lang === 'hi' ? HI : EN;
}

const SUFFIX = { en: 'EN', hi: 'HI', ta: 'TA', te: 'TE', kn: 'KN', bn: 'BN', pa: 'PA', mr: 'MR', gu: 'GU' };

/** A constants entry (planet, sign, nakshatra) in the visitor's language. */
export function localName(obj, lang, fallback = '') {
  const suffix = SUFFIX[lang] || 'EN';
  return String(obj?.[`name${suffix}`] || obj?.nameEN || fallback).replace(/^Mean /, '');
}
