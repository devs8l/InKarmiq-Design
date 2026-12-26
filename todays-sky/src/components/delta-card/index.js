// Daily Transit Delta card: today vs yesterday in five parameters, plus a
// 15-day map with a one-tap copy of the whole summary.
import { KEYS, readString, writeString } from '../../core/storage.js';
import { calculateVedicPositions } from '../../engine/calculator.js';
import { computeDailyDelta, computeDeltaRange } from '../../engine/delta/daily-delta.js';
import { formatDeltaText } from '../../engine/delta/describe.js';
import { buildNatalChart } from '../../engine/delta/natal.js';
import { deltaWindow } from '../../engine/delta/window.js';
import { renderBirthForm } from './birth-form.js';
import { clearBirth, loadBirth, saveBirth } from './storage.js';
import { track } from '../../analytics/index.js';
import { escapeHtml, t } from './i18n.js';
import { renderDashaLine, renderMap, renderSections } from './views.js';
import { iconElement } from '../../assets/icons.js';

const DAY_MS = 86400000;
const DAYS_BEFORE = 15;
const DAYS_AFTER = 15;
const OPEN_KEY = KEYS.deltaOpen;

function readOpen() {
  return readString(OPEN_KEY) === '1';
}

function saveOpen(open) {
  writeString(OPEN_KEY, open ? '1' : '0'); // not remembered if storage is blocked
}

