// Panchang Calculator — Full Vedic Panchang from Astronomical First Principles
// Uses astronomy-engine for precise Sun/Moon longitudes, sunrise/sunset, moonrise/moonset
// Tithi = floor((moonLon - sunLon + 360) % 360 / 12)

import {
  Body,
  GeoVector,
  Ecliptic,
  MakeTime,
  SearchRiseSet,
  Observer,
  EclipticLongitude
} from 'astronomy-engine';

import { RASHIS, NAKSHATRAS } from './constants.js';
import { getLahiriAyanamsha, formatDMS } from './vedic-math.js';

// ─── Tithi Names (30 Tithis per lunar month) ─────────────────
const TITHI_NAMES_EN = [
  'Shukla Pratipada', 'Shukla Dwitiya', 'Shukla Tritiya', 'Shukla Chaturthi', 'Shukla Panchami',
  'Shukla Shashthi', 'Shukla Saptami', 'Shukla Ashtami', 'Shukla Navami', 'Shukla Dashami',
  'Shukla Ekadashi', 'Shukla Dwadashi', 'Shukla Trayodashi', 'Shukla Chaturdashi', 'Purnima',
  'Krishna Pratipada', 'Krishna Dwitiya', 'Krishna Tritiya', 'Krishna Chaturthi', 'Krishna Panchami',
  'Krishna Shashthi', 'Krishna Saptami', 'Krishna Ashtami', 'Krishna Navami', 'Krishna Dashami',
  'Krishna Ekadashi', 'Krishna Dwadashi', 'Krishna Trayodashi', 'Krishna Chaturdashi', 'Amavasya'
];

const TITHI_NAMES_HI = [
  'शुक्ल प्रतिपदा', 'शुक्ल द्वितीया', 'शुक्ल तृतीया', 'शुक्ल चतुर्थी', 'शुक्ल पंचमी',
  'शुक्ल षष्ठी', 'शुक्ल सप्तमी', 'शुक्ल अष्टमी', 'शुक्ल नवमी', 'शुक्ल दशमी',
  'शुक्ल एकादशी', 'शुक्ल द्वादशी', 'शुक्ल त्रयोदशी', 'शुक्ल चतुर्दशी', 'पूर्णिमा',
  'कृष्ण प्रतिपदा', 'कृष्ण द्वितीया', 'कृष्ण तृतीया', 'कृष्ण चतुर्थी', 'कृष्ण पंचमी',
  'कृष्ण षष्ठी', 'कृष्ण सप्तमी', 'कृष्ण अष्टमी', 'कृष्ण नवमी', 'कृष्ण दशमी',
  'कृष्ण एकादशी', 'कृष्ण द्वादशी', 'कृष्ण त्रयोदशी', 'कृष्ण चतुर्दशी', 'अमावस्या'
];

// ─── Yoga Names (27 Yogas) ───────────────────────────────────
const YOGA_NAMES_EN = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma',
  'Dhriti', 'Shoola', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana',
  'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha',
  'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'
];

const YOGA_NAMES_HI = [
  'विष्कम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा',
  'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण',
  'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध',
  'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इन्द्र', 'वैधृति'
];

// ─── Karana Names (11 Karanas, rotating) ─────────────────────
const KARANA_NAMES_EN = [
  'Bava', 'Balava', 'Kaulava', 'Taitila', 'Garija', 'Vanija', 'Vishti',
  'Shakuni', 'Chatushpada', 'Naga', 'Kimstughna'
];

const KARANA_NAMES_HI = [
  'बव', 'बालव', 'कौलव', 'तैतिल', 'गरिजा', 'वणिज', 'विष्टि',
  'शकुनि', 'चतुष्पद', 'नाग', 'किंस्तुघ्न'
];

// ─── Weekday Names ───────────────────────────────────────────
const WEEKDAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_NAMES_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const WEEKDAY_LORDS_EN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

// ─── Hindu Month Names ───────────────────────────────────────
const HINDU_MONTHS_EN = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'
];

