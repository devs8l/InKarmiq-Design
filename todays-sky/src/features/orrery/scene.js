// @ts-check
// Draws the 3D view on a 2D canvas: an astrolabe lying on a faint floor, with the planets standing on thin stems
// above it and casting a soft shadow. Flat parts are drawn first (they share one plane); raised parts are sorted
// back to front. Planets close together in longitude stack upwards instead of overlapping.

import { NAKSHATRAS, PLANETS, RASHIS } from '../../engine/constants.js';
import { onCircle, project } from './camera.js';
import { localName, wordsFor } from './words.js';

const R = { rim: 1.07, signOut: 1.0, signIn: 0.82, nakIn: 0.76, track: 0.56 };
const STACK_DEG = 8; // planets closer than this share a stem column and stack
const STEM = 0.1;
const LEVEL = 0.12;

/**
 * @typedef {import('./camera.js').View} View
 * @typedef {ReturnType<typeof import('./palette.js').readPalette>} Palette
 * @typedef {{width: number, height: number}} Size
 * @typedef {{id: string, x: number, y: number, r: number, z: number}} Hit
 */

/**
 * @param {CanvasRenderingContext2D} c
 * @param {{view: View, size: Size, pal: Palette, planets: any[], lang: string, selectedId: string | null,
 *   hoverId: string | null, textScale: number}} s
 * @returns {Hit[]}
 */
export function drawScene(c, s) {
  const P = (/** @type {[number, number, number]} */ p) => project(p, s.view, s.size);
  const { pal } = s;
  const ink = pal.role.t1;
  const squash = Math.abs(Math.sin(s.view.rotX));
  const selected = s.planets.find((p) => p.id === s.selectedId);
  const showNakNames = s.view.mag >= 1.35 || squash > 0.97;

  /** Closed band between two radii from lonA to lonB, following the circle. */
  const band = (/** @type {number} */ r1, /** @type {number} */ r2, lonA = 0, lonB = 360, steps = 96) => {
    c.beginPath();
    for (let k = 0; k <= steps; k++) {
      const q = P(onCircle(lonA + (lonB - lonA) * (k / steps), r2));
      if (k) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y);
    }
    for (let k = steps; k >= 0; k--) {
      const q = P(onCircle(lonA + (lonB - lonA) * (k / steps), r1));
      c.lineTo(q.x, q.y);
    }
    c.closePath();
  };
  const circle = (/** @type {number} */ r, steps = 120) => {
    c.beginPath();
    for (let k = 0; k <= steps; k++) {
      const q = P(onCircle((360 * k) / steps, r));
      if (k) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y);
    }
  };
  const line = (/** @type {number} */ lon, /** @type {number} */ r1, /** @type {number} */ r2) => {
    const a = P(onCircle(lon, r1));
    const b = P(onCircle(lon, r2));
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
  };
  const fade = (/** @type {number} */ z) => Math.max(0.45, Math.min(1, 0.8 - z * 0.4));

  // Floor and rim: the instrument the zodiac is engraved on.
  band(0, R.rim);
  c.fillStyle = pal.rgba(ink, pal.dark ? 0.035 : 0.03);
  c.fill();
  circle(R.rim);
  c.strokeStyle = pal.rgba(ink, 0.16);
  c.lineWidth = 1;
  c.stroke();
  for (let d = 0; d < 360; d += 5) {
    line(d, R.signOut, d % 30 === 0 ? R.rim : R.signOut + 0.03);
    c.strokeStyle = pal.rgba(ink, d % 30 === 0 ? 0.22 : 0.12);
    c.stroke();
  }

  // Signs: alternate shades, the selected planet's sign lit in the accent.
  const selSign = selected ? Math.floor(selected.rawLongitude / 30) % 12 : -1;
  for (let i = 0; i < 12; i++) {
    band(R.signIn, R.signOut, i * 30, i * 30 + 30, 16);
    c.fillStyle = i === selSign ? pal.rgba(pal.role.accent, 0.2) : pal.rgba(ink, i % 2 ? 0.07 : 0.035);
    c.fill();
    line(i * 30, R.nakIn, R.signOut);
    c.strokeStyle = pal.rgba(ink, 0.16);
    c.stroke();
  }
  for (const r of [R.signOut, R.signIn, R.nakIn]) {
    circle(r);
    c.strokeStyle = pal.rgba(ink, r === R.signOut ? 0.3 : 0.18);
    c.stroke();
  }
  for (let n = 0; n < 27; n++) {
    line((n * 360) / 27, R.nakIn, R.signIn);
    c.strokeStyle = pal.rgba(ink, 0.14);
    c.stroke();
  }
  circle(R.track);
  c.setLineDash([2, 5]);
  c.strokeStyle = pal.rgba(ink, 0.18);
  c.stroke();
  c.setLineDash([]);

  // The visitor, at the centre.
  const centre = P([0, 0, 0]);
  c.beginPath();
  c.arc(centre.x, centre.y, 3.5, 0, Math.PI * 2);
  c.fillStyle = pal.rgba(pal.role.t2, 0.9);
  c.fill();
  c.beginPath();
  c.ellipse(centre.x, centre.y, 10, 10 * squash, 0, 0, Math.PI * 2);
  c.strokeStyle = pal.rgba(ink, 0.2);
  c.stroke();

  // Sign names, then nakshatra names when there is room for them.
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const q = P(onCircle(i * 30 + 15, (R.signIn + R.signOut) / 2));
    const size = Math.max(10, 15 * q.scale * s.textScale);
    c.font = `400 ${size.toFixed(1)}px Merriweather, serif`;
    c.fillStyle = pal.rgba(ink, (i === selSign ? 1 : 0.82) * fade(q.z));
    c.fillText(localName(RASHIS[i], s.lang), q.x, q.y);
  }
  const selNak = selected ? Math.floor(selected.rawLongitude / (360 / 27)) % 27 : -1;
  for (let n = 0; n < 27; n++) {
    if (!showNakNames && n !== selNak) continue;
    const q = P(onCircle((n + 0.5) * (360 / 27), (R.nakIn + R.signIn) / 2));
    const size = Math.max(8, 9.5 * q.scale * s.textScale);
    c.font = `500 ${size.toFixed(1)}px Geist, sans-serif`;
    c.fillStyle = pal.rgba(n === selNak ? pal.role['accent-text'] : pal.role.t2, fade(q.z));
    const name = localName(NAKSHATRAS[n], s.lang);
    c.fillText(s.lang === 'en' ? name.replace(/^Purva /, 'P. ').replace(/^Uttara /, 'U. ') : name, q.x, q.y);
  }

  // The rising sign: a marker through the ring with a small tag outside it.
  const asc = s.planets.find((p) => p.id === 'Ascendant');
  if (asc) {
    line(asc.rawLongitude, R.nakIn, R.rim + 0.04);
    c.strokeStyle = pal.rgba(pal.planet.ascendant, 0.95);
    c.lineWidth = 2;
    c.stroke();
    c.lineWidth = 1;
    const q = P(onCircle(asc.rawLongitude, R.nakIn - 0.09)); // inside the ring, clear of the controls
    pill(c, pal, wordsFor(s.lang).rising, q.x, q.y, 11 * s.textScale, pal.planet.ascendant, 1);
  }

  return drawPlanets(c, s, P, squash, fade);
}