function safeNatal(birth) {
  if (!birth) return null;
  try {
    return buildNatalChart(birth);
  } catch (error) {
    console.error('[delta] could not build the natal chart', error);
    return null;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

export class DeltaCard {
  constructor(slotId) {
    this.slot = document.getElementById(slotId);
    this.birth = loadBirth();
    this.natal = safeNatal(this.birth);
    this.view = 'today';
    this.open = readOpen(); // folded into a small bar unless the visitor opened it
    this.editing = false;
    this.selectedDay = DAYS_BEFORE; // today sits in the middle of the window
    this.rangeCache = null;
    this.state = null;
    if (this.slot) {
      this.slot.addEventListener('click', (e) => this.onClick(e));
      this.placeForViewport();
    }
  }

  // Phones only show the wheel pane on the Map tab, so the card moves under the
  // wheel there; on wider screens it sits above the insights in the right pane.
  placeForViewport() {
    const phone = window.matchMedia('(max-width: 768px)');
    const place = () => {
      const target = phone.matches
        ? document.querySelector('.visual-pane .transit-controls-dock')
        : document.getElementById('insights-slot');
      if (!target) return;
      if (phone.matches) target.after(this.slot);
      else target.before(this.slot);
      this.slot.classList.toggle('dl-in-wheel-pane', phone.matches);
    };
    place();
    phone.addEventListener('change', place);
  }

  update({ date, location, language, planets }) {
    if (!this.slot) return;
    this.state = { date, location, language, planets };
    this.render();
  }

  positionsAt(date) {
    const { lat, lng } = this.state.location;
    return calculateVedicPositions(date, lat, lng).planets;
  }

  today() {
    const { date, planets } = this.state;
    const yesterday = this.positionsAt(new Date(date.getTime() - DAY_MS));
    return computeDailyDelta({ today: planets, yesterday, natal: this.natal, now: date });
  }

  range() {
    const { date, location } = this.state;
    const key = `${date.toDateString()}|${location.lat},${location.lng}|${this.birth ? JSON.stringify(this.birth) : ''}`;
    if (this.rangeCache?.key !== key) {
      const win = deltaWindow(date, DAYS_BEFORE, DAYS_AFTER);
      this.selectedDay = win.todayIndex;
      this.rangeCache = {
        key,
        todayIndex: win.todayIndex,
        data: computeDeltaRange({ start: win.start, days: win.days, natal: this.natal, positionsAt: (d) => this.positionsAt(d) }),
      };
    }
    return this.rangeCache.data;
  }

  // The card is built once per language; later updates only refresh the count and the open content, so the
  // open / close transition (delta-card.css) is never cut short by a full repaint.
  buildShell(lang) {
    this.shellLang = lang;
    this.slot.innerHTML = `
      <section class="dl-card${this.open ? ' is-open' : ''}" aria-label="${escapeHtml(t('title', lang))}">
        <button type="button" class="dl-toggle" data-act="toggle" aria-expanded="${this.open}" aria-controls="dl-panel">
          <span class="dl-head-text">
            <span class="dl-title">${escapeHtml(t('title', lang))}<span class="dl-total"></span></span>
            <span class="dl-sub">${escapeHtml(t('subtitle', lang))}</span>
          </span>
          <span class="dl-chev" title="${escapeHtml(t(this.open ? 'close' : 'open', lang))}"></span>
        </button>
        <div class="dl-panel" id="dl-panel"><div class="dl-panel-inner"><div class="dl-panel-content"></div></div></div>
      </section>`;
    this.slot.querySelector('.dl-chev').append(iconElement('chevronDown', 'dl-chev-icon'));
    this.paintOpen();
  }

  paintOpen() {
    const lang = this.state.language;
    const card = this.slot.querySelector('.dl-card');
    const toggle = this.slot.querySelector('.dl-toggle');
    const panel = this.slot.querySelector('.dl-panel');
    card.classList.toggle('is-open', this.open);
    toggle.setAttribute('aria-expanded', String(this.open));
    this.slot.querySelector('.dl-chev').title = t(this.open ? 'close' : 'open', lang);
    panel.inert = !this.open;
  }

  paintTotal(total) {
    const lang = this.state.language;
    const chip = this.slot.querySelector('.dl-total');
    chip.textContent = `${total} ${total === 1 ? t('change', lang) : t('changes', lang)}`;
    chip.classList.toggle('is-quiet', total === 0);
  }

  render() {
    const lang = this.state.language;
    if (!this.slot.querySelector('.dl-card') || this.shellLang !== lang) this.buildShell(lang);
    let total = 0;
    try { total = this.today().total; } catch (error) { console.error('[delta] calculation failed', error); }
    this.paintTotal(total);
    if (this.open) this.renderContent(lang);
  }

  renderContent(lang) {
    const content = this.slot.querySelector('.dl-panel-content');
    let body;
    try {
      if (this.editing) {
        body = '<div class="dl-form-slot"></div>';
      } else if (this.view === 'map') {
        body = `${renderMap(this.range(), this.selectedDay, lang, this.rangeCache.todayIndex)}
          <p class="dl-hint">${escapeHtml(t('tapDay', lang))}</p>`;
      } else {
        const delta = this.today();
        const invite = this.natal ? '' : `
          <div class="dl-invite">
            <p>${escapeHtml(t('generalOnly', lang))}</p>
            <button type="button" class="dl-btn dl-btn-primary" data-act="edit">${escapeHtml(t('addBirth', lang))}</button>
          </div>`;
        body = `${renderDashaLine(delta, this.natal, lang)}${invite}${renderSections(delta, lang)}`;
      }
    } catch (error) {
      console.error('[delta] calculation failed', error);
      body = `<p class="dl-muted">${escapeHtml(t('error', lang))}</p>`;
    }

    const bar = this.editing ? '' : `
      <div class="dl-bar">
        <div class="dl-tabs" role="tablist">
          <button type="button" role="tab" data-view="today" aria-selected="${this.view === 'today'}">${escapeHtml(t('today', lang))}</button>
          <button type="button" role="tab" data-view="map" aria-selected="${this.view === 'map'}">${escapeHtml(t('map', lang))}</button>
        </div>
        <button type="button" class="dl-quiet" data-act="copy">${escapeHtml(t('copy', lang))}</button>
      </div>`;
    const foot = this.birth && !this.editing ? `
      <div class="dl-foot">
        <span>${escapeHtml(t('birthSaved', lang))}${this.natal?.place ? ` · ${escapeHtml(this.natal.place)}` : ''}</span>
        <button type="button" class="dl-quiet" data-act="edit">${escapeHtml(t('editBirth', lang))}</button>
        <button type="button" class="dl-quiet" data-act="remove">${escapeHtml(t('removeBirth', lang))}</button>
      </div>` : '';
    content.innerHTML = `${bar}<div class="dl-body">${body}</div>${foot}`;

    if (this.view === 'map' && !this.editing) {
      const scroller = content.querySelector('.dl-map-scroll');
      const selected = content.querySelector('.dl-day.is-selected');
      if (scroller && selected) scroller.scrollLeft = selected.offsetLeft - scroller.clientWidth / 2 + selected.clientWidth / 2;
    }

    if (this.editing) {
      renderBirthForm(content.querySelector('.dl-form-slot'), {
        initial: this.birth ?? {},
        lang,
        onSave: (birth) => {
          saveBirth(birth);
          track('kundali_created', { source: 'delta' });
          this.birth = birth;
          this.natal = safeNatal(birth);
          this.editing = false;
          this.rangeCache = null;
          this.render();
        },
        onCancel: () => { this.editing = false; this.render(); },
      });
    }
  }

  async onClick(e) {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) { this.view = viewBtn.dataset.view; this.render(); return; }
    const dayBtn = e.target.closest('[data-day]');
    if (dayBtn) { this.selectedDay = Number(dayBtn.dataset.day); this.render(); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'toggle') {
      this.open = !this.open;
      saveOpen(this.open);
      // Content is filled before the panel opens, and kept while it closes, so both directions animate.
      if (this.open) this.renderContent(this.state.language);
      this.paintOpen();
      return;
    }
    if (act === 'edit') { this.editing = true; this.view = 'today'; this.render(); }
    if (act === 'remove') {
      clearBirth();
      track('kundali_removed', { source: 'delta' });
      this.birth = null;
      this.natal = null;
      this.rangeCache = null;
      this.render();
    }
    if (act === 'copy') {
      const button = e.target.closest('[data-act]');
      const lang = this.state.language;
      const ok = await copyText(formatDeltaText(this.range(), lang, { todayIndex: this.rangeCache.todayIndex }));
      button.textContent = ok ? t('copied', lang) : t('copyFail', lang);
      setTimeout(() => { button.textContent = t('copy', lang); }, 2000);
    }
  }
}