const HINDU_MONTHS_HI = [
  'चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद',
  'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'
];

// ─── Ritu (Season) Names ─────────────────────────────────────
const RITU_NAMES_EN = ['Vasanta', 'Grishma', 'Varsha', 'Sharad', 'Hemanta', 'Shishira'];
const RITU_NAMES_HI = ['वसंत', 'ग्रीष्म', 'वर्षा', 'शरद', 'हेमंत', 'शिशिर'];

// ─── Choghadiya Names & Quality ──────────────────────────────
const CHOGHADIYA_DAY_ORDER   = [0, 1, 2, 3, 4, 5, 6, 0]; // Sunday starts with Udveg
const CHOGHADIYA_NIGHT_ORDER = [4, 5, 6, 0, 1, 2, 3, 4];
const CHOGHADIYA = [
  { nameEN: 'Udveg',   nameHI: 'उद्वेग',   quality: 'bad',     lord: 'Sun' },
  { nameEN: 'Char',    nameHI: 'चर',      quality: 'good',    lord: 'Venus' },
  { nameEN: 'Labh',    nameHI: 'लाभ',     quality: 'good',    lord: 'Mercury' },
  { nameEN: 'Amrit',   nameHI: 'अमृत',    quality: 'best',    lord: 'Moon' },
  { nameEN: 'Kaal',    nameHI: 'काल',     quality: 'bad',     lord: 'Saturn' },
  { nameEN: 'Shubh',   nameHI: 'शुभ',     quality: 'good',    lord: 'Jupiter' },
  { nameEN: 'Rog',     nameHI: 'रोग',     quality: 'bad',     lord: 'Mars' }
];

// ─── Rahu Kala order (weekday → period number 1-8) ───────────
// Sunday=8, Monday=2, Tuesday=7, Wednesday=5, Thursday=6, Friday=4, Saturday=3
const RAHU_KALA_ORDER = [8, 2, 7, 5, 6, 4, 3];
const GULIKA_KALA_ORDER = [7, 6, 5, 4, 3, 2, 1];
const YAMAGANDA_ORDER = [5, 4, 3, 2, 1, 8, 7];

// ─── Disha Shool (Inauspicious Travel Directions) ────────────
const DISHA_SHOOL = [
  { directionEN: 'West', directionHI: 'पश्चिम', remedyEN: 'Eat Dalia/Ghee', remedyHI: 'दलिया या घी खाएं' }, // Sunday
  { directionEN: 'East', directionHI: 'पूर्व', remedyEN: 'Look in Mirror', remedyHI: 'दर्पण में चेहरा देखें' }, // Monday
  { directionEN: 'North', directionHI: 'उत्तर', remedyEN: 'Eat Jaggery (Gur)', remedyHI: 'गुड़ खाकर निकलें' }, // Tuesday
  { directionEN: 'North', directionHI: 'उत्तर', remedyEN: 'Eat Coriander', remedyHI: 'धनिया खाकर निकलें' }, // Wednesday
  { directionEN: 'South', directionHI: 'दक्षिण', remedyEN: 'Eat Curd', remedyHI: 'दही खाकर निकलें' }, // Thursday
  { directionEN: 'West', directionHI: 'पश्चिम', remedyEN: 'Eat Barley/Mustard', remedyHI: 'जौ या राई खाकर निकलें' }, // Friday
  { directionEN: 'East', directionHI: 'पूर्व', remedyEN: 'Eat Ginger/Urad', remedyHI: 'अदरक या उड़द खाएं' }  // Saturday
];

// ─── Hora Lords (Standard Chaldean sequence) ─────────────────
const HORA_LORDS_SEQ = [
  { en: 'Sun', hi: 'सूर्य' },
  { en: 'Venus', hi: 'शुक्र' },
  { en: 'Mercury', hi: 'बुध' },
  { en: 'Moon', hi: 'चन्द्र' },
  { en: 'Saturn', hi: 'शनि' },
  { en: 'Jupiter', hi: 'गुरु' },
  { en: 'Mars', hi: 'मंगल' }
];

