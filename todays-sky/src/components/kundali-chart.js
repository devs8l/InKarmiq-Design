// North Indian Diamond Kundali Chart Component (With Dual Language Support)

import { PLANETS, RASHIS } from '../engine/constants.js';
import { chartName, houseLayout, NUMBER_POSITIONS } from './sky-chart-layout.js';

const LANG_SUFFIX = {
  en: 'EN', hi: 'HI', ta: 'TA', te: 'TE', kn: 'KN', bn: 'BN', pa: 'PA', mr: 'MR', gu: 'GU'
};

function localizedName(obj, language, fallback = '') {
  const suffix = LANG_SUFFIX[language] || 'EN';
  return obj?.[`name${suffix}`] || obj?.nameHI || obj?.nameEN || fallback;
}

function localizedPlanetName(planetId, language, fallback = '') {
  if (planetId === 'Ascendant') return language === 'en' ? 'Ascendant' : 'लग्न';
  const planet = PLANETS.find(p => p.id === planetId);
  return localizedName(planet, language, fallback);
}

export class KundaliChart {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.init();
  }

  init() {
    this.container.innerHTML = `
      <div class="borderless-chart-container" style="position: relative; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
        <div id="kundali-title" style="display: none;"></div>
        <div class="kundali-canvas-container" style="display: flex; justify-content: center; align-items: center; position: relative; width: 100%; background: transparent; padding: 0;">
          <svg id="kundali-svg" class="kundali-svg" width="100%" height="100%" viewBox="0 0 500 500" style="width:min(118vmin, 860px); height:min(118vmin, 860px); max-width:100%; max-height:calc(100svh - 142px); overflow: visible;"></svg>
          <div class="kundali-zoom-controls" aria-label="Kundali zoom controls">
            <button type="button" class="kundali-zoom-btn" data-zoom-action="out" title="Zoom out">−</button>
            <button type="button" class="kundali-zoom-btn kundali-zoom-reset" data-zoom-action="reset" title="Reset zoom">100%</button>
            <button type="button" class="kundali-zoom-btn" data-zoom-action="in" title="Zoom in">+</button>
          </div>
          <div id="kundali-tooltip" class="kundali-tooltip"></div>
        </div>
      </div>
    `;

    // Inject styles
    const style = document.createElement('style');
    style.innerHTML = `@layer reset, tokens, base, legacy, components, pages, utilities;
      @layer legacy {
      .kundali-canvas-container {
        padding: clamp(4px, 1.5vw, 14px);
        min-height: min(86svh, 880px);
        background-color: transparent;
        --kundali-line: var(--t1);
        --kundali-label: var(--t2);
        --kundali-text-stroke: transparent;
      }
      [data-theme="light"] .kundali-canvas-container {
        --kundali-line: #1C1917;
        --kundali-label: #504940;
        --kundali-text-stroke: transparent;
      }
      [data-theme="dark"] .kundali-canvas-container {
        --kundali-line: rgba(157, 187, 230, 0.75);
        --kundali-label: rgba(229, 222, 211, 0.78);
        --kundali-text-stroke: rgba(11, 18, 34, 0.52);
      }
      .kundali-svg {
        display: block;
        shape-rendering: geometricPrecision;
        transform-origin: center;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .kundali-frame {
        stroke: var(--kundali-line);
        stroke-width: 2;
        vector-effect: non-scaling-stroke;
        fill: none;
      }
      .kundali-line {
        stroke: var(--kundali-line);
        stroke-width: 1.4;
        vector-effect: non-scaling-stroke;
        opacity: 0.98;
        fill: none;
      }
      .house-label {
        font-size: 13px;
        font-weight: 600;
        fill: var(--kundali-label);
        opacity: 0.92;
      }
      .planet-item {
        font-size: 16px;
        font-weight: 700;
        paint-order: stroke fill;
        stroke: var(--kundali-text-stroke);
        stroke-width: 2.5px;
        stroke-linejoin: round;
        text-shadow: none;
      }
      [data-theme="light"] .planet-item {
        stroke: transparent;
        filter: none;
      }
      .kundali-zoom-controls {
        position: absolute;
        right: 10px;
        bottom: 10px;
        z-index: 60;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px;
        border-radius: 999px;
        background: var(--s1);
        border: 1px solid var(--b1);
      }
      .kundali-zoom-btn {
        min-width: 34px;
        height: 34px;
        border: 0;
        border-radius: 999px;
        background: var(--s2);
        color: var(--t1);
        font-size: 18px;
        font-weight: 900;
        cursor: pointer;
      }
      .kundali-zoom-reset {
        min-width: 56px;
        color: var(--t2);
        font-size: 12px;
        letter-spacing: 0.02em;
      }
      .house-poly {
        fill: transparent;
        cursor: pointer;
        transition: fill 0.2s;
      }
      .house-poly:hover {
        fill: rgba(255, 255, 255, 0.05);
      }
      .house-poly.active {
        fill: rgba(var(--accent-rgb, 255,180,0), 0.15);
      }
      .kundali-tooltip {
        position: absolute;
        background-color: var(--s1);
        color: var(--t1);
        padding: 0.8rem 1.1rem;
        border-radius: 12px;
        font-size: 0.8rem;
        font-weight: 500;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s ease;
        z-index: 1000;
        box-shadow: 0 10px 30px rgba(0,0,0,0.25);
        border: 1px solid var(--b1);
        backdrop-filter: blur(10px);
        max-width: 250px;
        text-align: center;
      }
    }
`;
    document.head.appendChild(style);

    this.svg = document.getElementById('kundali-svg');
    this.tooltip = document.getElementById('kundali-tooltip');
    this.activeHouse = null;
    this.defaultZoom = 1;
    this.zoom = this.defaultZoom;
    this.bindZoomControls();
    this.applyZoom();
    this.bindTooltipDismiss();
  }

  // The house popup closes on a click or tap anywhere outside the houses, on Escape, and when the chart redraws.
  // Clicking another house moves it there; clicking the open house again closes it (the house's own handler).
  bindTooltipDismiss() {
    document.addEventListener('pointerdown', (e) => {
      if (this.activeHouse === null) return;
      if (e.target.closest?.('.house-poly') && this.svg.contains(e.target)) return;
      this.hideTooltip();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeHouse !== null) this.hideTooltip();
    });
  }

  hideTooltip() {
    this.activeHouse = null;
    if (this.tooltip) this.tooltip.style.opacity = 0;
    this.svg?.querySelectorAll('.house-poly.active').forEach((p) => p.classList.remove('active'));
  }

  bindZoomControls() {
    this.container.querySelectorAll('.kundali-zoom-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.zoomAction;
        if (action === 'in') this.zoom = Math.min(3, this.zoom + 0.15);
        if (action === 'out') this.zoom = Math.max(0.8, this.zoom - 0.15);
        if (action === 'reset') this.zoom = this.defaultZoom;
        this.applyZoom();
      });
    });
  }

  applyZoom() {
    if (!this.svg) return;
    this.svg.style.transform = `scale(${this.zoom})`;
    const label = this.container.querySelector('.kundali-zoom-reset');
    if (label) label.textContent = `${Math.round((this.zoom / this.defaultZoom) * 100)}%`;
  }

  /**
   * Translates absolute sign indexes into houses relative to the Ascendant sign
   */
  getHouseFromSign(signIndex, ascSignIndex) {
    return ((signIndex - ascSignIndex + 12) % 12) + 1;
  }

  update(planetsData, language = 'en') {
    this.hideTooltip(); // its details would be out of date once the chart redraws
    this.svg.innerHTML = '';

    // Update Title Language
    document.getElementById('kundali-title').textContent = language === 'en' ? '🕉️ North Indian Kundali' : '🕉️ उत्तर भारतीय कुंडली';

    // Find Ascendant sign index
    const ascendantPlanet = planetsData.find(p => p.id === 'Ascendant');
    if (!ascendantPlanet) return;

    // Parse sign name to index
    const ascSignIndex = RASHIS.findIndex(r => r.nameEN === ascendantPlanet.rashi);

    // 1. Draw traditional outer square boundary
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', '15');
    rect.setAttribute('y', '15');
    rect.setAttribute('width', '470');
    rect.setAttribute('height', '470');
    rect.setAttribute('class', 'kundali-frame');
    this.svg.appendChild(rect);

    // 2. Draw diagonals
    const d1 = this.drawLine(15, 15, 485, 485);
    const d2 = this.drawLine(15, 485, 485, 15);

    // 3. Draw internal diamond
    const dia = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    dia.setAttribute('points', '250,15 485,250 250,485 15,250');
    dia.setAttribute('class', 'kundali-line');
    this.svg.appendChild(dia);

    // Draw Rashi sign numbers in each house
    for (let h = 1; h <= 12; h++) {
      const rashiNumber = ((ascSignIndex + h - 1) % 12) + 1;
      const [x, y] = NUMBER_POSITIONS[h];

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', x);
      text.setAttribute('y', y);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('class', 'house-label');
      text.textContent = rashiNumber;
      this.svg.appendChild(text);
    }

    // Group planets by house to stack them cleanly
    const planetsByHouse = {};
    for (let h = 1; h <= 12; h++) {
      planetsByHouse[h] = [];
    }

    planetsData.forEach(p => {
      const pSignIndex = RASHIS.findIndex(r => r.nameEN === p.rashi);
      if (pSignIndex === -1) return; // skip Ascendant itself in standard houses
      const house = this.getHouseFromSign(pSignIndex, ascSignIndex);
      planetsByHouse[house].push(p);
    });

    // Render grouped planet badges inside each house
    Object.keys(planetsByHouse).forEach(h => {
      const houseNum = parseInt(h);
      const housePlanets = planetsByHouse[houseNum];
      const { items, fontSize, short } = houseLayout(houseNum, housePlanets.length);

      housePlanets.forEach((p, idx) => {
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', items[idx].x);
        text.setAttribute('y', items[idx].y);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'central');
        text.setAttribute('class', 'planet-item');
        text.style.fontSize = `${fontSize}px`;
        text.style.fill = p.color;

        const retroStr = p.isRetrograde ? ' ℞' : '';
        const name = chartName(localizedPlanetName(p.id, language, p.nameEN || p.id), short);
        text.textContent = name + retroStr;
        this.svg.appendChild(text);
      });
    });

    // Invisible polygons for touch/click interaction on houses
    const housePolygons = {
      1: "250,15 132.5,132.5 250,250 367.5,132.5",
      2: "15,15 250,15 132.5,132.5",
      3: "15,250 15,15 132.5,132.5",
      4: "15,250 132.5,132.5 250,250 132.5,367.5",
      5: "15,485 15,250 132.5,367.5",
      6: "250,485 15,485 132.5,367.5",
      7: "250,485 132.5,367.5 250,250 367.5,367.5",
      8: "485,485 250,485 367.5,367.5",
      9: "485,250 485,485 367.5,367.5",
      10: "485,250 367.5,367.5 250,250 367.5,132.5",
      11: "485,15 485,250 367.5,132.5",
      12: "250,15 485,15 367.5,132.5"
    };

    const HOUSE_PROPS = {
      1: { en: 'Self, Body, Personality, Life Path', hi: 'स्वयं, शरीर, व्यक्तित्व, जीवन पथ' },
      2: { en: 'Wealth, Speech, Family, Values', hi: 'धन, वाणी, परिवार, मूल्य' },
      3: { en: 'Courage, Siblings, Communication', hi: 'साहस, भाई-बहन, संचार' },
      4: { en: 'Mother, Home, Emotions, Property', hi: 'माता, घर, भावनाएं, संपत्ति' },
      5: { en: 'Children, Creativity, Intellect, Romance', hi: 'संतान, रचनात्मकता, बुद्धि, प्रेम' },
      6: { en: 'Health, Enemies, Debts, Service', hi: 'स्वास्थ्य, शत्रु, ऋण, सेवा' },
      7: { en: 'Partnership, Marriage, Business', hi: 'साझेदारी, विवाह, व्यापार' },
      8: { en: 'Longevity, Transformation, Secrets', hi: 'आयु, परिवर्तन, रहस्य' },
      9: { en: 'Dharma, Luck, Father, Higher Education', hi: 'धर्म, भाग्य, पिता, उच्च शिक्षा' },
      10: { en: 'Career, Karma, Status, Ambition', hi: 'करियर, कर्म, पद, महत्वाकांक्षा' },
      11: { en: 'Gains, Friends, Networks, Fulfillment', hi: 'लाभ, मित्र, नेटवर्क, इच्छा पूर्ति' },
      12: { en: 'Losses, Spirituality, Isolation, Foreign', hi: 'हानि, अध्यात्म, एकांत, विदेश' }
    };

    for (let h = 1; h <= 12; h++) {
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', housePolygons[h]);
      poly.setAttribute('class', 'house-poly');

      poly.addEventListener('click', (e) => {
        // Toggle Active State
        const allPolys = this.svg.querySelectorAll('.house-poly');
        allPolys.forEach(p => p.classList.remove('active'));

        if (this.activeHouse === h) {
          this.hideTooltip();
          return;
        }

        this.activeHouse = h;
        poly.classList.add('active');

        // Show Tooltip
        const rashiNumber = ((ascSignIndex + h - 1) % 12) + 1;
        const rashiObj = RASHIS[rashiNumber - 1];
        const rName = localizedName(rashiObj, language);
        const houseTitle = language === 'en' ? 'House ' + h : 'भाव ' + h;
        const props = language === 'en' ? HOUSE_PROPS[h].en : HOUSE_PROPS[h].hi;
        const occupants = planetsByHouse[h].map(p => localizedName(PLANETS.find(pl => pl.id === p.id), language, p.nameEN)).join(', ') || (language === 'en' ? 'Empty' : 'रिक्त');

        this.tooltip.innerHTML =
          '<strong style="color: var(--accent); font-size: 14px;">' + houseTitle + '</strong><br/>' +
          '<span style="font-size: 11px; opacity: 0.8;">' + (language === 'en' ? 'Sign' : 'राशि') + ': ' + rashiNumber + ' - ' + rName + '</span><br/>' +
          '<hr style="border: none; border-top: 1px solid var(--b2); margin: 6px 0;"/>' +
          '<span style="font-size: 11px; font-style: italic;">' + props + '</span><br/>' +
          '<hr style="border: none; border-top: 1px solid var(--b2); margin: 6px 0;"/>' +
          '<span style="font-size: 12px; font-weight: 600;">' + (language === 'en' ? 'Planets' : 'ग्रह') + ': ' + occupants + '</span>';

        this.tooltip.style.opacity = 1;
        // Near the click, but kept inside the chart area so it is never cut off at an edge.
        const rect = this.container.getBoundingClientRect();
        const w = this.tooltip.offsetWidth;
        const tipH = this.tooltip.offsetHeight;
        const left = Math.min(Math.max(8, e.clientX - rect.left - 50), Math.max(8, rect.width - w - 8));
        const top = Math.min(Math.max(8, e.clientY - rect.top - 80), Math.max(8, rect.height - tipH - 8));
        this.tooltip.style.left = left + 'px';
        this.tooltip.style.top = top + 'px';
      });

      // Append polygon at the END to ensure it overlays everything except maybe tooltip (but it's in SVG)
      this.svg.appendChild(poly);
    }
  }

  drawLine(x1, y1, x2, y2) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('class', 'kundali-line');
    this.svg.appendChild(line);
    return line;
  }
}
