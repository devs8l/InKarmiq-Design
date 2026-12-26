// @ts-check
// Short status messages (theme switched, date reset, 3D on/off…): one pill at the top centre, in the manner of
// react-hot-toast. It drops in, stays 2 s, and a newer message replaces it at once. Screen readers hear it.

const SHOW_MS = 2000;
const EXIT_MS = 160;

/** @type {HTMLElement | null} */
let current = null;

function region() {
  let container = document.getElementById('app-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-toast-container';
    container.className = 'ink-toasts';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  return container;
}

/** @param {HTMLElement} toast */
function dismiss(toast) {
  toast.classList.remove('is-shown');
  toast.classList.add('is-leaving');
  setTimeout(() => toast.remove(), EXIT_MS);
  if (current === toast) current = null;
}

/** @param {string} message */
export function showToast(message) {
  if (current) dismiss(current);
  const toast = document.createElement('div');
  toast.className = 'ink-toast';
  const dot = document.createElement('span');
  dot.className = 'ink-toast-dot';
  dot.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.textContent = message;
  toast.append(dot, text);
  region().appendChild(toast);
  current = toast;
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('is-shown')));
  setTimeout(() => { if (toast.isConnected) dismiss(toast); }, SHOW_MS);
}
