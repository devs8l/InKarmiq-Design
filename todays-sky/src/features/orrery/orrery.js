// @ts-check
// The 3D view of today's sky: the zodiac as a tilted astrolabe with the planets standing above it.
// It owns the canvas, the camera and the input (drag, pinch, wheel, keys); drawing lives in scene.js, the
// planet details in planet-card.js and the buttons in controls.js. It repaints only while something moves.

import { HOME, PRESETS, clampMag, clampRotX, follow } from './camera.js';
import { mountOrreryControls } from './controls.js';
import { readPalette } from './palette.js';
import { mountPlanetCard } from './planet-card.js';
import { drawScene } from './scene.js';
import { wordsFor } from './words.js';

const TURN_SPEED = 0.18; // radians a second for "Turn slowly"
const DRAG = 0.008; // radians per pixel dragged

export class Orrery {
  /** @param {HTMLElement} containerEl */
  constructor(containerEl) {
    this.containerEl = containerEl;
    /** @type {any[]} */
    this.planets = [];
    this.language = 'en';
    this.date = new Date();
    this.active = false;
    this.target = { ...HOME };
    this.shown = { ...HOME };
    this.turning = false;
    /** @type {string | null} */
    this.selectedId = null;
    /** @type {string | null} */
    this.hoverId = null;
    /** @type {import('./scene.js').Hit[]} */
    this.hits = [];
    this.frame = 0;
    this.dirty = true;
    this.built = false;
  }

  build() {
    if (this.built) return;
    this.built = true;
    const wrap = document.createElement('div');
    wrap.className = 'wheel-3d-container or-view';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'application');
    this.wrap = wrap;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'or-canvas';
    this.ctx = /** @type {CanvasRenderingContext2D} */ (this.canvas.getContext('2d'));
    wrap.append(this.canvas);
    this.containerEl.append(wrap);

    this.card = mountPlanetCard(wrap, () => this.select(null));
    this.controls = mountOrreryControls(wrap, {
      preset: (name) => { this.target.rotX = PRESETS[name]; this.kick(); },
      zoomBy: (f) => { this.target.mag = clampMag(this.target.mag * f); this.kick(); },
      reset: () => this.resetView(),
      setTurning: (on) => { this.turning = on; this.kick(); }
    }, () => this.language);

