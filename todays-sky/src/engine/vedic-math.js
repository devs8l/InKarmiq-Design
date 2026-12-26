// Vedic Astrology Mathematics Utilities

import { RASHIS, NAKSHATRAS } from './constants.js';

/**
 * Formats a decimal degree longitude into Degree° Minutes' Seconds" format.
 */
export function formatDMS(decimalDegrees) {
  const absolute = Math.abs(decimalDegrees);
  const degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesNotTruncated);
  const seconds = Math.round((minutesNotTruncated - minutes) * 60);

  // Handle rounding overflows (e.g. 60" -> 1')
  let finalSec = seconds;
  let finalMin = minutes;
  let finalDeg = degrees;

  if (finalSec === 60) {
    finalSec = 0;
    finalMin += 1;
  }
  if (finalMin === 60) {
    finalMin = 0;
    finalDeg += 1;
  }

  return `${finalDeg}° ${finalMin}' ${finalSec}"`;
}

/**
 * Converts absolute longitude (0-360) to Rashi-relative degree details
 */
export function getRashiDetails(longitude) {
  const normalized = (longitude % 360 + 360) % 360;
  const rashiIndex = Math.floor(normalized / 30) % 12;
  const degreeInRashi = normalized % 30;
  const rashi = RASHIS[rashiIndex];

  return {
    rashiIndex,
    rashiName: rashi.nameEN,
    rashiNameHI: rashi.nameHI,
    rashiLord: rashi.lord,
    degreeInRashi,
    formattedDegree: `${Math.floor(degreeInRashi)}° ${rashi.nameEN} ${formatDMS(degreeInRashi).split(' ')[1] || "0'"} ${formatDMS(degreeInRashi).split(' ')[2] || "0\""}`,
    formattedDegreeHI: `${Math.floor(degreeInRashi)}° ${rashi.nameHI} ${formatDMS(degreeInRashi).split(' ')[1] || "0'"} ${formatDMS(degreeInRashi).split(' ')[2] || "0\""}`
  };
}

/**
 * Converts absolute longitude (0-360) to Nakshatra details
 */
export function getNakshatraDetails(longitude) {
  const normalized = (longitude % 360 + 360) % 360;
  // Total of 27 nakshatras, each is 13°20' (13.333333 degrees)
  const nakDegree = 360 / 27; // 13.333333...
  const nakIndex = Math.floor(normalized / nakDegree) % 27;
  const positionInNak = normalized % nakDegree;
  
  // Padam is determined by splitting the Nakshatra into 4 equal segments of 3°20' (3.333333 degrees)
  const padaDegree = nakDegree / 4; // 3.333333...
  const pada = Math.floor(positionInNak / padaDegree) + 1;
  
  const nakshatra = NAKSHATRAS[nakIndex];

  // Calculate Navamsha (D9) Rashi and Lord for the Pada
  const totalPadaIndex = Math.floor(normalized / (360 / 108));
  const padaRashiIndex = totalPadaIndex % 12;
  const padaRashi = RASHIS[padaRashiIndex];

  return {
    nakshatraIndex: nakIndex,
    nameEN: nakshatra.nameEN,
    nameHI: nakshatra.nameHI,
    lord: nakshatra.lord,
    pada: pada > 4 ? 4 : pada,
    padaLord: padaRashi.lord,
    padaRashiNameEN: padaRashi.nameEN,
    padaRashiNameHI: padaRashi.nameHI,
    padaRashiSymbol: padaRashi.symbol
  };
}

/**
 * Calculates Lahiri Ayanamsha for a given Julian Day UT.
 * Matches structural standards with high-precision linear approximation
 * for standard calculations.
 * Epoch J2000.0 Ayanamsha is ~23.85 degrees, with drift rate of 50.290966" per year.
 */
// Lahiri as defined by the Swiss Ephemeris: 23°14'43.9" at 21 March 1956 (JD 2435553.5),
// carried forward with the IAU 2006 general precession in longitude (not a fixed rate).
const LAHIRI_EPOCH_JD = 2435553.5;
const LAHIRI_EPOCH_VALUE = 23.245524743;
// drikpanchang's "Lahiri / Chitra Paksha" sits a constant ~24″ above the Swiss Ephemeris
// value (measured: 23.8″ in 2000, 24.5″ in 2026). Calibrated so we match drikpanchang.
const DRIKPANCHANG_OFFSET_DEG = 24.15 / 3600;

function generalPrecessionDeg(julianDay) {
  const T = (julianDay - 2451545.0) / 36525;
  return (5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T ** 3 - 0.000023857 * T ** 4) / 3600;
}

export function getLahiriAyanamsha(julianDay) {
  return LAHIRI_EPOCH_VALUE
    + generalPrecessionDeg(julianDay) - generalPrecessionDeg(LAHIRI_EPOCH_JD)
    + DRIKPANCHANG_OFFSET_DEG;
}
