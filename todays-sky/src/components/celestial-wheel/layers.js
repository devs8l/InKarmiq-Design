// Static SVG layers for the Celestial wheel, built once per language as strings.
import { RASHIS, NAKSHATRAS } from '../../engine/constants.js';
import { polar, sectorPath } from './geometry.js';
import { localizedName, localizedPlanetAbbrev } from './i18n.js';

export const C = 250;
export const R = Object.freeze({
  scaleOut: 246, scaleIn: 234,
  nakOut: 234, nakIn: 204,
  rashiOut: 204, rashiIn: 166,
  lanes: [146, 122, 98],
  core: 62,
});

const ELEMENT_CLASS = ['fire', 'earth', 'air', 'water'];
const f = (n) => n.toFixed(2);

function tickPath(count, rIn, rOut, skip = () => false) {
  let d = '';
  for (let i = 0; i < count; i += 1) {
    if (skip(i)) continue;
    const deg = (i * 360) / count;
    const a = polar(C, C, rIn, deg), b = polar(C, C, rOut, deg);
    d += `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
  }
  return d;
}

// Text that follows the ring: baseline tangent to the circle, top facing outward.
function ringText(r, deg, text, className) {
  const p = polar(C, C, r, deg);
  return `<text class="${className}" data-deg="${f(deg)}" x="${f(p.x)}" y="${f(p.y)}" transform="rotate(${f(-deg)} ${f(p.x)} ${f(p.y)})">${text}</text>`;
}

function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function buildDefs() {
  return `<defs>
    <radialGradient id="cw-disc" cx="50%" cy="50%" r="50%">
      <stop offset="0" class="cw-disc-in"/>
      <stop offset="1" class="cw-disc-out"/>
    </radialGradient>
    <radialGradient id="cw-halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#fff" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

export function buildZodiacLayer(language) {
  const parts = [];
  parts.push(`<circle class="cw-disc" cx="${C}" cy="${C}" r="${R.scaleOut}"/>`);

  for (let i = 0; i < 12; i += 1) {
    parts.push(`<path class="cw-sign cw-${ELEMENT_CLASS[i % 4]}" d="${sectorPath(C, C, R.rashiIn, R.rashiOut, i * 30, i * 30 + 30)}"/>`);
  }
  for (let i = 0; i < 27; i += 1) {
    const a = (i * 360) / 27;
    parts.push(`<path class="cw-nak ${i % 2 ? 'cw-nak-alt' : ''}" d="${sectorPath(C, C, R.nakIn, R.nakOut, a, a + 360 / 27)}"/>`);
  }

  for (const r of [R.scaleOut, R.scaleIn, R.rashiOut, R.rashiIn, R.core]) {
    parts.push(`<circle class="cw-ring" cx="${C}" cy="${C}" r="${r}"/>`);
  }
  for (const r of R.lanes) parts.push(`<circle class="cw-lane" cx="${C}" cy="${C}" r="${r}"/>`);

  parts.push(`<path class="cw-spoke" d="${tickPath(12, R.core, R.rashiIn)}"/>`);
  parts.push(`<path class="cw-sign-line" d="${tickPath(12, R.rashiIn, R.scaleOut)}"/>`);
  parts.push(`<path class="cw-nak-line" d="${tickPath(27, R.nakIn, R.nakOut)}"/>`);
  parts.push(`<path class="cw-pada" d="${tickPath(108, R.nakIn, R.nakIn + 5, (i) => i % 4 === 0)}"/>`);
  parts.push(`<path class="cw-tick" d="${tickPath(360, R.scaleIn, R.scaleIn + 3.5, (i) => i % 5 === 0)}"/>`);
  parts.push(`<path class="cw-tick cw-tick-5" d="${tickPath(72, R.scaleIn, R.scaleIn + 6.5, (i) => i % 2 === 0)}"/>`);
  parts.push(`<path class="cw-tick cw-tick-10" d="${tickPath(36, R.scaleIn, R.scaleOut)}"/>`);
  parts.push(`<g id="naadi-ticks" class="cw-naadi" style="display:none"><path d="${tickPath(1800, R.scaleOut - 2, R.scaleOut)}"/></g>`);

  for (let i = 0; i < 12; i += 1) {
    const mid = i * 30 + 15;
    const lord = localizedPlanetAbbrev(RASHIS[i].lord, language, RASHIS[i].lord.slice(0, 2));
    parts.push(ringText((R.rashiIn + R.rashiOut) / 2 + 5, mid, escapeText(localizedName(RASHIS[i], language)), 'cw-sign-name'));
    parts.push(ringText(R.rashiIn + 9, mid, `${i + 1} · ${escapeText(lord)}`, 'cw-sign-meta'));
  }
  for (let i = 0; i < 27; i += 1) {
    const mid = (i * 360) / 27 + 180 / 27;
    parts.push(ringText((R.nakIn + R.nakOut) / 2 + 1, mid, escapeText(localizedName(NAKSHATRAS[i], language)), 'cw-nak-name'));
  }
  return parts.join('');
}

export function buildHighlight(planet, signs, color) {
  const lon = planet.rawLongitude;
  const sign = Math.floor(lon / 30);
  const nak = Math.floor(lon / (360 / 27));
  const pada = Math.floor(lon / (360 / 108));
  const parts = [
    `<path class="cw-hl cw-hl-sign" style="--c:${color}" d="${sectorPath(C, C, R.rashiIn, R.rashiOut, sign * 30, sign * 30 + 30)}"/>`,
    `<path class="cw-hl cw-hl-nak" style="--c:${color}" d="${sectorPath(C, C, R.nakIn, R.nakOut, (nak * 360) / 27, ((nak + 1) * 360) / 27)}"/>`,
    `<path class="cw-hl cw-hl-pada" style="--c:${color}" d="${sectorPath(C, C, R.scaleIn, R.scaleOut, (pada * 360) / 108, ((pada + 1) * 360) / 108)}"/>`,
  ];
  const from = polar(C, C, R.lanes[1], lon);
  for (const s of signs) {
    parts.push(`<path class="cw-hl cw-hl-drishti" style="--c:${color}" d="${sectorPath(C, C, R.rashiIn, R.rashiOut, s * 30, s * 30 + 30)}"/>`);
    const to = polar(C, C, R.rashiIn - 4, s * 30 + 15);
    parts.push(`<path class="cw-drishti-line" style="--c:${color}" d="M${f(from.x)} ${f(from.y)}Q${C} ${C} ${f(to.x)} ${f(to.y)}"/>`);
  }
  return parts.join('');
}
