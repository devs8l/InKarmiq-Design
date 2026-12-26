// Pure geometry and Jyotish helpers for the Celestial wheel (no DOM).
// Angle convention matches the classic wheel: 0° (Aries) at the top, counter-clockwise.

export const TITHI_SPAN = 12;

export function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

export function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx - r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

// Ring sector between two radii and two longitudes (counter-clockwise from a to b).
export function sectorPath(cx, cy, rIn, rOut, a, b) {
  const large = normalizeDeg(b - a) > 180 ? 1 : 0;
  const o1 = polar(cx, cy, rOut, a), o2 = polar(cx, cy, rOut, b);
  const i2 = polar(cx, cy, rIn, b), i1 = polar(cx, cy, rIn, a);
  const f = (n) => n.toFixed(2);
  return `M ${f(o1.x)} ${f(o1.y)} A ${rOut} ${rOut} 0 ${large} 0 ${f(o2.x)} ${f(o2.y)} `
    + `L ${f(i2.x)} ${f(i2.y)} A ${rIn} ${rIn} 0 ${large} 1 ${f(i1.x)} ${f(i1.y)} Z`;
}

// Value equivalent to `target` (mod 360) that is closest to `current`, so animated
// rotations always take the short way round instead of spinning backwards.
export function nearestEquivalent(current, target) {
  const delta = normalizeDeg(target - current + 180) - 180;
  return current + delta;
}

// Lagna on the east (left, 90°): rotation to subtract from every longitude.
export function skyRotation(ascLon) {
  if (typeof ascLon !== 'number' || Number.isNaN(ascLon)) return 0;
  return normalizeDeg(ascLon - 90);
}

// Greedy lane assignment: planets closer than `minGap`° get different lanes
// (lane 0 = outermost). Returns { id: lane }.
export function assignLanes(planets, minGap = 9, laneCount = 3) {
  const sorted = [...planets].sort((a, b) => normalizeDeg(a.lon) - normalizeDeg(b.lon));
  const lanes = {};
  const placed = [];
  const gap = (a, b) => {
    const d = Math.abs(normalizeDeg(a) - normalizeDeg(b));
    return Math.min(d, 360 - d);
  };
  for (const planet of sorted) {
    const busy = new Set(placed.filter((p) => gap(p.lon, planet.lon) < minGap).map((p) => lanes[p.id]));
    let lane = 0;
    while (busy.has(lane) && lane < laneCount - 1) lane += 1;
    if (busy.has(lane)) lane = placed.length % laneCount;
    lanes[planet.id] = lane;
    placed.push(planet);
  }
  return lanes;
}

export function tithiFromLongitudes(sunLon, moonLon) {
  const elongation = normalizeDeg(moonLon - sunLon);
  const number = Math.floor(elongation / TITHI_SPAN) + 1; // 1..30
  const paksha = number <= 15 ? 'shukla' : 'krishna';
  const indexInPaksha = number <= 15 ? number : number - 15; // 1..15
  const illumination = (1 - Math.cos((elongation * Math.PI) / 180)) / 2;
  return { number, paksha, indexInPaksha, illumination, waxing: elongation < 180, elongation };
}

// Parashari graha drishti: every planet aspects the 7th; Mars also 4th and 8th,
// Jupiter 5th and 9th, Saturn 3rd and 10th (counted inclusively from its own sign).
const SPECIAL_ASPECTS = { Mars: [4, 8], Jupiter: [5, 9], Saturn: [3, 10] };

export function drishtiSigns(planetId, signIndex) {
  const houses = [7, ...(SPECIAL_ASPECTS[planetId] ?? [])];
  return houses.map((h) => (signIndex + h - 1) % 12).sort((a, b) => a - b);
}

// "9°03′" — degree and minute within the sign.
export function formatDegreeInSign(lon) {
  const inSign = normalizeDeg(lon) % 30;
  let deg = Math.floor(inSign);
  let min = Math.round((inSign - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return `${deg}°${String(min).padStart(2, '0')}′`;
}
