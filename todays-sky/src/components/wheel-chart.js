// Premium Animated Celestial Wheel Chart Component (With Dual Language Support)

import { PLANETS, RASHIS, NAKSHATRAS } from '../engine/constants.js';
import { createZoom } from './celestial-wheel/zoom.js';

const LANG_SUFFIX = {
  en: 'EN',
  hi: 'HI',
  ta: 'TA',
  te: 'TE',
  kn: 'KN',
  bn: 'BN',
  pa: 'PA',
  mr: 'MR',
  gu: 'GU'
};

function localizedName(obj, language, fallback = '') {
  const suffix = LANG_SUFFIX[language] || 'EN';
  return obj?.[`name${suffix}`] || obj?.nameHI || obj?.nameEN || fallback;
}

function localizedPlanet(planetId, language) {
  const planet = PLANETS.find(p => p.id === planetId);
  return localizedName(planet, language, planetId);
}

function localizedPlanetAbbrev(planetId, language, fallback = '') {
  const planet = PLANETS.find(p => p.id === planetId);
  const suffix = LANG_SUFFIX[language] || 'EN';
  return planet?.[`abbrev${suffix}`] || planet?.abbrevHI || planet?.abbrevEN || fallback;
}

export class WheelChart {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.width = 500;
    this.height = 500;
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;
    
    // Radii of concentric rings
    this.rOuter = 240;
    this.rNak = 210;
    this.rRashi = 180;
    this.rInner = 145;

    this.selectedPlanetId = null;
    this.currentPlanetsData = null;
    this.currentLanguage = 'en';