// Mapping weekday (0=Sun) to starting Hora index in HORA_LORDS_SEQ
const HORA_START_INDEX = [0, 3, 6, 2, 5, 1, 4];



// ═══════════════════════════════════════════════════════════════
// CORE ASTRONOMICAL CALCULATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get tropical ecliptic longitude for a body at a given Date
 */
function getTropicalLon(body, date) {
  const eqj = GeoVector(body, date, true);
  const ect = Ecliptic(eqj);
  return ect.elon;
}

/**
 * Get sidereal longitude (Lahiri ayanamsha subtracted)
 */
function getSiderealLon(body, date) {
  const tropLon = getTropicalLon(body, date);
  const time = MakeTime(date);
  const jd = time.ut + 2451545.0;
  const aya = getLahiriAyanamsha(jd);
  return (tropLon - aya + 360) % 360;
}

/**
 * Get the Moon-Sun elongation (Tithi angle) at a given moment
 * This is the core Tithi formula: (moonLon - sunLon + 360) % 360
 */
function getMoonSunElongation(date) {
  const moonLon = getTropicalLon(Body.Moon, date);
  const sunLon  = getTropicalLon(Body.Sun, date);
  return (moonLon - sunLon + 360) % 360;
}

/**
 * Get current Tithi index (0-29) from elongation
 */
function getTithiIndex(date) {
  const elongation = getMoonSunElongation(date);
  return Math.floor(elongation / 12);
}

/**
 * Binary search to find the exact moment a Tithi/Yoga/Nakshatra boundary is crossed.
 * `valueFn(date)` returns the continuously varying angle.
 * `divisor` = 12 for Tithi, 360/27 for Yoga/Nakshatra.
 * Searches forward from `startDate` up to `maxHours`.
 */
