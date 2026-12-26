// Rahu / Ketu (lunar nodes), tropical, on the true ecliptic of date.
// Mean node: Meeus (Astronomical Algorithms, 2nd ed., eq. 47.7) — drikpanchang's default Rahu.
// True node: osculating node from the Moon's position and velocity (drikpanchang's "Spashta" Rahu).
import { Ecliptic, GeoMoon, MakeTime } from 'astronomy-engine';

export const MEAN_NODE_SPEED = -0.0529538; // degrees per day

const normalize = (deg) => ((deg % 360) + 360) % 360;

export function meanNodeTropical(date) {
  const T = MakeTime(date).tt / 36525; // Julian centuries (TT) from J2000
  return normalize(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T ** 3 / 467441 - T ** 4 / 60616000);
}

function moonEcliptic(date) {
  return Ecliptic(GeoMoon(MakeTime(date))).vec;
}

export function trueNodeTropical(date) {
  const step = 60000; // ±1 minute for the velocity
  const r = moonEcliptic(date);
  const before = moonEcliptic(new Date(date.getTime() - step));
  const after = moonEcliptic(new Date(date.getTime() + step));
  const v = { x: after.x - before.x, y: after.y - before.y, z: after.z - before.z };
  // Ascending node lies along ẑ × h, where h = r × v is the orbit's angular momentum.
  const hx = r.y * v.z - r.z * v.y;
  const hy = r.z * v.x - r.x * v.z;
  return normalize((Math.atan2(hx, -hy) * 180) / Math.PI);
}
