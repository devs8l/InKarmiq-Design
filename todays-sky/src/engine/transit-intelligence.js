// Transit Intelligence Engine — Moon-First Awareness Layer
// Pure computation, zero DOM. Feeds all 8 intelligence features.

import {
  Body,
  GeoVector,
  Ecliptic,
  MakeTime
} from 'astronomy-engine';

import { calculateVedicPositions } from './calculator.js';
import { PLANETS, NAKSHATRAS, RASHIS } from './constants.js';
import { getLahiriAyanamsha, getNakshatraDetails, getRashiDetails } from './vedic-math.js';
import { calculatePanchang } from './panchang-calculator.js';

// ═══════════════════════════════════════════════════════════════
// ASTRONOMICAL HELPERS
// ═══════════════════════════════════════════════════════════════

function getTropicalLon(body, date) {
  const eqj = GeoVector(body, date, true);
  const ect = Ecliptic(eqj);
  return ect.elon;
}

// Import MakeTime properly is already done at the top, we just use it directly
function getSidLon(body, date) {
  const tropLon = getTropicalLon(body, date);
  const time = MakeTime(date);
  const jd = time.ut + 2451545.0;
  const aya = getLahiriAyanamsha(jd);
  return (tropLon - aya + 360) % 360;
}

// getSidLon defined once

const BODY_MAP = {
  'Sun': Body.Sun,
  'Moon': Body.Moon,
  'Mars': Body.Mars,
  'Mercury': Body.Mercury,
  'Jupiter': Body.Jupiter,
  'Venus': Body.Venus,
  'Saturn': Body.Saturn
};

// ═══════════════════════════════════════════════════════════════
// TIME FORMATTING
// ═══════════════════════════════════════════════════════════════

