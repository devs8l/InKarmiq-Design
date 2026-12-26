// Natal chart from birth details, plus whole-sign house helpers.
import { calculateVedicPositions } from '../calculator.js';
import { buildVimshottari } from './vimshottari.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const normalize = (deg) => ((deg % 360) + 360) % 360;

// Whole-sign house of `lon` counted from the sign of `refLon` (1..12).
export function houseFrom(lon, refLon) {
  const sign = Math.floor(normalize(lon) / 30);
  const ref = Math.floor(normalize(refLon) / 30);
  return ((sign - ref + 12) % 12) + 1;
}

// Local birth date/time + UTC offset (minutes east of UTC) → UTC instant.
export function birthToUtc({ date, time, utcOffsetMinutes }) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - utcOffsetMinutes * 60000);
}

export function validateBirth(birth) {
  if (!birth || typeof birth !== 'object') return { ok: false, error: 'Birth details are missing.' };
  const { date, time, utcOffsetMinutes, lat, lng } = birth;
  if (typeof date !== 'string' || !DATE_RE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return { ok: false, error: 'Please enter a valid birth date.' };
  }
  if (typeof time !== 'string' || !TIME_RE.test(time)) return { ok: false, error: 'Please enter a valid birth time (HH:MM).' };
  if (!Number.isFinite(utcOffsetMinutes) || utcOffsetMinutes < -720 || utcOffsetMinutes > 840) {
    return { ok: false, error: 'Please choose a valid time zone.' };
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return { ok: false, error: 'Please choose your birth place from the list.' };
  }
  if (birthToUtc(birth).getTime() > Date.now()) return { ok: false, error: 'The birth date cannot be in the future.' };
  return { ok: true };
}

export function buildNatalChart(birth) {
  const check = validateBirth(birth);
  if (!check.ok) throw new Error(check.error);
  const birthUtc = birthToUtc(birth);
  const { planets } = calculateVedicPositions(birthUtc, birth.lat, birth.lng);
  const lagna = planets.find((p) => p.id === 'Ascendant');
  const moon = planets.find((p) => p.id === 'Moon');
  return Object.freeze({
    birthUtc,
    place: birth.place,
    lagnaLon: lagna.rawLongitude,
    planets: Object.freeze(planets.filter((p) => p.id !== 'Ascendant')),
    dasha: buildVimshottari(moon.rawLongitude, birthUtc),
  });
}
