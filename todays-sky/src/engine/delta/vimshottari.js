// Vimshottari dasha (120-year cycle) from the natal Moon's nakshatra.
// The first mahadasha is the Moon nakshatra's lord; the part of it already
// "used up" equals the fraction of the nakshatra the Moon had crossed at birth.

export const DASHA_ORDER = Object.freeze(['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury']);
export const DASHA_YEARS = Object.freeze({
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
});

const TOTAL_YEARS = 120;
const YEAR_MS = 365.25 * 24 * 3600 * 1000;
const NAKSHATRA_SPAN = 360 / 27;
const CYCLES = 2; // 240 years of periods: enough for any lifetime

const normalize = (deg) => ((deg % 360) + 360) % 360;

function buildAntardashas(mahaLord, startMs) {
  const first = DASHA_ORDER.indexOf(mahaLord);
  const mahaYears = DASHA_YEARS[mahaLord];
  let cursor = startMs;
  return DASHA_ORDER.map((_, i) => {
    const lord = DASHA_ORDER[(first + i) % 9];
    const length = ((mahaYears * DASHA_YEARS[lord]) / TOTAL_YEARS) * YEAR_MS;
    const period = Object.freeze({ lord, start: new Date(cursor), end: new Date(cursor + length) });
    cursor += length;
    return period;
  });
}

export function buildVimshottari(moonLon, birthUtc) {
  const lon = normalize(moonLon);
  const nakIndex = Math.floor(lon / NAKSHATRA_SPAN);
  const traversed = (lon % NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  const startIndex = nakIndex % 9;
  const firstLord = DASHA_ORDER[startIndex];

  let cursor = birthUtc.getTime() - traversed * DASHA_YEARS[firstLord] * YEAR_MS;
  const periods = [];
  for (let i = 0; i < 9 * CYCLES; i += 1) {
    const lord = DASHA_ORDER[(startIndex + i) % 9];
    const end = cursor + DASHA_YEARS[lord] * YEAR_MS;
    periods.push(Object.freeze({
      lord, start: new Date(cursor), end: new Date(end), antar: Object.freeze(buildAntardashas(lord, cursor)),
    }));
    cursor = end;
  }
  return Object.freeze(periods);
}

export function dashaAt(periods, date) {
  const t = date.getTime();
  const maha = periods.find((p) => t >= p.start.getTime() && t < p.end.getTime());
  if (!maha) return null;
  const antar = maha.antar.find((p) => t >= p.start.getTime() && t < p.end.getTime()) ?? maha.antar[maha.antar.length - 1];
  return { maha, antar };
}
