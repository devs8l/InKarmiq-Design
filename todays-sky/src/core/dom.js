// @ts-check
// Shared DOM helpers (rule 4.6: one copy, not one per feature). Safe to import in Node: nothing runs at load.

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Escape text for use inside HTML markup or a quoted attribute. `null`/`undefined` become ''.
 * @param {unknown} value
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[/** @type {keyof typeof HTML_ESCAPES} */ (c)]);
}

/**
 * Put markup that is written in the code (icons, fixed layouts) into an element. Anything that is not hard-coded
 * must be passed through escapeHtml first (rule 8.1); this is the one sanctioned innerHTML write in src/features.
 * @param {Element} el
 * @param {string} html
 */
export function setStaticHTML(el, html) {
  el.innerHTML = html; // eslint-disable-line no-restricted-syntax -- hard-coded markup only, see above
}
