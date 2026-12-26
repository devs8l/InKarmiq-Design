// HTML builders for the Delta card: the five-part "today" list and the 15-day map.
import { SECTION_TITLES, describeChange, dayLabel } from '../../engine/delta/describe.js';
import { PLANETS } from '../../engine/constants.js';
import { escapeHtml, isHindi, t } from './i18n.js';

const SHORT = {
  moon: { en: 'Moon', hi: 'चंद्र' },
  dasha: { en: 'Dasha', hi: 'दशा' },
  natal: { en: 'Natal', hi: 'जन्म' },
  motion: { en: 'Motion', hi: 'गति' },
  wealth: { en: 'Wealth', hi: 'धन' },
};
const key = (lang) => (isHindi(lang) ? 'hi' : 'en');
const planetName = (id, lang) => {
  const p = PLANETS.find((x) => x.id === id);
  return p ? (isHindi(lang) ? p.nameHI : p.nameEN) : id;
};
const countLabel = (n, lang) => `${n} ${n === 1 ? t('change', lang) : t('changes', lang)}`;
const level = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3);

function sectionItems(section, lang) {
  if (section.needsBirth) return '';
  const lines = section.changes.map((c) => describeChange(section.id, c, lang)).filter(Boolean);
  const ongoing = (section.ongoing ?? []).map((m) => `${planetName(m.planet, lang)} ${t('stillStationary', lang)}`);
  if (!lines.length && !ongoing.length) return '';
  return `<ul class="dl-items">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}${ongoing.map((l) => `<li class="dl-ongoing">${escapeHtml(l)}</li>`).join('')}</ul>`;
}

// Each part reads as one line with a status on the right: how many changes, "Quiet", or that it needs birth details.
function sectionStatus(section, lang) {
  if (section.needsBirth) return `<span class="dl-status is-locked">${escapeHtml(t('needsBirthShort', lang))}</span>`;
  const n = section.changes.length;
  if (!n) return `<span class="dl-status is-quiet">${escapeHtml(t('quietShort', lang))}</span>`;
  return `<span class="dl-status is-active">${escapeHtml(countLabel(n, lang))}</span>`;
}

export function renderSections(delta, lang) {
  return `<ol class="dl-sections">${delta.sections.map((s, i) => `
    <li class="dl-section${s.changes.length ? ' has-changes' : ''}${s.needsBirth ? ' is-locked' : ''}" style="--i:${i}">
      <div class="dl-section-head">
        <span class="dl-num">${i + 1}</span>
        <span class="dl-section-title">${escapeHtml(SECTION_TITLES[s.id][key(lang)])}</span>
        ${sectionStatus(s, lang)}
      </div>
      ${sectionItems(s, lang)}
    </li>`).join('')}</ol>`;
}

export function renderDashaLine(delta, natal, lang) {
  const dasha = delta.sections.find((s) => s.id === 'dasha');
  const moon = delta.sections.find((s) => s.id === 'moon');
  if (!dasha?.maha) return '';
  const fmt = new Intl.DateTimeFormat(isHindi(lang) ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const parts = [
    `${planetName(dasha.maha, lang)} ${t('mahadasha', lang)}`,
    `${planetName(dasha.antar, lang)} ${t('antardasha', lang)} ${isHindi(lang) ? '' : t('until', lang)} ${fmt.format(dasha.antarEnd)}${isHindi(lang) ? ` ${t('until', lang)}` : ''}`,
  ];
  if (moon?.current?.house) parts.push(isHindi(lang) ? `चंद्र आपके ${moon.current.house}वें भाव में` : `${t('moonHouse', lang)} ${moon.current.house}${['th', 'st', 'nd', 'rd'][moon.current.house % 10 > 3 || [11, 12].includes(moon.current.house) ? 0 : moon.current.house % 10]} house`);
  return `<p class="dl-dasha">${parts.map(escapeHtml).join(' · ')}${natal?.place ? ` <span class="dl-muted">· ${escapeHtml(natal.place)}</span>` : ''}</p>`;
}

export function renderMap(range, selectedIndex, lang, todayIndex = 0) {
  const ids = range[0].delta.sections.map((s) => s.id);
  const head = range.map(({ date, delta }, i) => `
    <button type="button" class="dl-day${i === selectedIndex ? ' is-selected' : ''}${i === todayIndex ? ' is-today' : ''}${i < todayIndex ? ' is-past' : ''}" data-day="${i}" aria-pressed="${i === selectedIndex}">
      <span class="dl-day-num">${date.getDate()}</span>
      <span class="dl-day-wd">${escapeHtml(new Intl.DateTimeFormat(isHindi(lang) ? 'hi-IN' : 'en-GB', { weekday: 'narrow' }).format(date))}</span>
      <span class="dl-day-total">${delta.total}</span>
    </button>`).join('');
  const rows = ids.map((id) => `
    <div class="dl-row">
      <span class="dl-row-label">${escapeHtml(SHORT[id][key(lang)])}</span>
      ${range.map(({ delta }, i) => {
        const s = delta.sections.find((x) => x.id === id);
        const n = s.changes.length;
        return `<button type="button" class="dl-cell dl-l${s.needsBirth ? 'x' : level(n)}${i === selectedIndex ? ' is-selected' : ''}${i === todayIndex ? ' is-today' : ''}${i < todayIndex ? ' is-past' : ''}" data-day="${i}" aria-label="${escapeHtml(`${dayLabel(range[i].date, lang)} ${SHORT[id][key(lang)]}: ${n}`)}">${s.needsBirth ? '' : n || ''}</button>`;
      }).join('')}
    </div>`).join('');
  const sel = range[selectedIndex];
  return `
    <div class="dl-map-scroll"><div class="dl-map" style="--days:${range.length}">
      <div class="dl-row dl-row-head"><span class="dl-row-label"></span>${head}</div>
      ${rows}
    </div></div>
    <div class="dl-map-detail">
      <h4>${escapeHtml(dayLabel(sel.date, lang))} · ${escapeHtml(sel.delta.total ? countLabel(sel.delta.total, lang) : t('quiet', lang))}</h4>
      ${renderSections(sel.delta, lang)}
    </div>`;
}