function formatTimeRemaining(ms) {
  if (ms <= 0) return '0m';
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatTimeRemainingHI(ms) {
  if (ms <= 0) return '0मि';
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}दि`;
  if (hours > 0) return `${hours}घं ${minutes}मि`;
  return `${minutes}मि`;
}

// ═══════════════════════════════════════════════════════════════
// BINARY SEARCH — Find when a sidereal longitude crosses a boundary
// ═══════════════════════════════════════════════════════════════

function findBoundaryCrossing(startDate, bodyId, divisor, maxHours = 72) {
  const body = BODY_MAP[bodyId];
  if (!body) return null;

  const valueFn = (d) => getSidLon(body, d);
  const currentIndex = Math.floor(valueFn(startDate) / divisor);

  // Coarse search
  const step = bodyId === 'Moon' ? 30 * 60 * 1000 : 6 * 3600 * 1000; // 30min for Moon, 6h for others
  const maxTime = startDate.getTime() + maxHours * 3600000;

  let lo = startDate;
  let hi = null;

  for (let t = startDate.getTime() + step; t <= maxTime; t += step) {
    const testDate = new Date(t);
    const testIndex = Math.floor(valueFn(testDate) / divisor);
    if (testIndex !== currentIndex) {
      hi = testDate;
      lo = new Date(t - step);
      break;
    }
  }

  if (!hi) return null;

  // Fine binary search to ~1 second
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

// Find when Moon's pada changes (each pada = 3.333°)
function findMoonPadaChange(date) {
  const padaDeg = 360 / 108; // 3.333...°
  return findBoundaryCrossing(date, 'Moon', padaDeg, 48);
}

// Find when Moon's nakshatra changes (each nak = 13.333°)
function findMoonNakshatraChange(date) {
  const nakDeg = 360 / 27; // 13.333...°
  return findBoundaryCrossing(date, 'Moon', nakDeg, 72);
}

// Find when a planet changes sign (each sign = 30°)
function findSignChange(date, planetId, maxHours = 720) {
  return findBoundaryCrossing(date, planetId, 30, maxHours);
}

// ═══════════════════════════════════════════════════════════════
// COMBUSTION DETECTION
// ═══════════════════════════════════════════════════════════════

const COMBUSTION_THRESHOLDS = {
  'Mercury': { direct: 14, retro: 12 },
  'Venus': { direct: 10, retro: 8 },
  'Mars': { direct: 17, retro: 17 },
  'Jupiter': { direct: 11, retro: 11 },
  'Saturn': { direct: 15, retro: 15 }
};

export function checkCombustion(planets) {
  const sun = planets.find(p => p.id === 'Sun');
  if (!sun) return {};

  const results = {};

  for (const [planetId, thresholds] of Object.entries(COMBUSTION_THRESHOLDS)) {
    const planet = planets.find(p => p.id === planetId);
    if (!planet) continue;

    let angularSep = Math.abs(planet.rawLongitude - sun.rawLongitude);
    if (angularSep > 180) angularSep = 360 - angularSep;

    const threshold = planet.isRetrograde ? thresholds.retro : thresholds.direct;
    results[planetId] = {
      isCombust: angularSep < threshold,
      separation: angularSep,
      threshold,
      approachingCombustion: angularSep < threshold * 1.5 && angularSep >= threshold
    };
  }

  return results;
}

// ═══════════════════════════════════════════════════════════════
// SPEED CLASSIFICATION
// ═══════════════════════════════════════════════════════════════

const MEAN_SPEEDS = {
  'Sun': 0.9856,
  'Moon': 13.176,
  'Mars': 0.524,
  'Mercury': 1.383,
  'Jupiter': 0.083,
  'Venus': 1.2,
  'Saturn': 0.034
};

function classifySpeed(planetId, speed) {
  const mean = MEAN_SPEEDS[planetId];
  if (!mean) return null;

  const absSpeed = Math.abs(speed);
  const ratio = absSpeed / mean;

  // Stationing: speed < 5% of mean
  if (ratio < 0.05) return 'Stationing';
  if (speed < 0) return 'Retrograde';
  if (ratio > 1.3) return 'Fast';
  if (ratio < 0.5) return 'Slow';
  return null;
}

// ═══════════════════════════════════════════════════════════════
// MOON CLOCK
// ═══════════════════════════════════════════════════════════════

function computeMoonClock(date, lat, lng) {
  const moonLon = getSidLon(Body.Moon, date);
  const nakDeg = 360 / 27;
  const padaDeg = 360 / 108;

  const nakIndex = Math.floor(moonLon / nakDeg) % 27;
  const posInNak = moonLon % nakDeg;
  const pada = Math.min(Math.floor(posInNak / (nakDeg / 4)) + 1, 4);
  const posInPada = posInNak % (nakDeg / 4);
  const padaProgress = posInPada / (nakDeg / 4);
  const nakshatraProgress = posInNak / nakDeg;

  const nak = NAKSHATRAS[nakIndex];

  // Find next pada boundary
  const nextPadaTime = findMoonPadaChange(date);
  const nextPadaMs = nextPadaTime ? nextPadaTime.getTime() - date.getTime() : null;

  // Find next nakshatra boundary
  const nextNakTime = findMoonNakshatraChange(date);
  const nextNakMs = nextNakTime ? nextNakTime.getTime() - date.getTime() : null;

  // Moon rashi
  const rashiIndex = Math.floor(moonLon / 30) % 12;
  const rashi = RASHIS[rashiIndex];

  return {
    nakshatra: nak.nameEN,
    nakshatraHI: nak.nameHI,
    nakshatraIndex: nakIndex,
    pada,
    padaProgress: Math.min(padaProgress, 1),
    nakshatraProgress: Math.min(nakshatraProgress, 1),
    nextPadaMs,
    nextPadaText: nextPadaMs ? formatTimeRemaining(nextPadaMs) : '--',
    nextPadaTextHI: nextPadaMs ? formatTimeRemainingHI(nextPadaMs) : '--',
    nextNakshatraMs: nextNakMs,
    nextNakshatraText: nextNakMs ? formatTimeRemaining(nextNakMs) : '--',
    nextNakshatraTextHI: nextNakMs ? formatTimeRemainingHI(nextNakMs) : '--',
    rashi: rashi.nameEN,
    rashiHI: rashi.nameHI,
    moonLongitude: moonLon
  };
}

// ═══════════════════════════════════════════════════════════════
// NEXT SKY EVENT
// ═══════════════════════════════════════════════════════════════

function computeNextSkyEvent(date, lat, lng, moonClock, planets) {
  const events = [];
  const now = date.getTime();

  // Moon pada change (always first candidate)
  if (moonClock.nextPadaMs && moonClock.nextPadaMs > 0) {
    const nextPadaTime = new Date(now + moonClock.nextPadaMs);
    const nextMoonLon = getSidLon(Body.Moon, nextPadaTime);
    const nextNakDetails = getNakshatraDetails(nextMoonLon);
    events.push({
      label: `Moon enters ${nextNakDetails.nameEN} Pada ${nextNakDetails.pada}`,
      labelHI: `चन्द्र ${NAKSHATRAS[nextNakDetails.nakshatraIndex]?.nameHI || nextNakDetails.nameEN} पद ${nextNakDetails.pada} में`,
      icon: '🌙',
      remainingMs: moonClock.nextPadaMs,
      remainingText: moonClock.nextPadaText,
      remainingTextHI: moonClock.nextPadaTextHI,
      type: 'moon_pada'
    });
  }

  // Moon nakshatra change
  if (moonClock.nextNakshatraMs && moonClock.nextNakshatraMs > 0) {
    const nextNakTime = new Date(now + moonClock.nextNakshatraMs);
    const nextMoonLon = getSidLon(Body.Moon, nextNakTime);
    const nextNakDetails = getNakshatraDetails(nextMoonLon);
    events.push({
      label: `Moon enters ${nextNakDetails.nameEN}`,
      labelHI: `चन्द्र ${NAKSHATRAS[nextNakDetails.nakshatraIndex]?.nameHI || nextNakDetails.nameEN} में प्रवेश`,
      icon: '🌙',
      remainingMs: moonClock.nextNakshatraMs,
      remainingText: moonClock.nextNakshatraText,
      remainingTextHI: moonClock.nextNakshatraTextHI,
      type: 'moon_nakshatra'
    });
  }

  // Planet sign changes (scan slow planets)
  const scanPlanets = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  for (const planetId of scanPlanets) {
    const signChangeTime = findSignChange(date, planetId, 720); // scan up to 30 days
    if (signChangeTime) {
      const remainingMs = signChangeTime.getTime() - now;
      if (remainingMs > 0 && remainingMs < 30 * 24 * 3600000) {
        const newLon = getSidLon(BODY_MAP[planetId], signChangeTime);
        const newRashi = getRashiDetails(newLon);
        const planet = PLANETS.find(p => p.id === planetId);
        events.push({
          label: `${planet?.nameEN || planetId} enters ${newRashi.rashiName}`,
          labelHI: `${planet?.nameHI || planetId} ${newRashi.rashiNameHI} में प्रवेश`,
          icon: planet?.symbol || '●',
          remainingMs,
          remainingText: formatTimeRemaining(remainingMs),
          remainingTextHI: formatTimeRemainingHI(remainingMs),
          type: 'sign_change'
        });
      }
    }
  }

  // Sort by soonest
  events.sort((a, b) => a.remainingMs - b.remainingMs);

  return events[0] || null;
}

// ═══════════════════════════════════════════════════════════════
// WHAT CHANGED (24h diff)
// ═══════════════════════════════════════════════════════════════

function computeWhatChanged(date, lat, lng) {
  const changes = [];
  const yesterday = new Date(date.getTime() - 24 * 3600 * 1000);

  const posNow = calculateVedicPositions(date, lat, lng);
  const posYesterday = calculateVedicPositions(yesterday, lat, lng);

  for (const pNow of posNow.planets) {
    if (pNow.id === 'Ascendant') continue;
    const pYest = posYesterday.planets.find(p => p.id === pNow.id);
    if (!pYest) continue;

    const planet = PLANETS.find(p => p.id === pNow.id);
    const nameEN = planet?.nameEN || pNow.id;
    const nameHI = planet?.nameHI || pNow.id;
    const icon = planet?.symbol || '●';

    // Nakshatra change
    if (pNow.nakshatra !== pYest.nakshatra) {
      changes.push({
        text: `${nameEN} moved to ${pNow.nakshatra} Pada ${pNow.pada}`,
        textHI: `${nameHI} ${pNow.nakshatraHI} पद ${pNow.pada} में`,
        icon
      });
    }
    // Pada change (within same nakshatra)
    else if (pNow.pada !== pYest.pada) {
      changes.push({
        text: `${nameEN} entered ${pNow.nakshatra} Pada ${pNow.pada}`,
        textHI: `${nameHI} ${pNow.nakshatraHI} पद ${pNow.pada} में`,
        icon
      });
    }

    // Rashi change
    if (pNow.rashi !== pYest.rashi) {
      changes.push({
        text: `${nameEN} entered ${pNow.rashi}`,
        textHI: `${nameHI} ${pNow.rashiHI} राशि में`,
        icon
      });
    }

    // Retrograde toggle
    if (pNow.isRetrograde !== pYest.isRetrograde) {
      changes.push({
        text: `${nameEN} turned ${pNow.isRetrograde ? 'Retrograde' : 'Direct'}`,
        textHI: `${nameHI} ${pNow.isRetrograde ? 'वक्री' : 'मार्गी'} हुआ`,
        icon
      });
    }
  }

  return changes;
}

// ═══════════════════════════════════════════════════════════════
// UPCOMING TRANSIT STRIP (next 3 events)
// ═══════════════════════════════════════════════════════════════

function computeUpcomingTransits(date, lat, lng, moonClock, planets, combustionData) {
  const events = [];
  const now = date.getTime();

  // Moon pada change
  if (moonClock.nextPadaMs && moonClock.nextPadaMs > 0) {
    events.push({
      planet: 'Moon', planetHI: 'चन्द्र', icon: '🌙',
      event: 'Pada Change', eventHI: 'पद परिवर्तन',
      timeText: moonClock.nextPadaText, timeTextHI: moonClock.nextPadaTextHI,
      sortMs: moonClock.nextPadaMs
    });
  }

  // Moon nakshatra change
  if (moonClock.nextNakshatraMs && moonClock.nextNakshatraMs > 0) {
    events.push({
      planet: 'Moon', planetHI: 'चन्द्र', icon: '🌙',
      event: 'Nakshatra Change', eventHI: 'नक्षत्र परिवर्तन',
      timeText: moonClock.nextNakshatraText, timeTextHI: moonClock.nextNakshatraTextHI,
      sortMs: moonClock.nextNakshatraMs
    });
  }

  // Planet sign changes
  const scanPlanets = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  for (const planetId of scanPlanets) {
    const signChangeTime = findSignChange(date, planetId, 720);
    if (signChangeTime) {
      const remainingMs = signChangeTime.getTime() - now;
      if (remainingMs > 0) {
        const planet = PLANETS.find(p => p.id === planetId);
        events.push({
          planet: planet?.nameEN || planetId,
          planetHI: planet?.nameHI || planetId,
          icon: planet?.symbol || '●',
          event: 'Sign Change', eventHI: 'राशि परिवर्तन',
          timeText: formatTimeRemaining(remainingMs),
          timeTextHI: formatTimeRemainingHI(remainingMs),
          sortMs: remainingMs
        });
      }
    }
  }

  // Combustion approach
  for (const [planetId, data] of Object.entries(combustionData)) {
    if (data.approachingCombustion && !data.isCombust) {
      const planet = PLANETS.find(p => p.id === planetId);
      // Estimate time to combustion from angular velocity
      const planetData = planets.find(p => p.id === planetId);
      const sunData = planets.find(p => p.id === 'Sun');
      if (planetData && sunData) {
        const closingRate = Math.abs(planetData.speed - sunData.speed);
        const gap = data.separation - data.threshold;
        const estDays = closingRate > 0 ? gap / closingRate : 30;
        const estMs = estDays * 24 * 3600 * 1000;
        events.push({
          planet: planet?.nameEN || planetId,
          planetHI: planet?.nameHI || planetId,
          icon: planet?.symbol || '●',
          event: 'Combust', eventHI: 'अस्त',
          timeText: formatTimeRemaining(estMs),
          timeTextHI: formatTimeRemainingHI(estMs),
          sortMs: estMs
        });
      }
    }
  }

  events.sort((a, b) => a.sortMs - b.sortMs);
  return events.slice(0, 3);
}

// ═══════════════════════════════════════════════════════════════
// PLANET JOURNEYS — Previous, Current, Next
// ═══════════════════════════════════════════════════════════════

function computePlanetJourneys(planets, date, lat, lng) {
  const journeys = {};
  const yesterday = new Date(date.getTime() - 24 * 3600 * 1000);
  const posYesterday = calculateVedicPositions(yesterday, lat, lng);

  for (const p of planets) {
    if (p.id === 'Ascendant' || p.id === 'Rahu' || p.id === 'Ketu') continue;

    const prevPlanet = posYesterday.planets.find(pp => pp.id === p.id);

    // Current
    const current = `${p.nakshatra} P${p.pada}`;
    const currentHI = `${p.nakshatraHI} पद ${p.pada}`;

    // Previous (yesterday's position)
    let previous = '--';
    let previousHI = '--';
    if (prevPlanet) {
      previous = `${prevPlanet.nakshatra} P${prevPlanet.pada}`;
      previousHI = `${prevPlanet.nakshatraHI} पद ${prevPlanet.pada}`;
    }

    // Next (find next pada change for this planet)
    let next = '--';
    let nextHI = '--';
    if (BODY_MAP[p.id]) {
      const padaDeg = 360 / 108;
      const nextTime = findBoundaryCrossing(date, p.id, padaDeg, p.id === 'Moon' ? 48 : 720);
      if (nextTime) {
        const futLon = getSidLon(BODY_MAP[p.id], nextTime);
        const futNak = getNakshatraDetails(futLon);
        next = `${futNak.nameEN} P${futNak.pada}`;
        nextHI = `${NAKSHATRAS[futNak.nakshatraIndex]?.nameHI || futNak.nameEN} पद ${futNak.pada}`;
      }
    }

    journeys[p.id] = { current, currentHI, previous, previousHI, next, nextHI };
  }

  return journeys;
}

// ═══════════════════════════════════════════════════════════════
// SMART BADGES
// ═══════════════════════════════════════════════════════════════

function computeSmartBadges(planets, combustionData) {
  const badges = {};

  for (const p of planets) {
    if (p.id === 'Ascendant') continue;
    const planetBadges = [];

    // Retrograde
    if (p.isRetrograde) planetBadges.push({ label: 'Retrograde', labelHI: 'वक्री', type: 'retrograde' });

    // Combustion
    const comb = combustionData[p.id];
    if (comb?.isCombust) planetBadges.push({ label: 'Combust', labelHI: 'अस्त', type: 'combust' });

    // Speed
    const speedClass = classifySpeed(p.id, p.speed);
    if (speedClass === 'Stationing') planetBadges.push({ label: 'Stationing', labelHI: 'स्थिर', type: 'stationing' });
    else if (speedClass === 'Fast') planetBadges.push({ label: 'Fast', labelHI: 'तीव्र', type: 'fast' });
    else if (speedClass === 'Slow') planetBadges.push({ label: 'Slow', labelHI: 'मंद', type: 'slow' });

    if (planetBadges.length > 0) badges[p.id] = planetBadges;
  }

  return badges;
}

// ═══════════════════════════════════════════════════════════════
// TODAY IN THE SKY — Single sentence, max 20 words
// ═══════════════════════════════════════════════════════════════

function computeTodayInTheSky(moonClock, planets, combustionData, whatChanged) {
  const moonPart = `The Moon is in ${moonClock.nakshatra}`;
  const moonPartHI = `चंद्र ${moonClock.nakshatraHI} में`;

  // Find most notable secondary event
  let secondPart = '';
  let secondPartHI = '';

  // Check for combustion approach
  for (const [id, data] of Object.entries(combustionData)) {
    if (data.isCombust) {
      const planet = PLANETS.find(p => p.id === id);
      secondPart = ` while ${planet?.nameEN || id} is combust`;
      secondPartHI = ` और ${planet?.nameHI || id} अस्त है`;
      break;
    }
    if (data.approachingCombustion) {
      const planet = PLANETS.find(p => p.id === id);
      secondPart = ` while ${planet?.nameEN || id} approaches combustion`;
      secondPartHI = ` और ${planet?.nameHI || id} अस्त की ओर है`;
      break;
    }
  }

  // Check for retrograde
  if (!secondPart) {
    const retroPlanet = planets.find(p => p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' && p.id !== 'Ascendant');
    if (retroPlanet) {
      const planet = PLANETS.find(p => p.id === retroPlanet.id);
      secondPart = ` and ${planet?.nameEN || retroPlanet.id} is retrograde in ${retroPlanet.rashi}`;
      secondPartHI = ` और ${planet?.nameHI || retroPlanet.id} ${retroPlanet.rashiHI} में वक्री है`;
    }
  }

  // Check for recent changes
  if (!secondPart && whatChanged.length > 0) {
    const firstChange = whatChanged[0];
    secondPart = `. ${firstChange.text}`;
    secondPartHI = `। ${firstChange.textHI}`;
  }

  if (!secondPart) {
    secondPart = ` in ${moonClock.rashi}, heading toward the next pada`;
    secondPartHI = ` ${moonClock.rashiHI} राशि में, अगले पद की ओर`;
  }

  return {
    text: `${moonPart}${secondPart}.`,
    textHI: `${moonPartHI}${secondPartHI}।`
  };
}

// ═══════════════════════════════════════════════════════════════
// TRANSIT CALENDAR (30-day scan)
// ═══════════════════════════════════════════════════════════════

export function computeTransitCalendar(date, lat, lng) {
  const events = [];
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (24 * 3600 * 1000));

  // Track previous state
  let prevPositions = calculateVedicPositions(startDate, lat, lng);
  const prevRashis = {};
  const prevRetro = {};
  prevPositions.planets.forEach(p => {
    prevRashis[p.id] = p.rashi;
    prevRetro[p.id] = p.isRetrograde;
  });

  // Scan each day
  for (let day = 1; day <= totalDays; day++) {
    const checkDate = new Date(startDate.getTime() + day * 24 * 3600 * 1000);
    const pos = calculateVedicPositions(checkDate, lat, lng);
    const dayOfMonth = checkDate.getDate();

    for (const p of pos.planets) {
      if (p.id === 'Ascendant') continue;

      // Sign change
      if (prevRashis[p.id] && p.rashi !== prevRashis[p.id]) {
        events.push({
          day: dayOfMonth,
          date: checkDate,
          planet: p.nameEN,
          planetHI: p.nameHI,
          icon: p.symbol,
          type: 'sign_change',
          detail: `→ ${p.rashi}`,
          detailHI: `→ ${p.rashiHI}`
        });
      }

      // Retrograde toggle
      if (prevRetro[p.id] !== undefined && p.isRetrograde !== prevRetro[p.id]) {
        events.push({
          day: dayOfMonth,
          date: checkDate,
          planet: p.nameEN,
          planetHI: p.nameHI,
          icon: p.symbol,
          type: p.isRetrograde ? 'retrograde_start' : 'retrograde_end',
          detail: p.isRetrograde ? 'Retrograde' : 'Direct',
          detailHI: p.isRetrograde ? 'वक्री' : 'मार्गी'
        });
      }

      prevRashis[p.id] = p.rashi;
      prevRetro[p.id] = p.isRetrograde;
    }

    // Combustion check
    const comb = checkCombustion(pos.planets);
    const prevComb = checkCombustion(prevPositions.planets);
    for (const [id, data] of Object.entries(comb)) {
      if (data.isCombust && !prevComb[id]?.isCombust) {
        const planet = PLANETS.find(p => p.id === id);
        events.push({
          day: dayOfMonth,
          date: checkDate,
          planet: planet?.nameEN || id,
          planetHI: planet?.nameHI || id,
          icon: planet?.symbol || '●',
          type: 'combustion_start',
          detail: 'Combust',
          detailHI: 'अस्त'
        });
      }
    }

    prevPositions = pos;
  }

  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    totalDays,
    events
  };
}

// ═══════════════════════════════════════════════════════════════
// MAIN EXPORT — computeTransitIntelligence()
// ═══════════════════════════════════════════════════════════════

export function computeTransitIntelligence(date, lat, lng, planetsData) {
  const planets = planetsData || calculateVedicPositions(date, lat, lng).planets;

  // 1. Combustion data (used by multiple features)
  const combustionData = checkCombustion(planets);

  // 2. Moon Clock
  const moonClock = computeMoonClock(date, lat, lng);

  // 3. What Changed (24h diff)
  const whatChanged = computeWhatChanged(date, lat, lng);

  // 4. Next Sky Event
  const nextSkyEvent = computeNextSkyEvent(date, lat, lng, moonClock, planets);

  // 5. Upcoming Transit Strip
  const upcomingTransits = computeUpcomingTransits(date, lat, lng, moonClock, planets, combustionData);

  // 6. Planet Journeys
  const planetJourneys = computePlanetJourneys(planets, date, lat, lng);

  // 7. Smart Badges
  const planetBadges = computeSmartBadges(planets, combustionData);

  // 8. Today In The Sky
  const todayInTheSky = computeTodayInTheSky(moonClock, planets, combustionData, whatChanged);

  return {
    moonClock,
    nextSkyEvent,
    whatChanged,
    upcomingTransits,
    planetJourneys,
    planetBadges,
    todayInTheSky,
    combustionData
  };
}
