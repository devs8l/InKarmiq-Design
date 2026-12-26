// Plain-language text (English / Hindi) for delta changes and the copyable 15-day summary.
import { PLANETS, RASHIS, NAKSHATRAS } from '../constants.js';

const isHindi = (lang) => lang === 'hi' || lang === 'mr';

export const SECTION_TITLES = Object.freeze({
  moon: { en: 'Moon: house and nakshatra', hi: 'चंद्रमा: भाव और नक्षत्र' },
  dasha: { en: 'Your dasha and today’s transits', hi: 'महादशा, अंतर्दशा और गोचर' },
  natal: { en: 'Transits over your birth planets', hi: 'जन्म ग्रहों पर गोचर' },
  motion: { en: 'Speed, combust, retrograde, direct', hi: 'गति, अस्त, वक्री, मार्गी' },
  wealth: { en: 'Wealth, business and gains houses', hi: 'धन, व्यवसाय और लाभ भाव' },
});

const HOUSE_LABEL = {
  2: { en: 'wealth', hi: 'धन' },
  7: { en: 'business', hi: 'व्यवसाय' },
  10: { en: 'career', hi: 'कर्म' },
  11: { en: 'gains', hi: 'लाभ' },
};

function planetName(id, lang) {
  if (id === 'Lagna') return isHindi(lang) ? 'लग्न' : 'Lagna';
  const p = PLANETS.find((x) => x.id === id);
  return p ? (isHindi(lang) ? p.nameHI : p.nameEN) : id;
}
const nakName = (i, lang) => (isHindi(lang) ? NAKSHATRAS[i].nameHI : NAKSHATRAS[i].nameEN);
const signName = (i, lang) => (isHindi(lang) ? RASHIS[i].nameHI : RASHIS[i].nameEN);

function ordinal(n) {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  return `${n}${s}`;
}
const house = (n, lang) => (isHindi(lang) ? `${n}वें भाव` : `${ordinal(n)} house`);

const MOTION = {
  retrograde: { en: (p) => `${p} turns retrograde`, hi: (p) => `${p} वक्री हुआ` },
  direct: { en: (p) => `${p} turns direct`, hi: (p) => `${p} मार्गी हुआ` },
  stationary: { en: (p) => `${p} is nearly stationary`, hi: (p) => `${p} लगभग स्थिर` },
  combust: { en: (p) => `${p} becomes combust`, hi: (p) => `${p} अस्त हुआ` },
  uncombust: { en: (p) => `${p} is no longer combust`, hi: (p) => `${p} अस्त से बाहर (उदय)` },
  faster: { en: (p, c) => `${p} speeds up ${Math.abs(c.percent)}%`, hi: (p, c) => `${p} की गति ${Math.abs(c.percent)}% बढ़ी` },
  slower: { en: (p, c) => `${p} slows down ${Math.abs(c.percent)}%`, hi: (p, c) => `${p} की गति ${Math.abs(c.percent)}% घटी` },
};

function contactText(c, natalId, lang, suffix = '') {
  const t = planetName(c.transit, lang);
  const n = planetName(natalId, lang);
  const hi = isHindi(lang);
  if (c.kind.endsWith('exact')) return hi ? `${t} आज आपके जन्म ${n} के ऊपर से गुज़रा${suffix}` : `${t} crosses your birth ${n} today${suffix}`;
  if (c.kind.endsWith('entering')) return hi ? `${t} आपके जन्म ${n} के पास आया (${c.orb}°)${suffix}` : `${t} comes within ${c.orb}° of your birth ${n}${suffix}`;
  return hi ? `${t} आपके जन्म ${n} से दूर हुआ${suffix}` : `${t} moves away from your birth ${n}${suffix}`;
}