/** Stems, shadows, spheres and name tags, back to front. */
function drawPlanets(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ s, /** @type {(p: [number, number, number]) => import('./camera.js').Projected} */ P, /** @type {number} */ squash, /** @type {(z: number) => number} */ fade) {
  const { pal } = s;
  /** @type {any[]} */
  const all = s.planets;
  const bodies = all.filter((p) => p.id !== 'Ascendant').sort((a, b) => a.rawLongitude - b.rawLongitude);
  // Stack planets that sit close together: each one in a cluster rises a level higher.
  let prev = -999;
  let level = 0;
  const placed = bodies.map((p) => {
    level = p.rawLongitude - prev < STACK_DEG ? level + 1 : 0;
    prev = p.rawLongitude;
    const h = STEM + level * LEVEL;
    const base = P(onCircle(p.rawLongitude, R.track));
    const top = P(onCircle(p.rawLongitude, R.track, h));
    return { p, base, top };
  });
  placed.sort((a, b) => b.top.z - a.top.z);

  // Shadows first: they lie on the floor under everything raised.
  for (const { base } of placed) {
    const r = 11 * base.scale * s.textScale;
    c.beginPath();
    c.ellipse(base.x, base.y, r, Math.max(1.5, r * squash), 0, 0, Math.PI * 2);
    c.fillStyle = pal.rgba(pal.dark ? pal.role.s0 : pal.role.t1, pal.dark ? 0.55 : 0.12);
    c.fill();
  }

  // Every sphere is an obstacle for name tags, so a tag never covers another planet.
  /** @type {{x: number, y: number, w: number, h: number}[]} */
  const tags = placed.map(({ top }) => {
    const d = 2 * 11 * top.scale * s.textScale;
    return { x: top.x, y: top.y, w: d, h: d };
  });
  /** @type {import('./scene.js').Hit[]} */
  const hits = [];
  for (const { p, base, top } of placed) {
    const color = pal.planet[String(p.id).toLowerCase()] || pal.role.accent;
    const isSel = p.id === s.selectedId;
    const isHover = p.id === s.hoverId;
    const a = fade(top.z);
    const r = (isSel ? 13 : 11) * top.scale * s.textScale;

    c.beginPath();
    c.moveTo(base.x, base.y);
    c.lineTo(top.x, top.y + r * 0.6);
    c.strokeStyle = isSel ? pal.rgba(color, 0.9) : pal.rgba(pal.role.t1, 0.22 * a);
    c.lineWidth = isSel ? 1.5 : 1;
    c.stroke();
    c.lineWidth = 1;

    sphere(c, pal, p.id, top.x, top.y, r, color, a);
    if (isSel || isHover) {
      c.beginPath();
      c.arc(top.x, top.y, r + 4, 0, Math.PI * 2);
      c.strokeStyle = pal.rgba(isSel ? pal.role.accent : pal.role.t2, isSel ? 0.95 : 0.5);
      c.lineWidth = 1.5;
      c.stroke();
      c.lineWidth = 1;
    }
    hits.push({ id: p.id, x: top.x, y: top.y, r: Math.max(16, r + 6), z: top.z });

    // Name tag above the planet, or beside it when that spot is taken; left out if it would cover another.
    const name = localName(PLANETS.find((pl) => pl.id === p.id), s.lang, p.nameEN) + (p.isRetrograde ? ' ℞' : '');
    const size = 12 * s.textScale;
    c.font = `500 ${size.toFixed(1)}px Geist, sans-serif`;
    const w = c.measureText(name).width + 12;
    const h = size + 8;
    const spots = [
      { x: top.x, y: top.y - r - 6 - h / 2 },
      { x: top.x + r + 6 + w / 2, y: top.y },
      { x: top.x - r - 6 - w / 2, y: top.y }
    ];
    const spot = spots.find((o) => !tags.some((t) => Math.abs(t.x - o.x) < (t.w + w) / 2 + 2 && Math.abs(t.y - o.y) < (t.h + h) / 2 + 1));
    if (!spot && !isSel) continue;
    const at = spot || spots[0];
    tags.push({ x: at.x, y: at.y, w, h });
    pill(c, pal, name, at.x, at.y, size, isSel ? pal.role.accent : null, a);
  }
  return hits;
}

