// @ts-check
// The "Focus" button: makes the sky map fill the window; Escape leaves focus mode.
import { icon } from '../../assets/icons.js';
import { setStaticHTML } from '../../core/dom.js';

export function setupFullscreenToggle() {
  const btn = document.getElementById('btn-fullscreen-toggle');
  const visualPane = document.querySelector('.visual-pane');
  if (!btn || !visualPane) return;

  const toggle = (forceExit = false) => {
    if (forceExit) {
      visualPane.classList.remove('is-fullscreen');
    } else {
      visualPane.classList.toggle('is-fullscreen');
    }

    const isFull = visualPane.classList.contains('is-fullscreen');
    btn.setAttribute('aria-pressed', String(isFull));
    if (isFull) {
      document.body.classList.add('fullscreen-active');
      setStaticHTML(btn, `
          ${icon('focusExit')}
          Exit
        `);
    } else {
      document.body.classList.remove('fullscreen-active');
      setStaticHTML(btn, `
          ${icon('focusEnter')}
          Focus
        `);
    }
    // Trigger resize for charts
    window.dispatchEvent(new Event('resize'));
  };

  btn.addEventListener('click', () => toggle());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && visualPane.classList.contains('is-fullscreen')) {
      toggle(true);
    }
  });
}
