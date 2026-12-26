// Vedic Planetary Position Calculator using astronomy-engine

import { 
  SiderealTime,
  Body,
  MakeTime,
  GeoVector,
  Ecliptic
} from 'astronomy-engine';
import { PLANETS } from './constants.js';
import { getRashiDetails, getNakshatraDetails, getLahiriAyanamsha, formatDMS } from './vedic-math.js';
import { MEAN_NODE_SPEED, meanNodeTropical, trueNodeTropical } from './lunar-nodes.js';

// Map our planet IDs to astronomy-engine Body targets
const BODY_MAP = {
  'Sun': Body.Sun,
  'Moon': Body.Moon,
  'Mars': Body.Mars,
  'Mercury': Body.Mercury,
  'Jupiter': Body.Jupiter,
  'Venus': Body.Venus,
  'Saturn': Body.Saturn
};

/**
 * Calculates geocentric tropical coordinates (longitude & latitude) of a body.
 */
function getTropicalCoords(body, date) {
  const eqj = GeoVector(body, date, true);
  const ect = Ecliptic(eqj);
  return { lon: ect.elon, lat: ect.elat };
}

function getTropicalLongitude(body, date) {
  return getTropicalCoords(body, date).lon;
}

/**
 * Computes speed of planet in degrees per day.
 */
function getPlanetSpeed(body, date) {
  const d1 = date;
  // Offset by 1 hour to find rate of change
  const d2 = new Date(date.getTime() + 60 * 60 * 1000); 
  
  const lon1 = getTropicalLongitude(body, d1);
  const lon2 = getTropicalLongitude(body, d2);
  
  let diff = lon2 - lon1;
  if (diff < -180) diff += 360;
  if (diff > 180) diff -= 360;
  
  return diff * 24.0; // convert degrees/hour to degrees/day
}

/**
 * Evaluates the astrological dignity of a planet based on its sign and longitude.
 */
