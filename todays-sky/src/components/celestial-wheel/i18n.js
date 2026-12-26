import { PLANETS } from '../../engine/constants.js';

const LANG_SUFFIX = { en: 'EN', hi: 'HI', ta: 'TA', te: 'TE', kn: 'KN', bn: 'BN', pa: 'PA', mr: 'MR', gu: 'GU' };

export function localizedName(obj, language, fallback = '') {
  const suffix = LANG_SUFFIX[language] || 'EN';
  return obj?.[`name${suffix}`] || obj?.nameHI || obj?.nameEN || fallback;
}

export function localizedPlanet(planetId, language) {
  return localizedName(PLANETS.find((p) => p.id === planetId), language, planetId);
}

export function localizedPlanetAbbrev(planetId, language, fallback = '') {
  const planet = PLANETS.find((p) => p.id === planetId || p.nameEN === planetId);
  const suffix = LANG_SUFFIX[language] || 'EN';
  return planet?.[`abbrev${suffix}`] || planet?.abbrevHI || planet?.abbrevEN || fallback;
}

const TITHI_EN = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami',
  'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
const TITHI_HI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी',
  'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];

// Devanagari for Hindi and Marathi; English names elsewhere.
const usesDevanagari = (language) => language === 'hi' || language === 'mr';

export function tithiLabel({ paksha, indexInPaksha }, language) {
  const deva = usesDevanagari(language);
  const last = indexInPaksha === 15;
  const name = last
    ? (paksha === 'shukla' ? (deva ? 'पूर्णिमा' : 'Purnima') : (deva ? 'अमावस्या' : 'Amavasya'))
    : (deva ? TITHI_HI : TITHI_EN)[indexInPaksha - 1];
  const side = paksha === 'shukla' ? (deva ? 'शुक्ल पक्ष' : 'Shukla Paksha') : (deva ? 'कृष्ण पक्ष' : 'Krishna Paksha');
  return { name, side };
}

export function horizonLabels(language) {
  return usesDevanagari(language)
    ? { asc: 'लग्न', dsc: 'सप्तम', above: 'क्षितिज के ऊपर', aspects: 'दृष्टि' }
    : { asc: 'ASC', dsc: 'DSC', above: 'Above horizon', aspects: 'Aspects (drishti)' };
}
