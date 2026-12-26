// Zoom and pan (mouse wheel, + / − / Reset, mouse drag, touch drag, two-finger pinch) for both transit wheels,
// and the Celestial wheel's floating control panel. The Classic wheel (../wheel-chart.js) uses createZoom too,
// with its own viewBox and limits, so the two behave the same.
//
// The zoom group is drawn as translate(x, y) scale(s) rotate(r) around the wheel centre (250, 250), all in the
// SVG's own units. Pointer positions arrive in screen pixels, so they are turned into those units first;
// otherwise panning drifts away from the finger whenever the wheel isn't drawn at exactly its viewBox size.

const CENTRE = 250; // both wheels turn around (250, 250)
const CELESTIAL_VIEW = Object.freeze({ min: -26, size: 552 });
const DRAG_PX = 4; // moving less than this is a tap, not a drag

export function renderControls(panel) {
  if (!panel) return;
  panel.innerHTML = `
    <div class="floating-controls-wrapper">
      <div class="cw-zoom-group">
        <button id="zoom-in" class="cw-zoom-btn" type="button" aria-label="Zoom in">+</button>
        <button id="zoom-out" class="cw-zoom-btn" type="button" aria-label="Zoom out">−</button>
        <button id="zoom-reset" class="cw-zoom-btn cw-zoom-reset" type="button">Reset</button>
      </div>
      <div id="zoom-level" class="zoom-level-readout">100%</div>
      <label class="cw-naadi-toggle"><input type="checkbox" id="toggle-naadi"> Naadimansha (3.33°)</label>
    </div>`;
}

/**
 * Keeps the wheel on screen: at scale s its edge may reach the edge of the view but not past it, so at 100% or
 * less it sits centred, and zooming back out brings it home. `half` is half the viewBox width.
 */
export function clampPan(x, y, scale, half = CELESTIAL_VIEW.size / 2) {
  const limit = Math.max(0, half * scale - half);
  const clamp = (v) => Math.min(limit, Math.max(-limit, v)) + 0; // + 0 turns -0 into 0
  return { x: clamp(x), y: clamp(y) };
}

/**
 * The view after zooming to `scale` while the point under `focal` (SVG units) stays where it is: the cursor for
 * the mouse wheel, the fingers' midpoint for a pinch, the middle of the view for the buttons. Pure, for tests.
 */
export function zoomAbout(view, scale, focal = { x: CENTRE, y: CENTRE }, half = CELESTIAL_VIEW.size / 2) {
  const k = scale / view.scale;
  const x = (focal.x - CENTRE) * (1 - k) + k * view.x;
  const y = (focal.y - CENTRE) * (1 - k) + k * view.y;
  return { scale, ...clampPan(x, y, scale, half) };
}

/** Normalised wheel distance in pixels: Firefox reports lines (deltaMode 1) and some mice pages (2). */
function wheelPixels(e) {
  if (e.deltaMode === 1) return e.deltaY * 16;
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight;
  return e.deltaY;
}

/**
 * Wires zoom and pan to `svg`, drawing on `group`. Options:
 *   view           the svg's viewBox as { min, size } (square)
 *   defaultScale   the scale "100%" and Reset mean
 *   minFactor / maxFactor   limits, as multiples of defaultScale
 *   onChange(relative)      after every change, with scale / defaultScale
 * Returns { state, apply }: state is { scale, x, y, rotation }, apply() redraws it.
 */
