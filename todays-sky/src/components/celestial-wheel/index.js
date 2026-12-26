// Celestial wheel: a live sky clock. The zodiac turns so the Lagna sits on the
// eastern horizon (left); planets glide along their orbits between dates; the
// centre shows the real Moon phase and tithi. Same public API as WheelChart.
import { NAKSHATRAS, RASHIS } from '../../engine/constants.js';
import { assignLanes, drishtiSigns, formatDegreeInSign, nearestEquivalent, normalizeDeg, skyRotation, tithiFromLongitudes } from './geometry.js';
import { C, R, buildDefs, buildHighlight, buildZodiacLayer } from './layers.js';
import { moonPhasePath } from './moon-phase.js';
import { createPlanetNode, updatePlanetNode } from './planets.js';
import { horizonLabels, localizedName, localizedPlanet, tithiLabel } from './i18n.js';
import { createZoom, renderControls } from './zoom.js';

const MOON_R = 24;

export class CelestialWheel {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.language = null;
    this.planets = null;
    this.nodes = new Map();
    this.zodiacRotation = 0;
    this.selectedId = null;
    this.showNaadi = false;
    this.render();
  }

  render() {
    this.container.innerHTML = `
      <div class="borderless-chart-container cw-root">
        <div class="wheel-canvas-container cw-canvas">
          <svg id="wheel-svg" class="cw-svg" viewBox="-26 -26 552 552" role="img" aria-label="Celestial transit wheel">
            ${buildDefs()}
            <g id="zoom-group" class="cw-zoom">
              <g class="cw-zodiac">
                <g class="cw-static"></g>
                <g class="cw-highlights"></g>
                <g class="cw-planets"></g>
              </g>
              <g class="cw-horizon" style="display:none">
                <path class="cw-sky" d="M${C - R.scaleOut} ${C}A${R.scaleOut} ${R.scaleOut} 0 0 1 ${C + R.scaleOut} ${C}Z"/>
                <line class="cw-axis" x1="${C - R.scaleOut - 14}" y1="${C}" x2="${C + R.scaleOut + 14}" y2="${C}"/>
                <circle class="cw-asc-dot" cx="${C - R.scaleOut}" cy="${C}" r="5"/>
                <circle class="cw-dsc-dot" cx="${C + R.scaleOut}" cy="${C}" r="5"/>
                <text class="cw-asc-label" x="${C - R.scaleOut + 10}" y="${C - 8}"></text>
                <text class="cw-dsc-label" x="${C + R.scaleOut - 10}" y="${C - 8}"></text>
              </g>
              <g class="cw-centre">
                <circle class="cw-core" cx="${C}" cy="${C}" r="${R.core - 1}"/>
                <circle class="cw-moon-dark" cx="${C}" cy="${C - 10}" r="${MOON_R}"/>
                <path class="cw-moon-lit" d=""/>
                <text class="cw-tithi-name" x="${C}" y="${C + 32}"></text>
                <text class="cw-tithi-side" x="${C}" y="${C + 44}"></text>
              </g>
            </g>
          </svg>
          <div id="wheel-tooltip" class="wheel-tooltip cw-tooltip" role="status"></div>
        </div>
      </div>`;
    this.svg = this.container.querySelector('#wheel-svg');
    this.zoomGroup = this.container.querySelector('#zoom-group');
    this.zodiac = this.container.querySelector('.cw-zodiac');
    this.staticLayer = this.container.querySelector('.cw-static');
    this.highlightLayer = this.container.querySelector('.cw-highlights');
    this.planetLayer = this.container.querySelector('.cw-planets');
    this.tooltip = this.container.querySelector('#wheel-tooltip');

    renderControls(document.getElementById('floating-controls-panel'));
    this.zoom = createZoom({ svg: this.svg, group: this.zoomGroup, onChange: (z) => this.onZoom(z) });
    document.getElementById('toggle-naadi')?.addEventListener('change', (e) => {
      this.showNaadi = e.target.checked;
      this.onZoom(this.zoom.state.scale / this.zoom.state.defaultScale);
    });
    this.svg.addEventListener('click', (e) => {
      const node = e.target.closest('.cw-planet');
      this.select(node ? node.dataset.id : null, e);
    });
    this.svg.addEventListener('keydown', (e) => {
      const node = e.target.closest?.('.cw-planet');
      if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.select(node.dataset.id, null); }
    });
  }

  onZoom(relative) {
    const naadi = this.container.querySelector('#naadi-ticks');
    if (naadi) naadi.style.display = this.showNaadi || relative > 6 ? '' : 'none';
    this.svg.classList.toggle('is-zoomed', relative > 1.6);
  }

  update(planetsData, language = 'en') {
    this.currentPlanetsData = planetsData;
    this.planets = planetsData;
    if (language !== this.language) {
      this.language = language;
      this.staticLayer.innerHTML = buildZodiacLayer(language);
      this.onZoom(this.zoom.state.scale / this.zoom.state.defaultScale);
    }
    const asc = planetsData.find((p) => p.id === 'Ascendant');
    this.zodiacRotation = nearestEquivalent(this.zodiacRotation, skyRotation(asc?.rawLongitude));
    this.zodiac.style.transform = `rotate(${this.zodiacRotation}deg)`;
    this.uprightLabels();
    this.updatePlanets(planetsData.filter((p) => p.id !== 'Ascendant'));
    this.updateHorizon(asc);
    this.updateCentre(planetsData);
    this.updateHighlight();
    // Enable motion only after the first paint so the initial render doesn't animate in from 0°.
    if (!this.animated) requestAnimationFrame(() => requestAnimationFrame(() => {
      this.svg.classList.add('cw-animated');
      this.animated = true;
    }));
  }

  // Ring labels in the lower half of the screen would read upside down; turn those half a turn (they rotate about
  // their own centre, so they stay in place). Only redone when the wheel's turn puts a label in the other half.
  uprightLabels() {
    const turn = normalizeDeg(this.zodiacRotation);
    if (turn === this.labelTurn && this.labelLanguage === this.language) return;
    this.labelTurn = turn;
    this.labelLanguage = this.language;
    for (const text of this.staticLayer.querySelectorAll('text[data-deg]')) {
      const deg = Number(text.dataset.deg);
      const screen = normalizeDeg(deg - turn);
      const flip = screen > 90 && screen < 270 ? 180 : 0;
      text.setAttribute('transform', `rotate(${(flip - deg).toFixed(2)} ${text.getAttribute('x')} ${text.getAttribute('y')})`);
    }
  }

  updatePlanets(planets) {
    const lanes = assignLanes(planets.map((p) => ({ id: p.id, lon: p.rawLongitude })), 10, R.lanes.length);
    for (const planet of planets) {
      let node = this.nodes.get(planet.id);
      if (!node) {
        node = createPlanetNode(planet);
        this.nodes.set(planet.id, node);
        this.planetLayer.append(node.g);
      }
      const angle = node.angle === null ? planet.rawLongitude : nearestEquivalent(node.angle, planet.rawLongitude);
      updatePlanetNode(node, planet, { angle, lane: lanes[planet.id], zodiacRotation: this.zodiacRotation, language: this.language });
      node.g.classList.toggle('is-selected', planet.id === this.selectedId);
    }
    this.planetLayer.classList.toggle('has-selection', Boolean(this.selectedId));
  }

  updateHorizon(asc) {
    const horizon = this.container.querySelector('.cw-horizon');
    horizon.style.display = asc ? '' : 'none';
    if (!asc) return;
    const labels = horizonLabels(this.language);
    const rashi = localizedName(RASHIS[Math.floor(asc.rawLongitude / 30)], this.language);
    horizon.querySelector('.cw-asc-label').textContent = `${labels.asc} · ${rashi} ${formatDegreeInSign(asc.rawLongitude)}`;
    horizon.querySelector('.cw-dsc-label').textContent = labels.dsc;
  }

  updateCentre(planetsData) {
    const sun = planetsData.find((p) => p.id === 'Sun');
    const moon = planetsData.find((p) => p.id === 'Moon');
    if (!sun || !moon) return;
    const tithi = tithiFromLongitudes(sun.rawLongitude, moon.rawLongitude);
    this.container.querySelector('.cw-moon-lit').setAttribute('d', moonPhasePath(C, C - 10, MOON_R, tithi.illumination, tithi.waxing));
    const { name, side } = tithiLabel(tithi, this.language);
    this.container.querySelector('.cw-tithi-name').textContent = name;
    this.container.querySelector('.cw-tithi-side').textContent = `${side} · ${Math.round(tithi.illumination * 100)}%`;
  }

  updateHighlight() {
    const planet = this.selectedId && this.planets?.find((p) => p.id === this.selectedId);
    this.highlightLayer.innerHTML = planet
      ? buildHighlight(planet, drishtiSigns(planet.id, Math.floor(planet.rawLongitude / 30)), planet.color)
      : '';
  }

  select(id, event) {
    this.selectedId = id && id !== this.selectedId ? id : null;
    if (this.planets) {
      this.updatePlanets(this.planets.filter((p) => p.id !== 'Ascendant'));
      this.updateHighlight();
    }
    this.showTooltip(event);
  }

  showTooltip(event) {
    const planet = this.selectedId && this.planets?.find((p) => p.id === this.selectedId);
    if (!planet) { this.tooltip.classList.remove('is-visible'); return; }
    const lang = this.language;
    const nak = localizedName(NAKSHATRAS.find((n) => n.nameEN === planet.nakshatra), lang, planet.nakshatra);
    const signs = drishtiSigns(planet.id, Math.floor(planet.rawLongitude / 30)).map((s) => localizedName(RASHIS[s], lang)).join(', ');
    this.tooltip.innerHTML = `
      <strong style="color:${planet.color}">${localizedPlanet(planet.id, lang)}</strong>${planet.isRetrograde ? ' <span class="cw-tt-retro">℞</span>' : ''}
      <span>${localizedName(RASHIS[Math.floor(planet.rawLongitude / 30)], lang)} ${formatDegreeInSign(planet.rawLongitude)}</span>
      <span>${nak} · Pada ${planet.pada}</span>
      <span>${horizonLabels(lang).aspects}: ${signs}</span>`;
    this.tooltip.classList.add('is-visible');
    if (event) {
      const rect = this.container.getBoundingClientRect();
      const x = Math.min(event.clientX - rect.left + 14, rect.width - 220);
      this.tooltip.style.left = `${Math.max(8, x)}px`;
      this.tooltip.style.top = `${Math.max(8, event.clientY - rect.top - 20)}px`;
    }
  }

  spinOnLoad() {
    if (this.spinning || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.spinning = true;
    const start = performance.now();
    const duration = 2200;
    const frame = (now) => {
      const t = Math.min(1, (now - start) / duration);
      this.zoom.state.rotation = -360 * (1 - (1 - (1 - t) ** 4));
      this.zoom.apply();
      if (t < 1) requestAnimationFrame(frame);
      else { this.zoom.state.rotation = 0; this.zoom.apply(); this.spinning = false; }
    };
    requestAnimationFrame(frame);
  }
}