export function describeChange(section, c, lang = 'en') {
  const hi = isHindi(lang);
  const key = hi ? 'hi' : 'en';
  switch (section) {
    case 'moon': {
      const moon = planetName('Moon', lang);
      if (c.kind === 'nakshatra') return hi ? `${moon} ${nakName(c.from, lang)} से ${nakName(c.to, lang)} नक्षत्र में` : `${moon} moves from ${nakName(c.from, lang)} to ${nakName(c.to, lang)}`;
      if (c.kind === 'pada') return hi ? `${moon} ${nakName(c.nakshatra, lang)} के पद ${c.to} में` : `${moon} enters pada ${c.to} of ${nakName(c.nakshatra, lang)}`;
      if (c.kind === 'sign') return hi ? `${moon} ${signName(c.to, lang)} राशि में` : `${moon} enters ${signName(c.to, lang)}`;
      if (c.kind === 'house') return hi ? `${moon} आपके ${house(c.from, lang)} से ${house(c.to, lang)} में` : `${moon} moves from your ${house(c.from, lang)} to your ${house(c.to, lang)}`;
      break;
    }
    case 'dasha': {
      const lord = planetName(c.lord, lang);
      if (c.kind === 'dasha-start') {
        if (c.level === 'maha') return hi ? `${lord} महादशा आज से शुरू` : `${lord} Mahadasha begins today`;
        return hi ? `${lord} अंतर्दशा आज से शुरू` : `${lord} Antardasha begins today`;
      }
      if (c.kind === 'lord-house') return hi ? `दशा स्वामी ${lord} आपके ${house(c.to, lang)} में आया` : `Dasha lord ${lord} moves into your ${house(c.to, lang)}`;
      if (c.kind === 'lord-motion') return `${hi ? 'दशा स्वामी' : 'Dasha lord'}: ${MOTION[c.event][key](lord, c)}`;
      if (c.kind.startsWith('lord-contact')) return contactText(c, c.lord, lang, hi ? ' (दशा स्वामी)' : ' (your dasha lord)');
      break;
    }
    case 'natal':
      return contactText(c, c.natal, lang);
    case 'motion':
      return MOTION[c.kind][key](planetName(c.planet, lang), c);
    case 'wealth': {
      const p = planetName(c.planet, lang);
      const label = HOUSE_LABEL[c.house][key];
      if (c.kind === 'entered') return hi ? `${p} आपके ${house(c.house, lang)} (${label}) में आया` : `${p} enters your ${house(c.house, lang)} (${label})`;
      return hi ? `${p} ${house(c.house, lang)} (${label}) से निकला` : `${p} leaves your ${house(c.house, lang)} (${label})`;
    }
    default:
      break;
  }
  return '';
}

export function dayLabel(date, lang = 'en') {
  const locale = isHindi(lang) ? 'hi-IN' : 'en-GB';
  const day = date.getDate();
  const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(date);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
  return `${day} ${month} (${weekday})`;
}

export function formatDeltaText(range, lang = 'en', { todayIndex = -1 } = {}) {
  const hi = isHindi(lang);
  const first = range[0]?.date;
  const last = range[range.length - 1]?.date;
  const lines = [
    hi
      ? `InKarmiq दैनिक डेल्टा · ${range.length} दिन (${dayLabel(first, lang)} से ${dayLabel(last, lang)})`
      : `InKarmiq Daily Delta · ${range.length} days (${dayLabel(first, lang)} to ${dayLabel(last, lang)})`,
  ];
  if (range.length && !range[0].delta.personal) {
    lines.push(hi ? '(सामान्य आकाश। अपने भाव और दशा के लिए जन्म विवरण जोड़ें।)' : '(General sky only. Add birth details for your houses and dasha.)');
  }
  range.forEach(({ date, delta }, i) => {
    lines.push('');
    const todayTag = i === todayIndex ? (hi ? ' · आज' : ' · TODAY') : '';
    lines.push(`${dayLabel(date, lang)} · ${delta.total} ${hi ? 'बदलाव' : delta.total === 1 ? 'change' : 'changes'}${todayTag}`);
    const items = delta.sections.flatMap((s) => s.changes.map((c) => describeChange(s.id, c, lang))).filter(Boolean);
    if (!items.length) lines.push(hi ? '• शांत दिन, कुछ नया नहीं' : '• Quiet day, nothing new');
    for (const item of items) lines.push(`• ${item}`);
  });
  lines.push('', 'inkarmiq.com/transits/');
  return lines.join('\n');
}