    this.pal = readPalette();
    // Colours come from the theme tokens: read them again when the theme changes.
    this.themeWatch = new MutationObserver(() => { this.pal = readPalette(); this.kick(); });
    this.themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    this.sizeWatch = new ResizeObserver(() => this.resize());
    this.sizeWatch.observe(wrap);
    this.listen(wrap);
    this.resize();
  }

  resize() {
    if (!this.wrap || !this.canvas) return;
    const rect = this.wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = { width: rect.width, height: rect.height || rect.width };
    this.dpr = dpr;
    this.canvas.width = Math.round(this.size.width * dpr);
    this.canvas.height = Math.round(this.size.height * dpr);
    // Smaller views get smaller text, so labels on a phone don't run into each other.
    this.textScale = Math.max(0.78, Math.min(1, Math.min(this.size.width, this.size.height) / 620));
    this.kick();
  }

  /** @param {HTMLElement} wrap */
  listen(wrap) {
    /** @type {Map<number, {x: number, y: number}>} */
    const pointers = new Map();
    let moved = 0;
    let pinch = 0;

    wrap.addEventListener('pointerdown', (e) => {
      wrap.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pointers.size === 2) pinch = spread(pointers);
    });
    wrap.addEventListener('pointermove', (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) { this.hover(e); return; }
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const now = spread(pointers);
        if (pinch) this.target.mag = clampMag(this.target.mag * (now / pinch));
        pinch = now;
      } else {
        this.target.rotY += dx * DRAG;
        this.target.rotX = clampRotX(this.target.rotX + dy * DRAG);
        this.shown.rotY = this.target.rotY; // a drag follows the finger exactly
      }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) { this.controls?.hideHint(); this.controls?.clearPreset(); }
      this.kick();
    });
    const end = (/** @type {PointerEvent} */ e) => {
      if (pointers.has(e.pointerId) && pointers.size === 1 && moved < 5 && e.type === 'pointerup') this.pick(e);
      pointers.delete(e.pointerId);
      pinch = 0;
    };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('pointerleave', () => { if (this.hoverId) { this.hoverId = null; this.kick(); } });

    // The wheel zooms the view, not the page behind it.
    wrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.target.mag = clampMag(this.target.mag * Math.exp(-e.deltaY * 0.0015));
      this.controls?.hideHint();
      this.kick();
    }, { passive: false });
    wrap.addEventListener('dblclick', () => this.resetView());
    wrap.addEventListener('keydown', (e) => {
      if (e.target !== wrap) return;
      /** @type {Record<string, () => void>} */
      const keys = {
        ArrowLeft: () => { this.target.rotY -= 0.12; },
        ArrowRight: () => { this.target.rotY += 0.12; },
        ArrowUp: () => { this.target.rotX = clampRotX(this.target.rotX + 0.12); },
        ArrowDown: () => { this.target.rotX = clampRotX(this.target.rotX - 0.12); },
        '+': () => { this.target.mag = clampMag(this.target.mag * 1.25); },
        '=': () => { this.target.mag = clampMag(this.target.mag * 1.25); },
        '-': () => { this.target.mag = clampMag(this.target.mag / 1.25); },
        '0': () => this.resetView(),
        Escape: () => this.select(null)
      };
      if (!keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
      this.controls?.clearPreset();
      this.kick();
    });
  }

  /** @param {PointerEvent} e */
  hitAt(e) {
    const rect = /** @type {HTMLCanvasElement} */ (this.canvas).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    for (const h of this.hits) {
      if (Math.hypot(x - h.x, y - h.y) <= h.r && (!best || h.z < best.z)) best = h;
    }
    return best?.id ?? null;
  }

  /** @param {PointerEvent} e */
  hover(e) {
    const id = this.hitAt(e);
    if (id === this.hoverId) return;
    this.hoverId = id;
    if (this.wrap) this.wrap.classList.toggle('is-over-planet', Boolean(id));
    this.kick();
  }

  /** @param {PointerEvent} e */
  pick(e) {
    const id = this.hitAt(e);
    this.select(id && id === this.selectedId ? null : id);
  }

  /** @param {string | null} id */
  select(id) {
    this.selectedId = id;
    this.card?.show(this.planets.find((p) => p.id === id) || null, this.language, this.date);
    this.kick();
  }

  activate() {
    this.build();
    this.active = true;
    if (this.wrap) this.wrap.hidden = false;
    this.containerEl.classList.add('is-3d');
    this.resize();
    this.controls?.paint();
    this.controls?.showHint();
    this.wrap?.setAttribute('aria-label', wordsFor(this.language).view);
    this.kick();
  }

  deactivate() {
    this.active = false;
    if (this.wrap) this.wrap.hidden = true;
    this.containerEl.classList.remove('is-3d');
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /**
   * @param {any[]} planets
   * @param {string} [language]
   * @param {Date} [date]
   */
  update(planets, language = 'en', date = new Date()) {
    this.planets = planets || [];
    this.date = date;
    if (language !== this.language) {
      this.language = language;
      this.controls?.paint();
      this.wrap?.setAttribute('aria-label', wordsFor(language).view);
    }
    if (this.selectedId) this.card?.show(this.planets.find((p) => p.id === this.selectedId) || null, this.language, this.date);
    this.kick();
  }

  resetView() {
    this.target = { ...HOME };
    this.turning = false;
    this.controls?.setTurning(false);
    this.kick();
  }

  /** Something changed: draw on the next frame, and keep drawing while the camera is still easing. */
  kick() {
    this.dirty = true;
    if (!this.active || this.frame) return;
    let last = performance.now();
    const loop = (/** @type {number} */ now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (this.turning) this.target.rotY += TURN_SPEED * dt;
      follow(this.shown, this.target, dt);
      const settling = Math.abs(this.target.rotX - this.shown.rotX) + Math.abs(this.target.rotY - this.shown.rotY)
        + Math.abs(this.target.mag - this.shown.mag) > 0.0005;
      if (this.dirty || settling || this.turning) this.paint();
      this.dirty = false;
      this.frame = this.active && (settling || this.turning) ? requestAnimationFrame(loop) : 0;
    };
    this.frame = requestAnimationFrame(loop);
  }

  paint() {
    const c = this.ctx;
    if (!c || !this.size || !this.pal) return;
    const dpr = this.dpr || 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.size.width, this.size.height);
    this.hits = drawScene(c, {
      view: this.shown,
      size: this.size,
      pal: this.pal,
      planets: this.planets,
      lang: this.language,
      selectedId: this.selectedId,
      hoverId: this.hoverId,
      textScale: this.textScale || 1
    });
  }

  destroy() {
    this.deactivate();
    this.themeWatch?.disconnect();
    this.sizeWatch?.disconnect();
    this.wrap?.remove();
    this.built = false;
  }
}

/** Distance between the first two pointers, for pinch zoom. @param {Map<number, {x: number, y: number}>} pointers */
function spread(pointers) {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
}
