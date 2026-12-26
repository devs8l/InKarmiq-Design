// Lets the transit page switch between the Celestial wheel (new) and the
// Classic wheel (the original, kept as-is). The choice is remembered per browser.
import { KEYS, readString, writeString } from '../core/storage.js';
import { WheelChart } from './wheel-chart.js';
import { CelestialWheel } from './celestial-wheel/index.js';

const STORAGE_KEY = KEYS.wheelVersion;
const DEFAULT_VERSION = 'celestial';

export const WHEEL_VERSIONS = Object.freeze({
  celestial: { label: 'Celestial', create: (slotId) => new CelestialWheel(slotId) },
  classic: { label: 'Classic', create: (slotId) => new WheelChart(slotId) },
});

export function readWheelVersion() {
  const saved = readString(STORAGE_KEY);
  return saved !== null && Object.hasOwn(WHEEL_VERSIONS, saved) ? saved : DEFAULT_VERSION;
}

function saveWheelVersion(version) {
  writeString(STORAGE_KEY, version); // remembering the choice is a convenience only
}

function mountToggle(active, onSwitch) {
  const wrapper = document.querySelector('#floating-controls-panel .floating-controls-wrapper');
  if (!wrapper) return;
  const group = document.createElement('div');
  group.className = 'wheel-version-toggle';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Wheel version');
  for (const [id, { label }] of Object.entries(WHEEL_VERSIONS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(id === active));
    button.addEventListener('click', () => {
      if (id === active) return;
      saveWheelVersion(id);
      onSwitch(id);
    });
    group.append(button);
  }
  wrapper.prepend(group);
}

export function createWheel(slotId, version, onSwitch) {
  const chosen = WHEEL_VERSIONS[version] ? version : DEFAULT_VERSION;
  const wheel = WHEEL_VERSIONS[chosen].create(slotId);
  mountToggle(chosen, onSwitch);
  return wheel;
}
