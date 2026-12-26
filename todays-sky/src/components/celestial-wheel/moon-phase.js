// SVG path for the lit part of the Moon, given illumination (0..1).
// Waxing Moon is lit on the right (as seen from the northern hemisphere).
export function moonPhasePath(cx, cy, r, illumination, waxing) {
  const k = Math.min(1, Math.max(0, illumination));
  if (k < 0.005) return '';
  const f = (n) => n.toFixed(2);
  const top = `${f(cx)} ${f(cy - r)}`;
  const bottom = `${f(cx)} ${f(cy + r)}`;
  // Terminator is an ellipse with horizontal radius |1 - 2k|·r.
  const rx = Math.abs(1 - 2 * k) * r;
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = (k > 0.5) === waxing ? 1 : 0;
  return `M ${top} A ${r} ${r} 0 0 ${outerSweep} ${bottom} A ${f(rx)} ${r} 0 0 ${innerSweep} ${top} Z`;
}
