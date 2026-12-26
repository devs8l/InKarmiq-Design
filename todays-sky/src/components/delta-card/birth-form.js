// Birth details form, used by the kundali page and the "Today for you" card: date, time and place with the
// site's own pickers (src/ui/), the time zone filled in from the place, and plain-language help and errors.
import { validateBirth } from '../../engine/delta/natal.js';
import { POPULAR_PLACES } from '../../data/popular-places.js';
import { standardOffsetOf } from '../../core/place-search.js';
import { createDateField } from '../../ui/date-field.js';
import { createTimeField } from '../../ui/time-field.js';
import { createPlaceField } from '../../ui/place-field.js';
import { enhanceSelect } from '../../ui/select.js';
import { escapeHtml, t } from './i18n.js';

const OFFSETS = [
  ...Array.from({ length: 53 }, (_, i) => (i - 24) * 30),
  345, 525, 765, // Nepal, Eucla, Chatham
].sort((a, b) => a - b);

function offsetLabel(minutes) {
  const sign = minutes < 0 ? '−' : '+';
  const abs = Math.abs(minutes);
  return `UTC ${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * @param {HTMLElement} container
 * @param {{ initial?: object, lang: string, onSave: (birth: object) => void, onCancel?: (() => void) | null,
 *   submitLabel?: string }} options
 */
export function renderBirthForm(container, { initial, lang, onSave, onCancel, submitLabel }) {
  const birth = { utcOffsetMinutes: 330, ...initial };
  container.innerHTML = `
    <form class="dl-form bf" novalidate>
      <div class="bf-field" data-field="date"><span class="bf-label">${escapeHtml(t('birthDate', lang))}</span></div>
      <div class="bf-field" data-field="time"><span class="bf-label">${escapeHtml(t('birthTime', lang))}</span>
        <p class="bf-hint">${escapeHtml(t('timeHint', lang))}</p></div>
      <div class="bf-field dl-place" data-field="place"><span class="bf-label">${escapeHtml(t('birthPlace', lang))}</span></div>
      <div class="bf-field" data-field="tz"><span class="bf-label">${escapeHtml(t('timeZone', lang))}</span>
        <select name="tz">${OFFSETS.map((m) => `<option value="${m}"${m === birth.utcOffsetMinutes ? ' selected' : ''}>${offsetLabel(m)}</option>`).join('')}</select>
        <p class="bf-hint" data-tz-hint>${escapeHtml(t('tzHint', lang))}</p></div>
      <p class="dl-form-error bf-error" role="alert" hidden></p>
      <div class="dl-form-actions bf-actions">
        <button type="submit" class="dl-btn dl-btn-primary bf-submit">${escapeHtml(submitLabel ?? t('save', lang))}</button>
        ${onCancel ? `<button type="button" class="dl-btn dl-cancel">${escapeHtml(t('cancel', lang))}</button>` : ''}
      </div>
    </form>`;

  const form = container.querySelector('form');
  const field = (name) => form.querySelector(`[data-field="${name}"]`);
  const errorBox = form.querySelector('.bf-error');
  const tzHint = form.querySelector('[data-tz-hint]');

  const openAt = `${new Date().getFullYear() - 30}-01-01`; // a birth year is more likely decades back than this month
  const date = createDateField({ name: 'date', value: birth.date ?? '', max: today(), openAt, lang, label: t('birthDate', lang) });
  field('date').append(date.element);
  const time = createTimeField({ name: 'time', value: birth.time ?? '', lang, label: t('birthTime', lang) });
  field('time').insertBefore(time.element, field('time').querySelector('.bf-hint'));

  const tzSelect = form.elements.tz;
  enhanceSelect(tzSelect, { label: t('timeZone', lang) });

  let picked = birth.lat !== undefined ? { name: birth.place, lat: birth.lat, lng: birth.lng } : null;
  const place = createPlaceField({
    name: 'place',
    value: birth.place ?? '',
    lang,
    label: t('birthPlace', lang),
    placeholder: t('placeHint', lang),
    popular: POPULAR_PLACES,
    onPick: (p) => {
      picked = p;
      if (!p) return;
      const { minutes, guessed } = standardOffsetOf(p);
      tzSelect.value = String(minutes);
      tzHint.textContent = t(guessed ? 'tzGuessed' : 'tzFromPlace', lang);
      clearError();
    },
  });
  if (picked) place.setPlace(picked);
  field('place').append(place.element);

  const showError = (key, fieldName) => {
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    errorBox.textContent = t(key, lang);
    errorBox.hidden = false;
    if (fieldName) {
      field(fieldName).classList.add('is-invalid');
      field(fieldName).querySelector('button, input:not([type="hidden"])')?.focus();
    }
  };

  // An error goes away as soon as the visitor fixes something.
  const clearError = () => {
    errorBox.hidden = true;
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  };
  form.addEventListener('change', clearError);
  form.addEventListener('input', clearError);

  form.querySelector('.dl-cancel')?.addEventListener('click', () => onCancel());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = {
      date: date.input.value,
      time: time.input.value,
      utcOffsetMinutes: Number(tzSelect.value),
      place: picked?.name ?? '',
      lat: picked?.lat,
      lng: picked?.lng,
    };
    if (!next.date) { showError('needDate', 'date'); return; }
    if (!next.time) { showError('needTime', 'time'); return; }
    if (!picked) { showError('needPlace', 'place'); return; }
    const check = validateBirth(next);
    if (!check.ok) { showError(check.error); return; }
    errorBox.hidden = true;
    onSave(next);
  });
}
