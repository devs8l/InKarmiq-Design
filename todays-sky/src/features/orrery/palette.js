// @ts-check
// Colours for the 3D canvas, read from the design tokens (never written here), and read again when the theme
// changes. Canvas needs alpha variants, so each token is resolved to [r, g, b] once.

const PLANET_IDS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu', 'ascendant'];
const ROLES = ['t1', 't2', 't3', 's0', 's1', 's2', 's3', 'b1', 'b2', 'accent', 'accent-text'];

/** @typedef {[number, number, number]} RGB */

/** Any CSS colour the canvas understands, as [r, g, b]. */
function toRgb(/** @type {CanvasRenderingContext2D} */ probe, /** @type {string} */ value) {
  probe.fillStyle = 'black';
  probe.fillStyle = value || 'black';
  const out = String(probe.fillStyle);
  if (out.startsWith('#')) {
    return /** @type {RGB} */ ([1, 3, 5].map((i) => parseInt(out.slice(i, i + 2), 16)));
  }
  const nums = out.match(/[\d.]+/g) || ['0', '0', '0'];
  return /** @type {RGB} */ (nums.slice(0, 3).map(Number));
}

/**
 * @returns {{dark: boolean, role: Record<string, RGB>, planet: Record<string, RGB>, rgba: (c: RGB, a?: number) => string}}
 */
export function readPalette() {
  const style = getComputedStyle(document.documentElement);
  const probe = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
  /** @type {Record<string, RGB>} */
  const role = {};
  for (const name of ROLES) role[name] = toRgb(probe, style.getPropertyValue(`--${name}`).trim());
  /** @type {Record<string, RGB>} */
  const planet = {};
  for (const id of PLANET_IDS) planet[id] = toRgb(probe, style.getPropertyValue(`--col-${id}`).trim());
  return {
    dark: document.documentElement.dataset.theme === 'dark',
    role,
    planet,
    rgba: (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`
  };
}
