// The "today's sky" panel on the Sky map tab: where the Moon is and how far through its nakshatra, what comes next,
// what moved since yesterday, and where every planet is. Same data as before (engine/transit-intelligence.js), in
// plain words. Shows a skeleton until the first positions arrive.
import { computeTransitIntelligence } from '../../engine/transit-intelligence.js';
import { escapeHtml, setStaticHTML } from '../../core/dom.js';
import { plainBadge, plainEvent, plainPada, strings } from './i18n.js';

const PLANET_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'];

const planetColour = (id) => `var(--col-${String(id).toLowerCase()})`;
const fraction = (value) => Math.max(0, Math.min(1, Number(value) || 0)).toFixed(3);

function degreesInSign(longitude) {
  const inSign = ((Number(longitude) % 30) + 30) % 30;
  const deg = Math.floor(inSign);
  const min = Math.floor((inSign - deg) * 60);
  return `${deg}° ${String(min).padStart(2, '0')}′`;
}

function skeleton(t) {
  const row = '<div class="st-skel st-skel-row"></div>';
  return `
    <div class="st" aria-busy="true">
      <span class="st-sr">${escapeHtml(t.loading)}</span>
      <div class="st-hero st-hero-skel">
        <div class="st-skel st-skel-eyebrow"></div>
        <div class="st-skel st-skel-title"></div>
        <div class="st-skel st-skel-line"></div>
        <div class="st-skel st-skel-line st-skel-short"></div>
      </div>
      <div class="st-section">${row.repeat(5)}</div>
    </div>`;
}

