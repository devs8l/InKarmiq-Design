// Planet nodes: created once, then only their CSS transforms change, so date
// changes animate as smooth orbital motion instead of a redraw.
import { C, R } from './layers.js';
import { localizedPlanetAbbrev } from './i18n.js';
import { formatDegreeInSign } from './geometry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DARK_TEXT = new Set(['Sun', 'Moon', 'Mercury', 'Jupiter', 'Venus']);

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function createPlanetNode(planet) {
  const g = el('g', { class: 'cw-planet', 'data-id': planet.id, tabindex: '0', role: 'button' });
  g.style.setProperty('--c', planet.color);

  const needle = el('line', { class: 'cw-needle', x1: C, x2: C, y2: C - R.scaleIn + 1 });
  const marker = el('path', {
    class: 'cw-marker',
    d: `M${C} ${C - R.scaleIn + 1}l-3.6 -7h7.2z`,
  });
  const orb = el('g', { class: 'cw-orb' });
  const face = el('g', { class: 'cw-face' });
  face.append(
    el('circle', { class: 'cw-halo', cx: C, cy: C, r: 19 }),
    el('circle', { class: 'cw-orb-ring', cx: C, cy: C, r: 13.5 }),
    el('circle', { class: 'cw-orb-core', cx: C, cy: C, r: 11 }),
  );
  const label = el('text', { class: 'cw-orb-label', x: C, y: C + 3.6 });
  if (DARK_TEXT.has(planet.id)) label.classList.add('cw-orb-label-dark');
  const retro = el('text', { class: 'cw-retro', x: C + 12, y: C - 9 });
  retro.textContent = '℞';
  face.append(label, retro);
  orb.append(face);
  g.append(needle, marker, orb);
  return { g, needle, orb, face, label, retro, angle: null };
}

export function updatePlanetNode(node, planet, { angle, lane, zodiacRotation, language }) {
  const r = R.lanes[lane] ?? R.lanes[0];
  node.angle = angle;
  node.g.style.transform = `rotate(${-angle}deg)`;
  node.orb.style.transform = `translate(0px, ${-r}px)`;
  // Keep the orb face upright: cancel the planet's and the zodiac's rotation.
  node.face.style.transform = `rotate(${angle - zodiacRotation}deg)`;
  node.needle.setAttribute('y1', String(C - r - 14));
  node.label.textContent = localizedPlanetAbbrev(planet.id, language, planet.abbrevEN);
  node.retro.style.display = planet.isRetrograde ? '' : 'none';
  node.g.classList.toggle('is-retro', Boolean(planet.isRetrograde));
  node.g.setAttribute('aria-label', `${planet.nameEN} ${planet.rashi} ${formatDegreeInSign(planet.rawLongitude)}${planet.isRetrograde ? ' retrograde' : ''}`);
}
