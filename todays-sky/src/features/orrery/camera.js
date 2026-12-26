// @ts-check
// The 3D view's camera: pure maths, no DOM. The zodiac lies flat in the x–z plane and +y points up off it.
// rotX = -90° looks straight down; tilting past it (towards -180°) brings the near edge to the bottom of the
// screen without mirroring the signs. rotX stays between straight down and nearly side on, so the wheel never
// flips over and loses the visitor.

const DEG = Math.PI / 180;

export const PRESETS = /** @type {const} */ ({ above: -90 * DEG, tilted: -128 * DEG, side: -162 * DEG });
export const HOME = { rotX: PRESETS.tilted, rotY: 0, mag: 1 };
const MIN_ROT_X = -170 * DEG;
const MAX_ROT_X = -90 * DEG;
const MIN_MAG = 0.6;
const MAX_MAG = 2.4;
const PERSPECTIVE = 3.2; // lower is more dramatic, higher is flatter
// Where Aries starts on the circle, so the 3D view and the flat wheel agree.
export const ZODIAC_OFFSET = -7 * Math.PI / 3;

/** @param {number} v */
export const clampRotX = (v) => Math.max(MIN_ROT_X, Math.min(MAX_ROT_X, v));
/** @param {number} v */
export const clampMag = (v) => Math.max(MIN_MAG, Math.min(MAX_MAG, v));

/** Sidereal longitude (degrees) to a point on a circle of radius r in the plane, raised by h. */
export function onCircle(/** @type {number} */ lonDeg, /** @type {number} */ r, h = 0) {
  const a = lonDeg * DEG + ZODIAC_OFFSET;
  return /** @type {[number, number, number]} */ ([Math.cos(a) * r, h, Math.sin(a) * r]);
}

/**
 * @typedef {{rotX: number, rotY: number, mag: number}} View
 * @typedef {{x: number, y: number, z: number, scale: number}} Projected
 */

/**
 * World point to screen point. z grows away from the viewer (used for depth sorting and fading).
 * @param {[number, number, number]} p
 * @param {View} view
 * @param {{width: number, height: number}} size
 * @returns {Projected}
 */
export function project([x, y, z], view, size) {
  const cy = Math.cos(view.rotY), sy = Math.sin(view.rotY);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cx = Math.cos(view.rotX), sx = Math.sin(view.rotX);
  const y2 = y * cx - z1 * sx;
  const z2 = y * sx + z1 * cx;
  const scale = PERSPECTIVE / (PERSPECTIVE + z2);
  const unit = Math.min(size.width, size.height) * 0.41 * view.mag;
  return {
    x: size.width / 2 + x1 * unit * scale,
    y: size.height * 0.44 + y2 * unit * scale,
    z: z2,
    scale
  };
}

/** Eases the shown view towards the target; frame-rate independent. */
export function follow(/** @type {View} */ shown, /** @type {View} */ target, /** @type {number} */ dt) {
  const k = 1 - Math.pow(0.0008, dt);
  shown.rotX += (target.rotX - shown.rotX) * k;
  shown.rotY += (target.rotY - shown.rotY) * k;
  shown.mag += (target.mag - shown.mag) * k;
}
