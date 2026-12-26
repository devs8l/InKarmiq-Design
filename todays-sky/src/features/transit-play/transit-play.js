// @ts-check
// Playing through time on the transits page: while the dates run, the wheel moves and the details on the right
// wait (dimmed, with a note and a Pause button) instead of rewriting themselves several times a second. When play
// stops, the app refreshes them once. Listens to the inkarmiq:transit-play / transit-pause events of the date controller.

const WORDS = {
  en: { note: 'Playing through time', detail: 'The details below wait until you pause', pause: 'Pause' },
  hi: { note: 'समय आगे चल रहा है', detail: 'नीचे की जानकारी रुकने पर अपडेट होगी', pause: 'रोकें' },
};

/**
 * @param {{ getLanguage: () => string, onPauseRequest: () => void, onStopped: () => void }} options
 * @returns {{ isPlaying: () => boolean }}
 */
export function setupTransitPlay({ getLanguage, onPauseRequest, onStopped }) {
  const pane = document.querySelector('.content-pane');
  let playing = false;
  const note = document.createElement('div');
  note.className = 'tp-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  const text = document.createElement('div');
  text.className = 'tp-text';
  const title = document.createElement('strong');
  const detail = document.createElement('span');
  text.append(title, detail);
  const pause = document.createElement('button');
  pause.type = 'button';
  pause.className = 'tp-pause';
  pause.addEventListener('click', onPauseRequest);
  const dot = document.createElement('span');
  dot.className = 'tp-dot';
  dot.setAttribute('aria-hidden', 'true');
  note.append(dot, text, pause);
  pane?.prepend(note);

  const words = () => WORDS[/** @type {'en' | 'hi'} */ (getLanguage())] ?? WORDS.en;

  window.addEventListener('inkarmiq:transit-play', () => {
    playing = true;
    const w = words();
    title.textContent = w.note;
    detail.textContent = w.detail;
    pause.textContent = w.pause;
    note.hidden = false;
    document.body.classList.add('is-transit-playing');
  });
  window.addEventListener('inkarmiq:transit-pause', () => {
    if (!playing) return;
    playing = false;
    note.hidden = true;
    document.body.classList.remove('is-transit-playing');
    onStopped();
  });

  return { isPlaying: () => playing };
}