function getDignity(planetId, rashiName, degreeInRashi) {
  // Classic Vedic dignity rules
  switch(planetId) {
    case 'Sun':
      if (rashiName === 'Aries' && degreeInRashi <= 10) return 'Exalted (Deep)';
      if (rashiName === 'Aries') return 'Exalted';
      if (rashiName === 'Libra' && degreeInRashi <= 10) return 'Debilitated (Deep)';
      if (rashiName === 'Libra') return 'Debilitated';
      if (rashiName === 'Leo' && degreeInRashi <= 20) return 'Moolatrikona';
      if (rashiName === 'Leo') return 'Own Sign';
      if (['Aries', 'Scorpio', 'Cancer', 'Sagittarius', 'Pisces'].includes(rashiName)) return "Friend's House";
      if (['Gemini', 'Virgo', 'Libra', 'Taurus', 'Capricorn', 'Aquarius'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    case 'Moon':
      if (rashiName === 'Taurus' && degreeInRashi <= 3) return 'Exalted (Deep)';
      if (rashiName === 'Taurus') return 'Exalted / Moolatrikona';
      if (rashiName === 'Scorpio' && degreeInRashi <= 3) return 'Debilitated (Deep)';
      if (rashiName === 'Scorpio') return 'Debilitated';
      if (rashiName === 'Cancer') return 'Own Sign';
      if (['Aries', 'Leo', 'Sagittarius', 'Pisces', 'Gemini', 'Virgo'].includes(rashiName)) return "Friend's House";
      return 'Neutral House';

    case 'Mars':
      if (rashiName === 'Capricorn' && degreeInRashi <= 28) return 'Exalted (Deep)';
      if (rashiName === 'Capricorn') return 'Exalted';
      if (rashiName === 'Cancer' && degreeInRashi <= 28) return 'Debilitated (Deep)';
      if (rashiName === 'Cancer') return 'Debilitated';
      if (rashiName === 'Aries' && degreeInRashi <= 12) return 'Moolatrikona';
      if (['Aries', 'Scorpio'].includes(rashiName)) return 'Own Sign';
      if (['Cancer', 'Leo', 'Sagittarius', 'Pisces'].includes(rashiName)) return "Friend's House";
      if (['Gemini', 'Virgo'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    case 'Mercury':
      if (rashiName === 'Virgo' && degreeInRashi <= 15) return 'Exalted / Moolatrikona';
      if (rashiName === 'Virgo' && degreeInRashi <= 20) return 'Own Sign';
      if (rashiName === 'Pisces' && degreeInRashi <= 15) return 'Debilitated (Deep)';
      if (rashiName === 'Pisces') return 'Debilitated';
      if (rashiName === 'Gemini') return 'Own Sign';
      if (['Taurus', 'Libra', 'Leo'].includes(rashiName)) return "Friend's House";
      if (['Cancer'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    case 'Jupiter':
      if (rashiName === 'Cancer' && degreeInRashi <= 5) return 'Exalted (Deep)';
      if (rashiName === 'Cancer') return 'Exalted';
      if (rashiName === 'Capricorn' && degreeInRashi <= 5) return 'Debilitated (Deep)';
      if (rashiName === 'Capricorn') return 'Debilitated';
      if (rashiName === 'Sagittarius' && degreeInRashi <= 10) return 'Moolatrikona';
      if (['Sagittarius', 'Pisces'].includes(rashiName)) return 'Own Sign';
      if (['Aries', 'Taurus', 'Leo', 'Scorpio'].includes(rashiName)) return "Friend's House";
      if (['Gemini', 'Virgo'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    case 'Venus':
      if (rashiName === 'Pisces' && degreeInRashi <= 15) return 'Exalted (Deep)';
      if (rashiName === 'Pisces') return 'Exalted';
      if (rashiName === 'Virgo' && degreeInRashi <= 15) return 'Debilitated (Deep)';
      if (rashiName === 'Virgo') return 'Debilitated';
      if (rashiName === 'Libra' && degreeInRashi <= 15) return 'Moolatrikona';
      if (['Taurus', 'Libra'].includes(rashiName)) return 'Own Sign';
      if (['Gemini', 'Virgo', 'Capricorn', 'Aquarius'].includes(rashiName)) return "Friend's House";
      if (['Sun', 'Moon'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    case 'Saturn':
      if (rashiName === 'Libra' && degreeInRashi <= 20) return 'Exalted (Deep)';
      if (rashiName === 'Libra') return 'Exalted';
      if (rashiName === 'Aries' && degreeInRashi <= 20) return 'Debilitated (Deep)';
      if (rashiName === 'Aries') return 'Debilitated';
      if (rashiName === 'Aquarius' && degreeInRashi <= 20) return 'Moolatrikona';
      if (['Capricorn', 'Aquarius'].includes(rashiName)) return 'Own Sign';
      if (['Gemini', 'Virgo', 'Taurus', 'Libra'].includes(rashiName)) return "Friend's House";
      if (['Aries', 'Leo', 'Cancer', 'Scorpio'].includes(rashiName)) return "Enemy's House";
      return 'Neutral House';

    default:
      return 'Neutral House';
  }
}

/**
 * Calculates positions for all 9 Vedic planets + Ascendant
 */
export function calculateVedicPositions(date, lat = 23.1765, lng = 75.7885) {
  const time = MakeTime(date);
  const julianDate = time.ut + 2451545.0;
  const ayanamsha = getLahiriAyanamsha(julianDate);

  const planetsData = PLANETS.map(planet => {
    let rawLon = 0;
    let latitude = 0;
    let speed = 0;
    let trueNodeLon = null;

    if (BODY_MAP[planet.id]) {
      // Standard Planet
      const body = BODY_MAP[planet.id];
      const coords = getTropicalCoords(body, date);
      rawLon = coords.lon;
      latitude = coords.lat;
      speed = getPlanetSpeed(body, date);
    } else if (planet.id === 'Rahu' || planet.id === 'Ketu') {
      // Mean node (drikpanchang's default Rahu); the true node is kept alongside.
      const flip = planet.id === 'Ketu' ? 180 : 0;
      rawLon = (meanNodeTropical(date) + flip) % 360;
      trueNodeLon = (trueNodeTropical(date) + flip) % 360;
      speed = MEAN_NODE_SPEED;
    }

    // Convert Tropical to Sidereal (Lahiri)
    const siderealLongitude = (rawLon - ayanamsha + 360) % 360;
    const rashi = getRashiDetails(siderealLongitude);
    const nak = getNakshatraDetails(siderealLongitude);
    const isRetrograde = speed < 0;
    const dignity = getDignity(planet.id, rashi.rashiName, rashi.degreeInRashi);

    return {
      id: planet.id,
      nameEN: planet.nameEN,
      nameHI: planet.nameHI,
      symbol: planet.symbol,
      abbrevEN: planet.abbrevEN,
      abbrevHI: planet.abbrevHI,
      color: planet.color,
      rawLongitude: siderealLongitude,
      speed,
      isRetrograde,
      dignity,
      rashi: rashi.rashiName,
      rashiHI: rashi.rashiNameHI,
      rashiLord: rashi.rashiLord,
      degreeInRashi: rashi.formattedDegree,
      degreeInRashiHI: rashi.formattedDegreeHI,
      nakshatra: nak.nameEN,
      nakshatraHI: nak.nameHI,
      nakshatraLord: nak.lord,
      pada: nak.pada,
      padaLord: nak.padaLord,
      padaRashiNameEN: nak.padaRashiNameEN,
      padaRashiNameHI: nak.padaRashiNameHI,
      padaRashiSymbol: nak.padaRashiSymbol,
      latitude,
      fullDegree: formatDMS(siderealLongitude),
      ...(trueNodeLon === null ? {} : { trueLongitude: (trueNodeLon - ayanamsha + 360) % 360 })
    };
  });

  // Calculate Ascendant (Lagna)
  // Sidereal time is converted to local meridian (Ujjain or custom coordinates)
  const siderealTimeHours = SiderealTime(date);
  const localSiderealTime = (siderealTimeHours * 15 + lng + 360) % 360;
  
  // Lagna follows the true sky: sidereal time from UT (matches appliedjyotish.com and the
  // Meeus formula). drikpanchang's Lagna runs ~ΔT (10–16′) ahead; we deliberately don't copy that.
  // Mean obliquity of the ecliptic of date (IAU 2006)
  const tCent = time.tt / 36525;
  const obliquity = 23.439279444 - (46.815 * tCent + 0.00059 * tCent * tCent - 0.001813 * tCent ** 3) / 3600;
  const rad = Math.PI / 180;
  
  // Calculate Ascendant degree (Lagna) on local horizon using standard RAMC projection formula
  const ramc = localSiderealTime * rad;
  const obliq = obliquity * rad;
  const phi = lat * rad;
  
  let ascTropical = Math.atan2(-Math.cos(ramc), Math.sin(ramc) * Math.cos(obliq) + Math.tan(phi) * Math.sin(obliq)) / rad;
  ascTropical = (ascTropical + 180) % 360;
  
  const ascSidereal = (ascTropical - ayanamsha + 360) % 360;
  const ascRashi = getRashiDetails(ascSidereal);
  const ascNak = getNakshatraDetails(ascSidereal);

  const ascendantObj = {
    id: 'Ascendant',
    nameEN: 'Ascendant',
    nameHI: 'लग्न',
    symbol: 'Asc',
    abbrevEN: 'As',
    abbrevHI: 'ल',
    color: 'var(--col-ascendant)',
    rawLongitude: ascSidereal,
    speed: 0,
    isRetrograde: false,
    dignity: 'Not Applicable',
    rashi: ascRashi.rashiName,
    rashiHI: ascRashi.rashiNameHI,
    rashiLord: ascRashi.rashiLord,
    degreeInRashi: ascRashi.formattedDegree,
    degreeInRashiHI: ascRashi.formattedDegreeHI,
    nakshatra: ascNak.nameEN,
    nakshatraHI: ascNak.nameHI,
    nakshatraLord: ascNak.lord,
    pada: ascNak.pada,
    padaLord: ascNak.padaLord,
    padaRashiNameEN: ascNak.padaRashiNameEN,
    padaRashiNameHI: ascNak.padaRashiNameHI,
    padaRashiSymbol: ascNak.padaRashiSymbol,
    latitude: 0,
    fullDegree: formatDMS(ascSidereal)
  };

  return {
    date: date.toISOString().split('T')[0],
    ayanamsha: formatDMS(ayanamsha),
    planets: [...planetsData, ascendantObj]
  };
}