export function createZoom({
  svg, group, onChange,
  view = CELESTIAL_VIEW,
  defaultScale = window.matchMedia('(max-width: 768px)').matches ? 1 : 1.12,
  minFactor = 0.5, maxFactor = 15,
}) {
  const half = view.size / 2;
  const state = { defaultScale, scale: defaultScale, x: 0, y: 0, rotation: 0 };
  const clampScale = (v) => Math.min(defaultScale * maxFactor, Math.max(defaultScale * minFactor, v));

  const apply = () => {
    group.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale}) rotate(${state.rotation}deg)`;
    // Past 100% the wheel is clipped to its own box (calm.css), so it can't paint over the page around it.
    svg.parentElement?.classList.toggle('is-zoomed-in', state.scale > state.defaultScale * 1.001);
    const readout = document.getElementById('zoom-level');
    if (readout) readout.textContent = `${Math.round((state.scale / state.defaultScale) * 100)}%`;
    onChange?.(state.scale / state.defaultScale);
  };

  // What the user does shows at once: drop any intro animation still easing the group.
  const now = () => { group.style.transition = ''; };

  // Screen pixels → SVG units, measured each time because the wheel resizes with the window.
  const unitsPerPx = () => view.size / (svg.getBoundingClientRect().width || view.size);
  const toSvg = (clientX, clientY) => {
    const rect = svg.getBoundingClientRect();
    const u = view.size / (rect.width || view.size);
    return { x: view.min + (clientX - rect.left) * u, y: view.min + (clientY - rect.top) * u };
  };

  const zoomTo = (scale, focal) => {
    now();
    Object.assign(state, zoomAbout(state, clampScale(scale), focal, half));
    apply();
  };
  const panBy = (dxPx, dyPx) => {
    now();
    const u = unitsPerPx();
    Object.assign(state, clampPan(state.x + dxPx * u, state.y + dyPx * u, state.scale, half));
    apply();
  };

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomTo(state.scale * Math.exp(-wheelPixels(e) * 0.0015), toSvg(e.clientX, e.clientY));
  }, { passive: false });

  // Pan and pinch, worked out step by step from each pointer's last position, so adding or lifting a finger
  // never makes the wheel jump. Every pointer is tracked, planets included: a pinch often starts with a finger on
  // a planet. The pointer is captured only once a drag or pinch has begun, so a plain tap still clicks the planet
  // under it (a captured pointer's click would go to the svg instead).
  const pointers = new Map();
  let travelled = 0;
  let dragged = false;
  const capture = (id) => { try { svg.setPointerCapture(id); } catch { /* pointer already gone */ } };

  svg.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { travelled = 0; dragged = false; }
    else { dragged = true; pointers.forEach((_, id) => capture(id)); } // a second finger: pinch
  });

  svg.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const at = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, at);

    if (pointers.size >= 2) {
      const [, other] = [...pointers].find(([id]) => id !== e.pointerId);
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      if (before < 1) return; // fingers on the same spot: no distance to compare yet
      const after = Math.hypot(at.x - other.x, at.y - other.y);
      // Zoom around where the fingers were, then follow their midpoint as it moves.
      zoomTo(state.scale * (after / before), toSvg((last.x + other.x) / 2, (last.y + other.y) / 2));
      panBy((at.x - last.x) / 2, (at.y - last.y) / 2);
      return;
    }

    if (!dragged) {
      travelled += Math.hypot(at.x - last.x, at.y - last.y);
      if (travelled < DRAG_PX) return;
      dragged = true;
      capture(e.pointerId);
      svg.classList.add('is-grabbing');
    }
    panBy(at.x - last.x, at.y - last.y);
  });

  const end = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) svg.classList.remove('is-grabbing');
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  // Only the svg's own capture ending counts. A touch starts captured by the shape under the finger, and moving that
  // capture to the svg fires lostpointercapture on the shape, which bubbles here while the finger is still down.
  svg.addEventListener('lostpointercapture', (e) => { if (e.target === svg) end(e); });

  // A drag or pinch ends in a click; don't let it select or clear a planet.
  svg.addEventListener('click', (e) => {
    if (!dragged) return;
    dragged = false;
    e.stopPropagation();
  }, true);

  // Buttons zoom around the middle of the view, so they keep the part you are looking at.
  const middle = { x: view.min + half, y: view.min + half };
  document.getElementById('zoom-in')?.addEventListener('click', () => zoomTo(state.scale * 1.25, middle));
  document.getElementById('zoom-out')?.addEventListener('click', () => zoomTo(state.scale / 1.25, middle));
  document.getElementById('zoom-reset')?.addEventListener('click', () => {
    now();
    Object.assign(state, { scale: state.defaultScale, x: 0, y: 0, rotation: 0 });
    apply();
  });

  apply();
  return { state, apply };
}