/** A small sphere lit from the top left; nodes (Rahu, Ketu) are hollow, Saturn wears its ring. */
function sphere(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ pal, /** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {[number, number, number]} */ col, /** @type {number} */ a) {
  const dim = /** @type {[number, number, number]} */ (col.map((v) => Math.round(v * 0.62)));
  if (id === 'Rahu' || id === 'Ketu') {
    c.beginPath();
    c.arc(x, y, r * 0.8, 0, Math.PI * 2);
    c.fillStyle = pal.rgba(pal.role.s1, a);
    c.fill();
    c.lineWidth = Math.max(2, r * 0.35);
    c.strokeStyle = pal.rgba(col, a);
    c.stroke();
    c.lineWidth = 1;
    return;
  }
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, pal.rgba(col.map((v) => Math.round(v + (255 - v) * 0.55)), a));
  g.addColorStop(0.55, pal.rgba(col, a));
  g.addColorStop(1, pal.rgba(dim, a));
  if (id === 'Saturn') {
    c.beginPath();
    c.ellipse(x, y, r * 1.7, r * 0.5, -0.3, Math.PI, Math.PI * 2);
    c.strokeStyle = pal.rgba(col, 0.8 * a);
    c.lineWidth = Math.max(1, r * 0.18);
    c.stroke();
  }
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = g;
  c.fill();
  if (id === 'Saturn') {
    c.beginPath();
    c.ellipse(x, y, r * 1.7, r * 0.5, -0.3, 0, Math.PI);
    c.stroke();
    c.lineWidth = 1;
  }
}

/** A text tag on a quiet pill, centred on (x, y). */
function pill(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ pal, /** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, /** @type {[number, number, number] | null} */ edge, /** @type {number} */ a) {
  c.font = `500 ${size.toFixed(1)}px Geist, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + 12;
  const h = size + 8;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  c.fillStyle = pal.rgba(pal.role.s1, 0.92 * a);
  c.fill();
  c.strokeStyle = edge ? pal.rgba(edge, 0.9 * a) : pal.rgba(pal.role.t1, 0.14 * a);
  c.stroke();
  c.fillStyle = pal.rgba(pal.role.t1, a);
  c.fillText(text, x, y + 0.5);
}