    this.init();
  }

  init() {
    this.container.innerHTML = `
      <div class="borderless-chart-container" style="position: relative; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
        <div id="wheel-title" style="display: none;"></div>
        <div id="wheel-subtitle" style="display: none;"></div>
        <div class="wheel-canvas-container" style="display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; width: 100%; background: transparent; padding: 0;">
          <svg id="wheel-svg" width="100%" height="100%" viewBox="0 0 500 500" style="max-width: 520px; max-height: 520px; overflow: visible; cursor: grab; display: block; touch-action: none; user-select: none; -webkit-user-select: none;">
            <g id="zoom-group" style="transform-origin: 250px 250px;"></g>
          </svg>
           <div id="wheel-tooltip" class="wheel-tooltip"></div>
        </div>
      </div>
    `;

    // Inject Controls into the floating panel
    const floatingPanel = document.getElementById('floating-controls-panel');
    if (floatingPanel) {
      floatingPanel.innerHTML = `
        <div class="floating-controls-wrapper">
          <!-- Zoom Controls -->
          <div style="display: flex; gap: 6px; background: var(--s1); padding: 4px; border-radius: 12px; border: 1px solid var(--b1); box-shadow: var(--shadow-glow); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); pointer-events: auto;">
            <button id="zoom-in" class="btn-secondary zoom-btn" style="padding: 4px 8px; font-size: 16px; min-width: 32px; border-radius: 8px; background: transparent; border: none; color: var(--t1); cursor: pointer; font-weight: bold;">+</button>
            <div style="width: 1px; background: var(--b1); margin: 4px 0;"></div>
            <button id="zoom-out" class="btn-secondary zoom-btn" style="padding: 4px 8px; font-size: 16px; min-width: 32px; border-radius: 8px; background: transparent; border: none; color: var(--t1); cursor: pointer; font-weight: bold;">−</button>
            <div style="width: 1px; background: var(--b1); margin: 4px 0;"></div>
            <button id="zoom-reset" class="btn-secondary zoom-btn" style="padding: 4px 10px; font-size: 11px; border-radius: 8px; background: transparent; border: none; color: var(--t1); cursor: pointer; font-weight: 600;">Reset</button>
          </div>
          <div id="zoom-level" class="zoom-level-readout" style="font-size: 11px; color: var(--t3); font-weight: bold; white-space: nowrap;">100%</div>
          
          <!-- Naadimansha Toggle -->
          <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; color: var(--t1); background: var(--s1); padding: 6px 10px; border-radius: 10px; cursor: pointer; border: 1px solid var(--b1); box-shadow: var(--shadow-sm); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); white-space: nowrap; pointer-events: auto;">
            <input type="checkbox" id="toggle-naadi" style="accent-color: var(--accent); width: 14px; height: 14px; cursor: pointer;" />
            Naadimansha (3.33°)
          </label>
        </div>
      `;
    }

    // Inject Styles (once per page: switching wheels re-mounts this one)
    const style = document.getElementById('classic-wheel-styles') ?? document.createElement('style');
    style.id = 'classic-wheel-styles';
    style.innerHTML = `@layer reset, tokens, base, legacy, components, pages, utilities;
      @layer legacy {
      .wheel-canvas-container {
        padding: 1rem;
        background-color: var(--bg-secondary);
      }
      .wheel-tooltip {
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
        box-shadow: 0 10px 30px rgba(0,0,0,0.15);
        border: 1px solid var(--b1);
        backdrop-filter: blur(10px);
      }
      .planet-node {
        cursor: pointer;
        transition: transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }
      .planet-node:hover {
        filter: drop-shadow(0 0 8px var(--gold));
      }
      #wheel-svg {
        overflow: visible;
        width: 100%;
        height: auto;
        text-rendering: geometricPrecision;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      .wheel-glass {
        fill: var(--s2);
        stroke: var(--b1);
        stroke-width: 1;
        backdrop-filter: blur(10px);
      }
      .ring-line {
        stroke: var(--t1);
        stroke-width: 1;
        opacity: 0.25;
        fill: none;
      }
      .radial-line {
        stroke: var(--t1);
        stroke-width: 1.5;
        opacity: 0.6;
      }
      .nak-radial-line {
        stroke: var(--t2);
        stroke-width: 1;
        opacity: 0.5;
        stroke-dasharray: 4 4;
      }
      .pada-radial-line {
        stroke: var(--t3);
        stroke-width: 0.75;
        opacity: 0.3;
        stroke-dasharray: 1 3;
      }
      @keyframes laser-pulse {
        0% { opacity: 0.8; }
        100% { opacity: 1; }
      }
      .floating-controls-wrapper {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        width: 100%;
        justify-content: flex-end;
        pointer-events: none;
      }
      @media (max-width: 768px) {
        .floating-controls-wrapper {
          justify-content: center !important;
          gap: 6px !important;
        }
      }
    }
`;
    document.head.appendChild(style);

    this.svg = document.getElementById('wheel-svg');
    this.zoomGroup = document.getElementById('zoom-group');
    this.tooltip = document.getElementById('wheel-tooltip');

    // Zoom and pan: the same code as the Celestial wheel (celestial-wheel/zoom.js), with this wheel's viewBox.
    this.zoom = createZoom({
      svg: this.svg,
      group: this.zoomGroup,
      view: { min: 0, size: 500 },
      defaultScale: window.matchMedia('(max-width: 768px)').matches ? 1 : 1.36,
      minFactor: 0.1,
      maxFactor: 15,
      onChange: () => this.afterZoom(),
    });

    // Cinematic load: hold 150%, then ease back to 100%. Any zoom or drag before it ends takes over at once.
    this.zoom.state.scale = this.zoom.state.defaultScale * 1.5;
    this.zoom.apply();
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (!this.zoomGroup) return;
        this.zoomGroup.style.transition = 'transform 2.4s cubic-bezier(0.16, 1, 0.3, 1)';
        this.zoom.state.scale = this.zoom.state.defaultScale;
        this.zoom.apply();
        setTimeout(() => {
          if (this.zoomGroup) this.zoomGroup.style.transition = '';
        }, 2400);
      }, 520);
    });
    this.showNaadi = false;
    const naadiToggle = document.getElementById('toggle-naadi');
    naadiToggle.addEventListener('change', (e) => {
      this.showNaadi = e.target.checked;
      if (this.currentPlanetsData) this.update(this.currentPlanetsData, this.currentLanguage);
    });

    // (Planet Picker listener removed)
  }

  /** Current zoom scale (absolute, not relative to 100%). */
  get scale() {
    return this.zoom?.state.scale ?? 1;
  }

  // After every zoom or pan: the subtitle fades out once zoomed, and Naadimansha ticks show on deep zoom.
  afterZoom() {
    const subtitle = document.getElementById('wheel-subtitle');
    if (subtitle) {
      subtitle.style.transition = 'opacity 0.3s ease';
      if (this.scale > 1.05 || this.selectedPlanetId) {
        subtitle.style.opacity = '0';
        subtitle.style.pointerEvents = 'none';
      } else {
        subtitle.style.opacity = '1';
        subtitle.style.pointerEvents = 'auto';
      }
    }

    const naadiTicks = document.getElementById('naadi-ticks');
    if (naadiTicks) {
      naadiTicks.style.display = (this.scale > 10 || this.showNaadi) ? 'block' : 'none';
    }
  }

  spinOnLoad() {
    if (this.isSpinning) return;
    this.isSpinning = true;
    
    const startTime = performance.now();
    const duration = 2500; // 2.5 seconds
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      if (elapsed < duration) {
        // easeOutQuart
        const t = elapsed / duration;
        const ease = 1 - Math.pow(1 - t, 4);
        this.zoom.state.rotation = -1080 * (1 - ease); // spins 3 times
        this.zoom.apply();
        requestAnimationFrame(animate);
      } else {
        this.zoom.state.rotation = 0;
        this.zoom.apply();
        this.isSpinning = false;
      }
    };
    requestAnimationFrame(animate);
  }

  polarToCartesian(centerX, centerY, radius, angleInDegrees) {
    const shiftedAngle = angleInDegrees + 90;
    const angleInRadians = (shiftedAngle * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY - radius * Math.sin(angleInRadians)
    };
  }

  update(planetsData, language = 'en') {
    this.currentPlanetsData = planetsData;
    this.currentLanguage = language;
    this.zoomGroup.innerHTML = '';
    
    // Update Title Language
    document.getElementById('wheel-title').textContent = language === 'en' ? '🪐 Sidereal Transit Wheel' : '🪐 नक्षत्र-राशि चक्र (गोचर)';
    
    // Update Subtitle Language and Visibility
    const subtitle = document.getElementById('wheel-subtitle');
    if (subtitle) {
      subtitle.style.transition = 'opacity 0.3s ease';
      if (this.selectedPlanetId || this.scale > 1.05) {
        subtitle.style.opacity = '0';
        subtitle.style.pointerEvents = 'none';
      } else {
        subtitle.style.opacity = '1';
        subtitle.style.pointerEvents = 'auto';
        subtitle.textContent = language === 'en' 
          ? '(Click a planet to select and trace its path for an intuitive experience)' 
          : '(अधिक सहज अनुभव और गोचर पथ देखने के लिए किसी ग्रह पर क्लिक करें)';
      }
    }

    // Draw Laser Highlight if a planet is selected
    if (this.selectedPlanetId) {
      const p = planetsData.find(pl => pl.id === this.selectedPlanetId);
      if (p) {
        const lon = p.rawLongitude;
        
        // Rashi segment: 30° wide (e.g. index * 30 to (index + 1) * 30)
        const rashiIndex = Math.floor(lon / 30);
        const rashiStart = rashiIndex * 30;
        const rashiEnd = rashiStart + 30;
        this.drawLaserWedge(0, this.rInner, rashiStart, rashiEnd, p.color);
        
        // Nakshatra segment: 13.3333° wide
        const nakIndex = Math.floor(lon / 13.333333);
        const nakStart = nakIndex * 13.333333;
        const nakEnd = nakStart + 13.333333;
        this.drawLaserWedge(this.rInner, this.rRashi, nakStart, nakEnd, p.color);
        
        // Pada segment: 3.3333° wide
        const padaIndex = Math.floor(lon / 3.333333);
        const padaStart = padaIndex * 3.333333;
        const padaEnd = padaStart + 3.333333;
        this.drawLaserWedge(this.rRashi, this.rOuter, padaStart, padaEnd, p.color);
      }
    }

    // 1. Draw Background Concentric Rings
    this.drawRing(this.rOuter);
    this.drawRing(this.rNak);
    this.drawRing(this.rRashi);
    this.drawRing(this.rInner);

    // 2. Draw 12 Rashi Segments (30° each) with lines passing to the center
    for (let i = 0; i < 12; i++) {
      const angle = i * 30;
      const pCenter = { x: this.centerX, y: this.centerY };
      const pOuter = this.polarToCartesian(this.centerX, this.centerY, this.rOuter, angle);
      
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.style.cursor = 'pointer';

      // Invisible Wedge for Hover Area
      const p2Outer = this.polarToCartesian(this.centerX, this.centerY, this.rOuter, angle + 30);
      const wedge = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      wedge.setAttribute('d', `M ${this.centerX} ${this.centerY} L ${pOuter.x} ${pOuter.y} A ${this.rOuter} ${this.rOuter} 0 0 0 ${p2Outer.x} ${p2Outer.y} Z`);
      wedge.setAttribute('fill', 'transparent');
      g.appendChild(wedge);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', pCenter.x);
      line.setAttribute('y1', pCenter.y);
      line.setAttribute('x2', pOuter.x);
      line.setAttribute('y2', pOuter.y);
      line.setAttribute('class', 'radial-line');
      this.zoomGroup.appendChild(line);

      // Label angles
      const labelAngle = angle + 15;
      
      // Rashi Name in Middle Ring (between rRashi and rNak: 180 to 210)
      const labelPosText = this.polarToCartesian(this.centerX, this.centerY, (this.rRashi + this.rNak) / 2, labelAngle);
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', labelPosText.x);
      text.setAttribute('y', labelPosText.y + 3);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size', '10.5px');
      text.setAttribute('font-weight', '800');
      text.style.letterSpacing = '0.02em';
      text.style.fill = 'var(--t1)';
      
      const rashiName = localizedName(RASHIS[i], language).substring(0, language === 'en' ? 3 : 6);
      text.textContent = rashiName;
      g.appendChild(text);

      // Rashi Number in Innermost Ring (between rInner and rRashi: 145 to 180)
      const labelPosNum = this.polarToCartesian(this.centerX, this.centerY, (this.rInner + this.rRashi) / 2, labelAngle);
      const numText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      numText.setAttribute('x', labelPosNum.x);
      numText.setAttribute('y', labelPosNum.y + 4.5);
      numText.setAttribute('text-anchor', 'middle');
      numText.setAttribute('font-size', '13px');
      numText.setAttribute('font-weight', '700');
      numText.style.fill = 'var(--t2)';
      numText.textContent = (i + 1).toString();
      g.appendChild(numText);

      // Rashi Hover Tooltip
      g.addEventListener('mouseenter', (e) => {
        this.tooltip.style.opacity = 1;
        this.tooltip.innerHTML = `
          <strong>${localizedName(RASHIS[i], language)} (${RASHIS[i].symbolGlyph})</strong><br/>
          Zodiac Sign Number: ${i + 1}<br/>
          Lord: ${RASHIS[i].lord}
        `;
        const rect = this.container.getBoundingClientRect();
        this.tooltip.style.left = `${e.clientX - rect.left + 15}px`;
        this.tooltip.style.top = `${e.clientY - rect.top - 40}px`;
      });
      g.addEventListener('mousemove', (e) => {
        const rect = this.container.getBoundingClientRect();
        this.tooltip.style.left = `${e.clientX - rect.left + 15}px`;
        this.tooltip.style.top = `${e.clientY - rect.top - 40}px`;
      });
      g.addEventListener('mouseleave', () => {
        this.tooltip.style.opacity = 0;
      });

      this.zoomGroup.appendChild(g);
    }

    // 2.5 Draw 1800 Naadimansha (Nadi) divisions (0.2° each) as a single optimized path
    const naadiGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    naadiGroup.id = 'naadi-ticks';
    naadiGroup.style.display = (this.scale > 15 || this.showNaadi) ? 'block' : 'none';
    
    let naadiPathD = '';
    for (let i = 0; i < 1800; i++) {
      // Don't overlap with Pada or Rashi lines
      if (i % (1800 / 108) === 0) continue; 
      
      const angle = i * 0.2; // 360 / 1800
      const p1 = this.polarToCartesian(this.centerX, this.centerY, this.rOuter - 2, angle);
      const p2 = this.polarToCartesian(this.centerX, this.centerY, this.rOuter, angle);
      naadiPathD += `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} `;
    }
    const naadiPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    naadiPath.setAttribute('d', naadiPathD);
    naadiPath.setAttribute('stroke', 'var(--t3)');
    naadiPath.setAttribute('stroke-width', '0.15'); // Ultra thin for zoom
    naadiPath.setAttribute('opacity', '0.8');
    naadiGroup.appendChild(naadiPath);
    this.zoomGroup.appendChild(naadiGroup);

    // 3. Draw 27 Nakshatras (13.3333° each)
    for (let i = 0; i < 27; i++) {
      const angle = i * (360 / 27);
      const p1 = this.polarToCartesian(this.centerX, this.centerY, this.rNak, angle);
      const p2 = this.polarToCartesian(this.centerX, this.centerY, this.rOuter, angle);
      
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', p1.x);
      line.setAttribute('y1', p1.y);
      line.setAttribute('x2', p2.x);
      line.setAttribute('y2', p2.y);
      line.setAttribute('class', 'nak-radial-line');
      this.zoomGroup.appendChild(line);

      // Draw 4 Padas (3 subdivision lines) inside each Nakshatra
      for (let j = 0; j < 4; j++) {
        // Only draw inner subdivision lines for j=1,2,3
        if (j > 0) {
          const padaLineAngle = angle + j * (360 / 108); // 3.3333° per pada
          const pd1 = this.polarToCartesian(this.centerX, this.centerY, this.rInner, padaLineAngle);
          const pd2 = this.polarToCartesian(this.centerX, this.centerY, this.rOuter, padaLineAngle);
          const padaLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          padaLine.setAttribute('x1', pd1.x);
          padaLine.setAttribute('y1', pd1.y);
          padaLine.setAttribute('x2', pd2.x);
          padaLine.setAttribute('y2', pd2.y);
          padaLine.setAttribute('class', 'pada-radial-line');
          if (!this.showNaadi) padaLine.setAttribute('opacity', '0.3'); // Faint when toggle is off
          this.zoomGroup.appendChild(padaLine);
        }

        // Draw micro Navamsha (Naadimansha) text if toggle is on
        if (this.showNaadi) {
          const microAngle = angle + j * (360 / 108) + (360 / 216); // Center of this pada
          const globalPadaIndex = (i * 4) + j;
          const navamshaIndex = globalPadaIndex % 12; // 0=Aries, 1=Taurus...
          
          const labelPos = this.polarToCartesian(this.centerX, this.centerY, this.rOuter - 10, microAngle);
          const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          text.setAttribute('x', labelPos.x);
          text.setAttribute('y', labelPos.y + 1.5);
          text.setAttribute('text-anchor', 'middle');
          text.setAttribute('font-size', '3.5px');
          text.setAttribute('font-weight', '700');
          text.style.fill = 'var(--t2)';
          
          const rashiSym = RASHIS[navamshaIndex].symbolGlyph;
          text.textContent = rashiSym;
          this.zoomGroup.appendChild(text);
        }
      }

      // Draw Nakshatra labels in outer ring
      const labelAngle = angle + (360 / 54);
      const labelPos = this.polarToCartesian(this.centerX, this.centerY, (this.rNak + this.rOuter) / 2, labelAngle);
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', labelPos.x);
      text.setAttribute('y', labelPos.y + 2.5);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size', '6.5px');
      text.setAttribute('font-weight', '700');
      text.style.letterSpacing = '0.02em';
      text.style.fill = 'var(--t1)';
      
      const nakshatra = NAKSHATRAS[i];
      const lordPlanet = PLANETS.find(p => p.id === nakshatra.lord || p.nameEN === nakshatra.lord);
      const lordAbbrev = lordPlanet ? localizedPlanetAbbrev(lordPlanet.id, language) : '';
      const nakName = `${localizedName(nakshatra, language)} (${lordAbbrev})`;
      text.textContent = nakName;
      this.zoomGroup.appendChild(text);
    }

    // 4. Draw Planets as two-character abbreviation nodes
    planetsData.forEach(p => {
      if (p.id === 'Ascendant') return; // Skip ascendant on absolute circle wheel

      // Determine orbit distance to avoid exact overlaps
      const baseRadius = this.rInner - 32;
      const angle = p.rawLongitude;
      const pos = this.polarToCartesian(this.centerX, this.centerY, baseRadius, angle);

      // SVG group
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'planet-node');
      g.setAttribute('transform', `translate(${pos.x}, ${pos.y})`);

      // Determine theme-aware text contrast fill
      const isLightTheme = document.documentElement.getAttribute('data-theme') === 'light';
      let textFill = '#ffffff';
      if (!isLightTheme) {
        // Dark theme: Sun, Moon, Mercury, Jupiter, Venus have light color fills, so they need dark text
        if (['Sun', 'Moon', 'Mercury', 'Jupiter', 'Venus'].includes(p.id)) {
          textFill = '#0D1425';
        }
      } else {
        // Light theme: Moon, Venus have lighter colors
        if (['Moon', 'Venus'].includes(p.id)) {
          textFill = '#0D1425';
        }
      }

      // Circle representing planet
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      if (p.id === this.selectedPlanetId) {
        circle.setAttribute('r', '15');
        circle.setAttribute('stroke', 'var(--t1)');
        circle.setAttribute('stroke-width', '3');
        circle.setAttribute('fill', p.color);
        g.style.filter = `drop-shadow(0 0 14px ${p.color})`;
      } else {
        circle.setAttribute('r', '12');
        circle.setAttribute('fill', p.color);
        circle.setAttribute('stroke', 'var(--t1)');
        circle.setAttribute('stroke-width', '2.5'); // Made slightly thicker for stark borders
      }
      g.appendChild(circle);

      // Two-character planet abbreviation label (Su, Mo, Ma, etc.)
      const abbrev = localizedPlanetAbbrev(p.id, language, p.abbrevEN);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('y', '3.5');
      text.setAttribute('fill', textFill);
      text.setAttribute('font-size', '10.5px');
      text.setAttribute('font-weight', '900'); // Max boldness for stark sharpness
      text.setAttribute('font-family', 'var(--font)');
      text.style.letterSpacing = '-0.02em';
      
      // Inject sub-pixel vector outline to ensure absolute edge sharpness
      if (textFill === '#ffffff') {
        text.setAttribute('stroke', '#0D1425');
        text.setAttribute('stroke-width', '0.6px');
        text.setAttribute('paint-order', 'stroke fill');
      } else {
        text.setAttribute('stroke', '#ffffff');
        text.setAttribute('stroke-width', '0.4px');
        text.setAttribute('paint-order', 'stroke fill');
      }
      
      text.textContent = abbrev;
      g.appendChild(text);

      // Tooltip Helper
      const updateTooltip = () => {
        const padaLordPlanet = PLANETS.find(pl => pl.id === p.padaLord || pl.nameEN === p.padaLord);
        const padaLordName = padaLordPlanet ? localizedPlanet(padaLordPlanet.id, language) : p.padaLord;
        this.tooltip.innerHTML = `
          <strong>${localizedPlanet(p.id, language)}</strong> ${p.isRetrograde ? '(R)' : ''}<br/>
          Degree: ${p.degreeInRashi}<br/>
          Nakshatra: ${localizedName(NAKSHATRAS.find(n => n.nameEN === p.nakshatra), language, p.nakshatra)} (Pada ${p.pada} - ${p.padaRashiSymbol} ${padaLordName})<br/>
          Dignity: ${p.dignity}
        `;
      };

      // Tooltip Event Handlers (Support mobile tap & desktop hover)
      g.addEventListener('mouseenter', (e) => {
        if (this.selectedPlanetId === p.id) return; // Keep clicked tooltip active
        this.tooltip.style.opacity = 1;
        updateTooltip();
        const rect = this.container.getBoundingClientRect();
        this.tooltip.style.left = `${e.clientX - rect.left + 15}px`;
        this.tooltip.style.top = `${e.clientY - rect.top - 40}px`;
      });
      g.addEventListener('mousemove', (e) => {
        if (this.selectedPlanetId === p.id) return;
        const rect = this.container.getBoundingClientRect();
        this.tooltip.style.left = `${e.clientX - rect.left + 15}px`;
        this.tooltip.style.top = `${e.clientY - rect.top - 40}px`;
      });
      g.addEventListener('mouseleave', () => {
        if (this.selectedPlanetId === p.id) return;
        this.tooltip.style.opacity = 0;
      });

      g.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectedPlanetId = this.selectedPlanetId === p.id ? null : p.id;
        
        if (this.selectedPlanetId) {
          this.tooltip.style.opacity = 1;
          updateTooltip();
          const rect = this.container.getBoundingClientRect();
          this.tooltip.style.left = `${e.clientX - rect.left + 15}px`;
          this.tooltip.style.top = `${e.clientY - rect.top - 40}px`;
        } else {
          this.tooltip.style.opacity = 0;
        }
        
        this.update(this.currentPlanetsData, this.currentLanguage);
      });

      this.zoomGroup.appendChild(g);
    });
  }

  drawRing(radius) {
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    ring.setAttribute('cx', this.centerX);
    ring.setAttribute('cy', this.centerY);
    ring.setAttribute('r', radius);
    ring.setAttribute('class', 'ring-line');
    this.zoomGroup.appendChild(ring);
  }

  drawLaserWedge(rInner, rOuter, startAngle, endAngle, color) {
    const p1Inner = this.polarToCartesian(this.centerX, this.centerY, rInner, startAngle);
    const p1Outer = this.polarToCartesian(this.centerX, this.centerY, rOuter, startAngle);
    const p2Outer = this.polarToCartesian(this.centerX, this.centerY, rOuter, endAngle);
    const p2Inner = this.polarToCartesian(this.centerX, this.centerY, rInner, endAngle);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = '';
    if (rInner === 0) {
      d = `M ${this.centerX} ${this.centerY} L ${p1Outer.x} ${p1Outer.y} A ${rOuter} ${rOuter} 0 0 0 ${p2Outer.x} ${p2Outer.y} Z`;
    } else {
      d = `M ${p1Inner.x} ${p1Inner.y} L ${p1Outer.x} ${p1Outer.y} A ${rOuter} ${rOuter} 0 0 0 ${p2Outer.x} ${p2Outer.y} L ${p2Inner.x} ${p2Inner.y} A ${rInner} ${rInner} 0 0 1 ${p1Inner.x} ${p1Inner.y} Z`;
    }
    
    path.setAttribute('d', d);
    path.setAttribute('fill', color);
    path.setAttribute('fill-opacity', rInner === 0 ? '0.08' : '0.14');
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', rOuter - rInner <= 35 ? '2.4' : '2');
    path.setAttribute('stroke-linejoin', 'round');
    path.style.filter = `drop-shadow(0 0 10px ${color})`;
    path.style.animation = 'laser-pulse 1.5s ease-in-out infinite alternate';
    
    this.zoomGroup.appendChild(path);
  }
}
