// Parameter 4: speed, combustion (asta), retrograde and direct changes since yesterday.
import { checkCombustion } from '../transit-intelligence.js';

// Mean daily motion in degrees; a planet slower than 10% of this is near a station.
export const MEAN_SPEED = Object.freeze({
  Sun: 0.9856, Moon: 13.176, Mars: 0.524, Mercury: 1.383, Jupiter: 0.083, Venus: 1.2, Saturn: 0.033,
});
const STATION_RATIO = 0.1;
const SPEED_SHIFT = 0.25; // report a 25%+ change in daily motion
const NEAR_STATION_RATIO = 0.25;
const NODES = new Set(['Rahu', 'Ketu']);

const isStationary = (p) => p && MEAN_SPEED[p.id] && Math.abs(p.speed) < MEAN_SPEED[p.id] * STATION_RATIO;

export function motionState(today, yesterday) {
  const combustNow = checkCombustion(today);
  const combustBefore = checkCombustion(yesterday);
  const events = [];

  for (const p of today) {
    if (p.id === 'Ascendant' || NODES.has(p.id)) continue;
    const y = yesterday.find((q) => q.id === p.id);
    if (!y) continue;

    if (p.isRetrograde !== y.isRetrograde) {
      events.push({ planet: p.id, kind: p.isRetrograde ? 'retrograde' : 'direct' });
    }
    if (isStationary(p)) {
      events.push({ planet: p.id, kind: 'stationary', isNew: !isStationary(y) });
    } else if (p.id !== 'Moon' && Math.abs(y.speed) > MEAN_SPEED[p.id] * NEAR_STATION_RATIO) {
      // Near a station the percentages balloon, so speed changes are only noted in normal motion.
      const shift = (Math.abs(p.speed) - Math.abs(y.speed)) / Math.abs(y.speed);
      if (Math.abs(shift) >= SPEED_SHIFT) {
        events.push({ planet: p.id, kind: shift > 0 ? 'faster' : 'slower', percent: Math.round(shift * 100) });
      }
    }
    const nowC = combustNow[p.id]?.isCombust;
    const beforeC = combustBefore[p.id]?.isCombust;
    if (nowC && !beforeC) events.push({ planet: p.id, kind: 'combust' });
    if (!nowC && beforeC) events.push({ planet: p.id, kind: 'uncombust' });
  }
  return events;
}