export class SkyToday {
  /** @param {string} containerId */
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.planets = null;
    this.location = null;
    this.date = null;
    this.language = 'en';
    this.intel = null;
    this.render();
  }

  /** Same call as the old InsightsCards: positions, place, date and language. */
  updateData(planets, location, date, language) {
    this.planets = planets;
    this.location = location;
    this.date = date ? new Date(date) : new Date();
    this.language = language || 'en';
    if (this.planets && this.location) {
      this.intel = computeTransitIntelligence(this.date, this.location.lat, this.location.lng, this.planets);
    }
    this.render();
  }

  render() {
    if (!this.container) return;
    const t = strings(this.language);
    if (!this.planets || !this.intel) {
      setStaticHTML(this.container, skeleton(t));
      return;
    }
    setStaticHTML(this.container, `
      <div class="st">
        ${this.heroHtml(t)}
        <div class="st-pair">
          ${this.comingUpHtml(t)}
          ${this.sinceYesterdayHtml(t)}
        </div>
        ${this.planetsHtml(t)}
      </div>`);
  }

  heroHtml(t) {
    const isEn = this.language === 'en';
    const moon = this.intel.moonClock;
    const place = String(this.location?.name ?? '').split(',')[0].trim();
    const day = this.date.toLocaleDateString(isEn ? 'en-GB' : 'hi-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const nakshatra = isEn ? moon.nakshatra : moon.nakshatraHI;
    const sign = isEn ? moon.rashi : moon.rashiHI;
    const nextPada = isEn ? moon.nextPadaText : moon.nextPadaTextHI;
    const nextNak = isEn ? moon.nextNakshatraText : moon.nextNakshatraTextHI;
    return `
      <section class="st-hero" aria-labelledby="st-hero-title">
        <p class="st-eyebrow">${escapeHtml(day)}${place ? ` · ${escapeHtml(place)}` : ''}</p>
        <h2 id="st-hero-title" class="st-title">${escapeHtml(t.moonIn)} <span class="st-title-strong">${escapeHtml(nakshatra)}</span></h2>
        <p class="st-lede">${escapeHtml(sign)} ${escapeHtml(t.sign)} · ${escapeHtml(t.quarterOf(moon.pada))}</p>
        <div class="st-journeys">
          <div class="st-journey" style="--p: ${fraction(moon.nakshatraProgress)}">
            <div class="st-journey-head">
              <span>${escapeHtml(t.throughNakshatra(nakshatra))}</span>
              <span class="st-num">${escapeHtml(t.nextIn(nextNak))}</span>
            </div>
            <div class="st-orbit" aria-hidden="true"><span class="st-orbit-fill"></span><span class="st-orbit-dot"></span></div>
          </div>
          <div class="st-journey" style="--p: ${fraction(moon.padaProgress)}">
            <div class="st-journey-head">
              <span>${escapeHtml(t.throughQuarter)}</span>
              <span class="st-num">${escapeHtml(t.nextIn(nextPada))}</span>
            </div>
            <div class="st-orbit" aria-hidden="true"><span class="st-orbit-fill"></span><span class="st-orbit-dot"></span></div>
          </div>
        </div>
      </section>`;
  }

  comingUpHtml(t) {
    const isEn = this.language === 'en';
    const events = (this.intel.upcomingTransits ?? []).slice(0, 4);
    if (events.length === 0) return '';
    const rows = events.map((ev) => {
      const what = isEn ? plainEvent(ev.event) : ev.eventHI;
      const term = isEn && plainEvent(ev.event) !== ev.event ? ` title="${escapeHtml(`${t.term}: ${ev.event}`)}"` : '';
      return `
        <li class="st-row"${term}>
          <span class="st-dot" style="--dot: ${planetColour(ev.planet)}"></span>
          <span class="st-row-text"><strong>${escapeHtml(isEn ? ev.planet : ev.planetHI)}</strong> ${escapeHtml(what)}</span>
          <span class="st-num st-row-end">${escapeHtml(t.inTime(isEn ? ev.timeText : ev.timeTextHI))}</span>
        </li>`;
    }).join('');
    return `
      <section class="st-section" aria-labelledby="st-coming">
        <header class="st-head"><h3 id="st-coming">${escapeHtml(t.comingUp)}</h3><p>${escapeHtml(t.comingUpHint)}</p></header>
        <ul class="st-list">${rows}</ul>
      </section>`;
  }

  sinceYesterdayHtml(t) {
    const isEn = this.language === 'en';
    const changes = (this.intel.whatChanged ?? []).slice(0, 4);
    const rows = changes.length === 0
      ? `<li class="st-row st-row-quiet">${escapeHtml(t.nothingChanged)}</li>`
      : changes.map((ev) => {
        const planet = this.planets.find((p) => ev.text.startsWith(p.nameEN));
        return `
          <li class="st-row">
            <span class="st-dot" style="--dot: ${planetColour(planet?.id ?? 'moon')}"></span>
            <span class="st-row-text">${escapeHtml(isEn ? plainPada(ev.text, 'en') : ev.textHI)}</span>
          </li>`;
      }).join('');
    return `
      <section class="st-section" aria-labelledby="st-since">
        <header class="st-head"><h3 id="st-since">${escapeHtml(t.sinceYesterday)}</h3><p>${escapeHtml(t.sinceYesterdayHint)}</p></header>
        <ul class="st-list">${rows}</ul>
      </section>`;
  }

  planetsHtml(t) {
    const isEn = this.language === 'en';
    const byId = new Map(this.planets.map((p) => [p.id, p]));
    const rows = PLANET_ORDER.filter((id) => byId.has(id)).map((id) => {
      const p = byId.get(id);
      const journey = this.intel.planetJourneys?.[id];
      const badges = (this.intel.planetBadges?.[id] ?? []).map((b) => {
        const { text, term } = plainBadge(b, this.language);
        return `<span class="st-tag st-tag-${escapeHtml(b.type)}"${term ? ` title="${escapeHtml(`${t.term}: ${term}`)}"` : ''}>${escapeHtml(text)}</span>`;
      }).join('');
      const nakshatra = `${isEn ? p.nakshatra : p.nakshatraHI}${isEn ? `, quarter ${p.pada}` : ` पद ${p.pada}`}`;
      const next = journey && journey.next !== '--'
        ? `<span class="st-muted">${escapeHtml(t.next)}: ${escapeHtml(isEn ? plainPada(journey.next, 'en') : journey.nextHI)}</span>`
        : '';
      const motion = id === 'Ascendant' ? '' : escapeHtml(t.perDay(Math.abs(p.speed).toFixed(2)));
      return `
        <li class="st-planet">
          <span class="st-planet-name">
            <span class="st-dot" style="--dot: ${planetColour(id)}"></span>
            <span><strong>${escapeHtml(isEn ? p.nameEN : p.nameHI)}</strong>${isEn && p.nameHI ? ` <span class="st-hint" lang="hi">${escapeHtml(p.nameHI)}</span>` : ''}</span>
          </span>
          <span class="st-planet-sign"><span>${escapeHtml(isEn ? p.rashi : p.rashiHI)}</span> <span class="st-num st-muted">${degreesInSign(p.rawLongitude)}</span></span>
          <span class="st-planet-nak"><span>${escapeHtml(nakshatra)}</span>${next}</span>
          <span class="st-planet-notes">${badges}<span class="st-num st-muted st-motion">${motion}</span></span>
        </li>`;
    }).join('');
    return `
      <section class="st-section" aria-labelledby="st-planets">
        <header class="st-head"><h3 id="st-planets">${escapeHtml(t.wherePlanets)}</h3><p>${escapeHtml(t.wherePlanetsHint)}</p></header>
        <div class="st-planets-head" aria-hidden="true">
          <span>${escapeHtml(t.colPlanet)}</span><span>${escapeHtml(t.colSign)}</span><span>${escapeHtml(t.colNakshatra)}</span><span>${escapeHtml(t.colMotion)}</span>
        </div>
        <ul class="st-planets">${rows}</ul>
      </section>`;
  }
}