function findElementEndTime(startDate, valueFn, divisor, maxHours = 48) {
  const currentIndex = Math.floor(valueFn(startDate) / divisor);
  
  // First: coarse search in 30-minute steps to find the bracket
  let lo = startDate;
  let hi = null;
  const step = 30 * 60 * 1000; // 30 minutes
  const maxTime = startDate.getTime() + maxHours * 3600000;
  
  for (let t = startDate.getTime() + step; t <= maxTime; t += step) {
    const testDate = new Date(t);
    const testIndex = Math.floor(valueFn(testDate) / divisor);
    if (testIndex !== currentIndex) {
      hi = testDate;
      lo = new Date(t - step);
      break;
    }
  }
  
  if (!hi) return null; // Element doesn't change within window
  
  // Fine binary search to 1-second precision
  for (let i = 0; i < 30; i++) {
    const mid = new Date((lo.getTime() + hi.getTime()) / 2);
    const midIndex = Math.floor(valueFn(mid) / divisor);
    if (midIndex === currentIndex) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  
  return hi;
}


// ═══════════════════════════════════════════════════════════════
// SUNRISE / SUNSET / MOONRISE / MOONSET
// ═══════════════════════════════════════════════════════════════

function getSunriseSet(date, lat, lng) {
  const observer = new Observer(lat, lng, 0);
  
  // Search from midnight local
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  
  let sunrise = null;
  let sunset = null;
  
  try {
    const riseResult = SearchRiseSet(Body.Sun, observer, +1, midnight, 1);
    if (riseResult) sunrise = riseResult.date;
  } catch (e) { /* polar regions */ }
  
  try {
    const setResult = SearchRiseSet(Body.Sun, observer, -1, midnight, 1);
    if (setResult) sunset = setResult.date;
  } catch (e) { /* polar regions */ }
  
  return { sunrise, sunset };
}

function getMoonriseSet(date, lat, lng) {
  const observer = new Observer(lat, lng, 0);
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  
  let moonrise = null;
  let moonset = null;
  
  try {
    const riseResult = SearchRiseSet(Body.Moon, observer, +1, midnight, 1);
    if (riseResult) moonrise = riseResult.date;
  } catch (e) {}
  
  try {
    const setResult = SearchRiseSet(Body.Moon, observer, -1, midnight, 1);
    if (setResult) moonset = setResult.date;
  } catch (e) {}
  
  return { moonrise, moonset };
}


// ═══════════════════════════════════════════════════════════════
// TITHI CALCULATION
// ═══════════════════════════════════════════════════════════════

function calculateTithi(date) {
  const elongation = getMoonSunElongation(date);
  const tithiIndex = Math.floor(elongation / 12);
  const tithiProgress = (elongation % 12) / 12; // 0-1 progress within current tithi
  
  // Find end time of this tithi
  const endTime = findElementEndTime(date, getMoonSunElongation, 12);
  
  // Paksha
  const paksha = tithiIndex < 15 ? 'shukla' : 'krishna';
  
  return {
    index: tithiIndex,
    nameEN: TITHI_NAMES_EN[tithiIndex],
    nameHI: TITHI_NAMES_HI[tithiIndex],
    paksha,
    pakshaEN: paksha === 'shukla' ? 'Shukla Paksha' : 'Krishna Paksha',
    pakshaHI: paksha === 'shukla' ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष',
    number: (tithiIndex % 15) + 1,
    progress: tithiProgress,
    elongation,
    endTime
  };
}


// ═══════════════════════════════════════════════════════════════
// NAKSHATRA CALCULATION (Moon's sidereal position)
// ═══════════════════════════════════════════════════════════════

function calculateNakshatra(date) {
  const moonSidLon = getSiderealLon(Body.Moon, date);
  const nakDegree = 360 / 27; // 13.3333...°
  const nakIndex = Math.floor(moonSidLon / nakDegree) % 27;
  const positionInNak = moonSidLon % nakDegree;
  const progress = positionInNak / nakDegree;
  
  // Pada (quarter)
  const padaDegree = nakDegree / 4;
  const pada = Math.min(Math.floor(positionInNak / padaDegree) + 1, 4);
  
  // End time search (Moon's sidereal longitude crossing nakshatra boundary)
  const endTime = findElementEndTime(date, (d) => getSiderealLon(Body.Moon, d), nakDegree);
  
  const nak = NAKSHATRAS[nakIndex];
  
  return {
    index: nakIndex,
    nameEN: nak.nameEN,
    nameHI: nak.nameHI,
    lord: nak.lord,
    pada,
    progress,
    endTime
  };
}


// ═══════════════════════════════════════════════════════════════
// YOGA CALCULATION — (sunSidLon + moonSidLon) / (360/27)
// ═══════════════════════════════════════════════════════════════

function getYogaAngle(date) {
  const sunLon = getSiderealLon(Body.Sun, date);
  const moonLon = getSiderealLon(Body.Moon, date);
  return (sunLon + moonLon) % 360;
}

function calculateYoga(date) {
  const yogaAngle = getYogaAngle(date);
  const yogaDeg = 360 / 27;
  const yogaIndex = Math.floor(yogaAngle / yogaDeg) % 27;
  const progress = (yogaAngle % yogaDeg) / yogaDeg;
  
  const endTime = findElementEndTime(date, getYogaAngle, yogaDeg);
  
  return {
    index: yogaIndex,
    nameEN: YOGA_NAMES_EN[yogaIndex],
    nameHI: YOGA_NAMES_HI[yogaIndex],
    progress,
    endTime
  };
}


// ═══════════════════════════════════════════════════════════════
// KARANA CALCULATION — Half-Tithi (60 karanas per month)
// ═══════════════════════════════════════════════════════════════

function calculateKarana(date) {
  const elongation = getMoonSunElongation(date);
  const karanaIndex = Math.floor(elongation / 6); // Each karana = 6°
  const progress = (elongation % 6) / 6;
  
  // Karana naming — 4 fixed + 7 rotating
  // Fixed: Kimstughna (0), Shakuni (57), Chatushpada (58), Naga (59)
  // Rotating: positions 1-56 → cycle through Bava(0) to Vishti(6) repeatedly
  let karanaName, karanaNameHI;
  
  if (karanaIndex === 0) {
    karanaName = KARANA_NAMES_EN[10]; // Kimstughna
    karanaNameHI = KARANA_NAMES_HI[10];
  } else if (karanaIndex === 57) {
    karanaName = KARANA_NAMES_EN[7]; // Shakuni
    karanaNameHI = KARANA_NAMES_HI[7];
  } else if (karanaIndex === 58) {
    karanaName = KARANA_NAMES_EN[8]; // Chatushpada
    karanaNameHI = KARANA_NAMES_HI[8];
  } else if (karanaIndex === 59) {
    karanaName = KARANA_NAMES_EN[9]; // Naga
    karanaNameHI = KARANA_NAMES_HI[9];
  } else {
    // Rotating karanas (1-56): cycle 0-6 (Bava to Vishti)
    const rotIndex = (karanaIndex - 1) % 7;
    karanaName = KARANA_NAMES_EN[rotIndex];
    karanaNameHI = KARANA_NAMES_HI[rotIndex];
  }
  
  // Find end time
  const endTime = findElementEndTime(date, getMoonSunElongation, 6);
  
  return {
    index: karanaIndex,
    nameEN: karanaName,
    nameHI: karanaNameHI,
    progress,
    endTime
  };
}


// ═══════════════════════════════════════════════════════════════
// WEEKDAY (Var)
// ═══════════════════════════════════════════════════════════════

function calculateVar(date) {
  const dayIndex = date.getDay();
  return {
    index: dayIndex,
    nameEN: WEEKDAY_NAMES_EN[dayIndex],
    nameHI: WEEKDAY_NAMES_HI[dayIndex],
    lord: WEEKDAY_LORDS_EN[dayIndex]
  };
}


// ═══════════════════════════════════════════════════════════════
// RAHU KALA, GULIKA KALA, YAMAGANDA
// ═══════════════════════════════════════════════════════════════

function calculateKalas(sunrise, sunset, weekday) {
  if (!sunrise || !sunset) return { rahuKala: null, gulikaKala: null, yamaganda: null };
  
  const dayDurationMs = sunset.getTime() - sunrise.getTime();
  const periodMs = dayDurationMs / 8;
  
  function getPeriod(order) {
    const slot = order[weekday] - 1; // 0-indexed
    const start = new Date(sunrise.getTime() + slot * periodMs);
    const end = new Date(start.getTime() + periodMs);
    return { start, end };
  }
  
  return {
    rahuKala: getPeriod(RAHU_KALA_ORDER),
    gulikaKala: getPeriod(GULIKA_KALA_ORDER),
    yamaganda: getPeriod(YAMAGANDA_ORDER)
  };
}


// ═══════════════════════════════════════════════════════════════
// ABHIJIT MUHURAT — Midday ±24 minutes (local noon centered)
// ═══════════════════════════════════════════════════════════════

function calculateAbhijitMuhurat(sunrise, sunset) {
  if (!sunrise || !sunset) return null;
  
  const dayDurationMs = sunset.getTime() - sunrise.getTime();
  const muhuratDuration = dayDurationMs / 15; // Day divided into 15 muhurats
  const midday = new Date(sunrise.getTime() + dayDurationMs / 2);
  
  // Abhijit is the 8th muhurat (middle of the day)
  const start = new Date(sunrise.getTime() + 7 * muhuratDuration);
  const end = new Date(start.getTime() + muhuratDuration);
  
  return { start, end, midday };
}


// ═══════════════════════════════════════════════════════════════
// CHOGHADIYA — Day & Night each divided into 8 periods
// ═══════════════════════════════════════════════════════════════

function calculateChoghadiya(sunrise, sunset, nextSunrise, weekday) {
  if (!sunrise || !sunset) return { day: [], night: [] };
  
  const dayDurationMs = sunset.getTime() - sunrise.getTime();
  const dayPeriodMs = dayDurationMs / 8;
  
  // Day Choghadiya starting index based on weekday
  // Sun=0 (Udveg), Mon=3 (Amrit), Tue=6 (Rog), Wed=2 (Labh), Thu=5 (Shubh), Fri=1 (Char), Sat=4 (Kaal)
  const dayStartMap = [0, 3, 6, 2, 5, 1, 4];
  const nightStartMap = [4, 0, 3, 6, 2, 5, 1];
  
  const dayChoghadiya = [];
  let dayIdx = dayStartMap[weekday];
  for (let i = 0; i < 8; i++) {
    const start = new Date(sunrise.getTime() + i * dayPeriodMs);
    const end = new Date(start.getTime() + dayPeriodMs);
    const chog = CHOGHADIYA[dayIdx % 7];
    dayChoghadiya.push({
      ...chog,
      start,
      end,
      period: i + 1
    });
    dayIdx++;
  }
  
  // Night Choghadiya
  const nightEnd = nextSunrise || new Date(sunset.getTime() + (24 * 3600000 - dayDurationMs));
  const nightDurationMs = nightEnd.getTime() - sunset.getTime();
  const nightPeriodMs = nightDurationMs / 8;
  
  const nightChoghadiya = [];
  let nightIdx = nightStartMap[weekday];
  for (let i = 0; i < 8; i++) {
    const start = new Date(sunset.getTime() + i * nightPeriodMs);
    const end = new Date(start.getTime() + nightPeriodMs);
    const chog = CHOGHADIYA[nightIdx % 7];
    nightChoghadiya.push({
      ...chog,
      start,
      end,
      period: i + 1
    });
    nightIdx++;
  }
  
  return { day: dayChoghadiya, night: nightChoghadiya };
}


// ═══════════════════════════════════════════════════════════════
// HORA — Day & Night each divided into 12 periods
// ═══════════════════════════════════════════════════════════════

function calculateHora(sunrise, sunset, nextSunrise, weekday) {
  if (!sunrise || !sunset) return { day: [], night: [] };
  
  const dayDurationMs = sunset.getTime() - sunrise.getTime();
  const dayHoraMs = dayDurationMs / 12;
  
  const dayHoras = [];
  let currentHoraIdx = HORA_START_INDEX[weekday];
  
  for (let i = 0; i < 12; i++) {
    const start = new Date(sunrise.getTime() + i * dayHoraMs);
    const end = new Date(start.getTime() + dayHoraMs);
    const lord = HORA_LORDS_SEQ[currentHoraIdx % 7];
    dayHoras.push({
      lordEN: lord.en,
      lordHI: lord.hi,
      start,
      end,
      period: i + 1
    });
    currentHoraIdx++;
  }
  
  const nightEnd = nextSunrise || new Date(sunset.getTime() + (24 * 3600000 - dayDurationMs));
  const nightDurationMs = nightEnd.getTime() - sunset.getTime();
  const nightHoraMs = nightDurationMs / 12;
  
  const nightHoras = [];
  for (let i = 0; i < 12; i++) {
    const start = new Date(sunset.getTime() + i * nightHoraMs);
    const end = new Date(start.getTime() + nightHoraMs);
    const lord = HORA_LORDS_SEQ[currentHoraIdx % 7];
    nightHoras.push({
      lordEN: lord.en,
      lordHI: lord.hi,
      start,
      end,
      period: i + 1
    });
    currentHoraIdx++;
  }
  
  return { day: dayHoras, night: nightHoras };
}


// ═══════════════════════════════════════════════════════════════
// HINDU CALENDAR — Month, Samvat, Ritu
// ═══════════════════════════════════════════════════════════════

function calculateHinduCalendar(date, sunSiderealLon, tithiIndex) {
  // Hindu month from Sun's sidereal longitude
  // Sun in Mesha (0-30°) = Vaishakha, etc. 
  // Month mapping: Sun's rashi → corresponding month
  const sunRashiIndex = Math.floor(sunSiderealLon / 30) % 12;
  // Rashi to Month mapping (Amanta system):
  // Mesha(0)→Vaishakha(1), Vrishabha(1)→Jyeshtha(2), ...
  const monthIndex = (sunRashiIndex + 1) % 12;
  
  // Vikram Samvat — Gregorian year + 57 (approx)
  // Vikram Samvat starts around Chaitra Shukla Pratipada
  const gregYear = date.getFullYear();
  const vikramSamvat = gregYear + 57;
  
  // Shaka Samvat — Gregorian year - 78
  const shakaSamvat = gregYear - 78;
  
  // Ritu (Season) — Every 2 months
  const rituIndex = Math.floor(monthIndex / 2) % 6;
  
  // Samvatsara name (60-year cycle, simplified)
  const samvatsaraNames = [
    'Prabhava', 'Vibhava', 'Shukla', 'Pramodoota', 'Prajothpatti',
    'Angirasa', 'Srimukha', 'Bhava', 'Yuva', 'Dhatru',
    'Ishwara', 'Bahudhanya', 'Pramathi', 'Vikrama', 'Vrisha',
    'Chitrabhanu', 'Svabhanu', 'Tarana', 'Parthiva', 'Vyaya',
    'Sarvajitu', 'Sarvadhari', 'Virodhi', 'Vikrita', 'Khara',
    'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukhi',
    'Hevilambi', 'Vilambi', 'Vikari', 'Sharvari', 'Plava',
    'Shubhakrutu', 'Shobhakrutu', 'Krodhi', 'Vishvavasu', 'Parabhava',
    'Plavanga', 'Kilaka', 'Saumya', 'Sadharana', 'Virodhikrutu',
    'Paridhaavi', 'Pramadicha', 'Ananda', 'Rakshasa', 'Nala',
    'Pingala', 'Kalayukti', 'Siddharthi', 'Raudra', 'Durmathi',
    'Dundubhi', 'Rudhirodgari', 'Raktakshi', 'Krodhana', 'Akshaya'
  ];
  
  // Calculate samvatsara from Vikram Samvat
  const samvatsaraIndex = (vikramSamvat - 1) % 60;
  const samvatsaraName = samvatsaraNames[samvatsaraIndex] || 'Unknown';
  
  return {
    monthIndex,
    monthEN: HINDU_MONTHS_EN[monthIndex],
    monthHI: HINDU_MONTHS_HI[monthIndex],
    vikramSamvat,
    shakaSamvat,
    samvatsaraName,
    rituEN: RITU_NAMES_EN[rituIndex],
    rituHI: RITU_NAMES_HI[rituIndex]
  };
}


// ═══════════════════════════════════════════════════════════════
// MOON PHASE — Illumination fraction from elongation
// ═══════════════════════════════════════════════════════════════

function calculateMoonPhase(elongation) {
  // Illumination: (1 - cos(elongation)) / 2
  const illum = (1 - Math.cos(elongation * Math.PI / 180)) / 2;
  
  // Eight phases, each centred on a multiple of 45° (New Moon = 0° ± 22.5°).
  const PHASES = [
    ['New Moon', 'अमावस्या'], ['Waxing Crescent', 'शुक्ल अर्धचन्द्र'], ['First Quarter', 'प्रथम तिमाही'],
    ['Waxing Gibbous', 'शुक्ल त्रिपाद'], ['Full Moon', 'पूर्णिमा'], ['Waning Gibbous', 'कृष्ण त्रिपाद'],
    ['Last Quarter', 'अंतिम तिमाही'], ['Waning Crescent', 'कृष्ण अर्धचन्द्र'],
  ];
  const [phaseNameEN, phaseNameHI] = PHASES[Math.floor((((elongation + 22.5) % 360) + 360) % 360 / 45)];

  return {
    illumination: illum,
    percentage: Math.round(illum * 100),
    elongation,
    phaseNameEN,
    phaseNameHI,
    isWaxing: elongation < 180
  };
}


// ═══════════════════════════════════════════════════════════════
// SUN & MOON RASHI (Sign)
// ═══════════════════════════════════════════════════════════════

function getSunMoonRashi(date) {
  const sunLon = getSiderealLon(Body.Sun, date);
  const moonLon = getSiderealLon(Body.Moon, date);
  
  const sunRashiIdx = Math.floor(sunLon / 30) % 12;
  const moonRashiIdx = Math.floor(moonLon / 30) % 12;
  
  return {
    sun: {
      longitude: sunLon,
      rashiIndex: sunRashiIdx,
      rashiEN: RASHIS[sunRashiIdx].nameEN,
      rashiHI: RASHIS[sunRashiIdx].nameHI,
      degree: formatDMS(sunLon % 30)
    },
    moon: {
      longitude: moonLon,
      rashiIndex: moonRashiIdx,
      rashiEN: RASHIS[moonRashiIdx].nameEN,
      rashiHI: RASHIS[moonRashiIdx].nameHI,
      degree: formatDMS(moonLon % 30)
    }
  };
}


// ═══════════════════════════════════════════════════════════════
// MAIN EXPORT — calculatePanchang()
// ═══════════════════════════════════════════════════════════════

export function calculatePanchang(date, lat = 23.1765, lng = 75.7885) {
  // 1. Sunrise/Sunset
  const { sunrise, sunset } = getSunriseSet(date, lat, lng);
  
  // 2. Moonrise/Moonset
  const { moonrise, moonset } = getMoonriseSet(date, lat, lng);
  
  // 3. Next day sunrise (for Choghadiya night calculation)
  const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0);
  const nextSunrise = getSunriseSet(nextDay, lat, lng).sunrise;
  
  // 4. Core Panchang elements (compute at sunrise time if available, else at given date)
  const computeTime = sunrise || date;
  
  const tithi = calculateTithi(computeTime);
  const nakshatra = calculateNakshatra(computeTime);
  const yoga = calculateYoga(computeTime);
  const karana = calculateKarana(computeTime);
  const vara = calculateVar(date);
  
  // 5. Moon phase
  const moonPhase = calculateMoonPhase(tithi.elongation);
  
  // 6. Sun & Moon Rashi
  const rashis = getSunMoonRashi(computeTime);
  
  // 7. Auspicious/Inauspicious timings
  const kalas = calculateKalas(sunrise, sunset, date.getDay());
  const abhijit = calculateAbhijitMuhurat(sunrise, sunset);
  
  // 8. Choghadiya & Hora & Disha Shool
  const choghadiya = calculateChoghadiya(sunrise, sunset, nextSunrise, date.getDay());
  const hora = calculateHora(sunrise, sunset, nextSunrise, date.getDay());
  const dishaShool = DISHA_SHOOL[date.getDay()];
  
  // 9. Hindu Calendar
  const hinduCal = calculateHinduCalendar(date, rashis.sun.longitude, tithi.index);
  
  return {
    date: date.toISOString().split('T')[0],
    location: { lat, lng },
    
    // Core 5 Panchang elements
    tithi,
    nakshatra,
    yoga,
    karana,
    vara,
    
    // Astronomical
    sunrise,
    sunset,
    moonrise,
    moonset,
    moonPhase,
    sunRashi: rashis.sun,
    moonRashi: rashis.moon,
    
    // Auspicious Timings
    rahuKala: kalas.rahuKala,
    gulikaKala: kalas.gulikaKala,
    yamaganda: kalas.yamaganda,
    abhijitMuhurat: abhijit,
    
    // Choghadiya, Hora, Disha Shool
    choghadiya,
    hora,
    dishaShool,
    
    // Hindu Calendar
    hinduCalendar: hinduCal
  };
}
