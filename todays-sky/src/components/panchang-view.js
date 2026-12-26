import { calculatePanchang } from '../engine/panchang-calculator.js';
import { computeTransitCalendar } from '../engine/transit-intelligence.js';
export class PanchangView {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.currentData = null;
    this.language = 'en';
  }

  update(date, location, language) {
    this.language = language;
    this.container.innerHTML = `
      <div class="panchang-loading">
        <div class="panchang-loading-moon">🌔</div>
        <div>Calculating Cosmic State...</div>
      </div>
    `;

    setTimeout(() => {
      this.currentData = calculatePanchang(date, location.lat, location.lng);
      this.render();
    }, 50);
  }

  formatTime(dateObj) {
    if (!dateObj) return '--:--';
    return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  formatRange(range) {
    if (!range) return '--:--';
    return `${this.formatTime(range.start)} - ${this.formatTime(range.end)}`;
  }

  formatDuration(start, end) {
    if (!start || !end) return '--';
    const totalMinutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString(this.language === 'en' ? 'en-US' : 'hi-IN', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
  }

  getMoonPhaseIcon(phaseIndex) {
    if (phaseIndex < 45) return '🌑';
    if (phaseIndex < 90) return '🌒';
    if (phaseIndex < 135) return '🌓';
    if (phaseIndex < 180) return '🌔';
    if (phaseIndex < 225) return '🌕';
    if (phaseIndex < 270) return '🌖';
    if (phaseIndex < 315) return '🌗';
    return '🌘';
  }

  render() {
    if (!this.currentData) return;
    const p = this.currentData;
    const isIndic = this.language !== 'en';

    const tithiName = isIndic ? p.tithi.nameHI : p.tithi.nameEN;
    const pakshaName = isIndic ? p.tithi.pakshaHI : p.tithi.pakshaEN;
    const phaseName = isIndic ? p.moonPhase.phaseNameHI : p.moonPhase.phaseNameEN;
    const dayLength = this.formatDuration(p.sunrise, p.sunset);
    const nightLength = p.sunset && p.sunrise ? this.formatDuration(p.sunset, new Date(p.sunrise.getTime() + 24 * 60 * 60 * 1000)) : '--';
    const tithiProgress = Math.round((p.tithi.progress || 0) * 100);
    const isToday = p.date === new Date().toISOString().split('T')[0];
    const goodChoghadiya = (p.choghadiya?.day || []).filter(c => ['best', 'good'].includes(c.quality)).slice(0, 3);
    const currentHora = [...(p.hora?.day || []), ...(p.hora?.night || [])].find(h => h.start <= new Date() && h.end >= new Date());
    const moonRashi = isIndic ? p.moonRashi.rashiHI : p.moonRashi.rashiEN;
    const sunRashi = isIndic ? p.sunRashi.rashiHI : p.sunRashi.rashiEN;
    const cal = p.hinduCalendar || {};

    const formatCount = (endTime) => {
      const now = new Date();
      if (!endTime) return '--';
      const diffMs = endTime.getTime() - now.getTime();
      if (diffMs < 0) return isIndic ? 'समाप्त' : 'Passed';
      const totalMin = Math.floor(diffMs / 60000);
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return `<span style="color: var(--accent); font-weight: 700; font-variant-numeric: tabular-nums;">${h}h ${String(m).padStart(2,'0')}m</span>`;
    };

    const pillarFooter = (endTime) => `
      <div class="hud-pillar-footer" style="flex-direction: column; align-items: flex-start; gap: 6px;">
        <div style="display: flex; justify-content: space-between; width: 100%;">
          <span class="hud-time-label">${isIndic ? 'समाप्त:' : 'Ends at'}</span>
          <span class="hud-time-val">${this.formatTime(endTime)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; width: 100%; border-top: 1px dashed var(--b1); padding-top: 6px;">
          <span class="hud-time-label" style="opacity: 0.7;">${isIndic ? 'शेष समय:' : 'Changes in'}</span>
          ${formatCount(endTime)}
        </div>
      </div>
    `;

    const html = `
      <div class="inkarmiq-hud">
        
        <!-- Primary Cosmic State -->
        <div class="hud-hero-card">
          <div class="hud-moon-display">
            <div class="hud-moon-icon glow-pulse">${this.getMoonPhaseIcon(p.moonPhase.elongation)}</div>
            <div class="hud-moon-details">
              <h2 class="hud-phase-title">${phaseName}</h2>
              <span class="hud-illumination">${p.moonPhase.percentage}% ${isIndic ? 'प्रकाशित' : 'Illumination'}</span>
            </div>
          </div>
          
          <div class="hud-hero-meta">
            <div class="hud-date-row">
              <span class="hud-date-text">${this.formatDate(p.date)}</span>
              <button class="hud-reset-today js-reset-today">${isIndic ? 'आज' : 'Today'}</button>
              <span class="hud-location-text">${isToday ? (isIndic ? 'आज का पंचांग' : "Today's Panchang") : (isIndic ? 'चुनी हुई तिथि' : 'Chosen Date')} · ${p.location.lat.toFixed(2)}°, ${p.location.lng.toFixed(2)}°</span>
            </div>
            
            <div class="hud-tithi-badge ${p.tithi.paksha}">
              <span class="hud-tithi-title">${tithiName}</span>
              <span class="hud-paksha-label">${pakshaName}</span>
            </div>

            <div class="hud-tithi-insight">
              <div>
                <span>${isIndic ? 'तिथि प्रगति' : 'Tithi progress'}</span>
                <strong>${tithiProgress}%</strong>
              </div>
              <div class="hud-progress-track"><span style="width:${tithiProgress}%"></span></div>
              <p>${isIndic ? 'तिथि सूर्य-चन्द्र दूरी के प्रत्येक 12° पर बदलती है।' : 'Tithi changes every 12° of Moon-Sun separation.'}</p>
            </div>
          </div>
        </div>

        <!-- 4 Pillars of Panchang Bento Grid -->
        <div class="hud-pillars-grid">
          
          <!-- Nakshatra -->
          <div class="hud-pillar-card hud-accent-cyan">
            <div class="hud-pillar-header">
              <span class="hud-label">${isIndic ? 'नक्षत्र' : 'Moon’s star'} <span class="hud-term">${isIndic ? '' : 'Nakshatra'}</span></span>
            </div>
            <div class="hud-pillar-body">
              <h3 class="hud-value">${isIndic ? p.nakshatra.nameHI : p.nakshatra.nameEN}</h3>
              <p class="hud-sub-value">${isIndic ? 'पद' : 'Pada'} ${p.nakshatra.pada}</p>
            </div>
            ${pillarFooter(p.nakshatra.endTime)}
          </div>

          <!-- Tithi -->
          <div class="hud-pillar-card hud-accent-gold">
            <div class="hud-pillar-header">
              <span class="hud-label">${isIndic ? 'तिथि' : 'Lunar day'} <span class="hud-term">${isIndic ? '' : 'Tithi'}</span></span>
            </div>
            <div class="hud-pillar-body">
              <h3 class="hud-value">${tithiName}</h3>
              <p class="hud-sub-value">${pakshaName}</p>
            </div>
            ${pillarFooter(p.tithi.endTime)}
          </div>

          <!-- Yoga -->
          <div class="hud-pillar-card hud-accent-purple">
            <div class="hud-pillar-header">
              <span class="hud-label">${isIndic ? 'योग' : 'Sun–Moon union'} <span class="hud-term">${isIndic ? '' : 'Yoga'}</span></span>
            </div>
            <div class="hud-pillar-body">
              <h3 class="hud-value">${isIndic ? p.yoga.nameHI : p.yoga.nameEN}</h3>
            </div>
            ${pillarFooter(p.yoga.endTime)}
          </div>

          <!-- Karana -->
          <div class="hud-pillar-card hud-accent-orange">
            <div class="hud-pillar-header">
              <span class="hud-label">${isIndic ? 'करण' : 'Half lunar day'} <span class="hud-term">${isIndic ? '' : 'Karana'}</span></span>
            </div>
            <div class="hud-pillar-body">
              <h3 class="hud-value">${isIndic ? p.karana.nameHI : p.karana.nameEN}</h3>
            </div>
            ${pillarFooter(p.karana.endTime)}
          </div>

        </div>

        <!-- High Signal Muhurat Strip -->
        <div class="hud-muhurat-grid">
          <div class="hud-muhurat-card is-good">
            <span>${isIndic ? 'अभिजीत मुहूर्त' : 'Best time today · Abhijit'}</span>
            <strong>${this.formatRange(p.abhijitMuhurat)}</strong>
          </div>
          <div class="hud-muhurat-card is-caution">
            <span>${isIndic ? 'राहु काल' : 'Avoid new starts · Rahu Kala'}</span>
            <strong>${this.formatRange(p.rahuKala)}</strong>
          </div>
          <div class="hud-muhurat-card is-caution">
            <span>${isIndic ? 'यमगण्ड' : 'Avoid · Yamaganda'}</span>
            <strong>${this.formatRange(p.yamaganda)}</strong>
          </div>
          <div class="hud-muhurat-card">
            <span>${isIndic ? 'गुलिक काल' : 'Mixed · Gulika Kala'}</span>
            <strong>${this.formatRange(p.gulikaKala)}</strong>
          </div>
        </div>

        <!-- Sun & Moon Timeline Strip -->
        <div class="hud-sm-strip">
          <div class="hud-sm-item">
            <div class="hud-sm-data">
              <span class="hud-sm-lbl">${isIndic ? 'सूर्योदय' : 'Sunrise'}</span>
              <span class="hud-sm-time">${this.formatTime(p.sunrise)}</span>
            </div>
          </div>
          <div class="hud-sm-item">
            <div class="hud-sm-data">
              <span class="hud-sm-lbl">${isIndic ? 'सूर्यास्त' : 'Sunset'}</span>
              <span class="hud-sm-time">${this.formatTime(p.sunset)}</span>
            </div>
          </div>
          <div class="hud-sm-divider"></div>
          <div class="hud-sm-item">
            <div class="hud-sm-data">
              <span class="hud-sm-lbl">${isIndic ? 'चन्द्रोदय' : 'Moonrise'}</span>
              <span class="hud-sm-time">${this.formatTime(p.moonrise)}</span>
            </div>
          </div>
          <div class="hud-sm-item">
            <div class="hud-sm-data">
              <span class="hud-sm-lbl">${isIndic ? 'चन्द्रास्त' : 'Moonset'}</span>
              <span class="hud-sm-time">${this.formatTime(p.moonset)}</span>
            </div>
          </div>
        </div>

        <div class="hud-context-grid">
          <div class="hud-context-card">
            <span>${isIndic ? 'चन्द्र राशि' : 'Moon Rashi'}</span>
            <strong>${moonRashi}</strong>
            <small>${p.moonRashi.degree}</small>
          </div>
          <div class="hud-context-card">
            <span>${isIndic ? 'सूर्य राशि' : 'Sun Rashi'}</span>
            <strong>${sunRashi}</strong>
            <small>${p.sunRashi.degree}</small>
          </div>
          <div class="hud-context-card">
            <span>${isIndic ? 'दिन / रात' : 'Day / Night'}</span>
            <strong>${dayLength}</strong>
            <small>${nightLength}</small>
          </div>
          <div class="hud-context-card">
            <span>${isIndic ? 'होरा' : 'Current Hora'}</span>
            <strong>${currentHora ? (isIndic ? currentHora.lordHI : currentHora.lordEN) : '--'}</strong>
            <small>${currentHora ? this.formatRange(currentHora) : ''}</small>
          </div>
        </div>

        <div class="hud-good-windows">
          <span>${isIndic ? 'आज के उपयोगी चौघड़िया' : 'Useful Choghadiya'}</span>
          <div>
            ${goodChoghadiya.map(c => `<strong>${isIndic ? c.nameHI : c.nameEN}</strong><small>${this.formatRange(c)}</small>`).join('')}
          </div>
        </div>

        <!-- Details Footer -->
        <div class="hud-footer-details">
          <div class="hud-detail-pill">
            <span class="hud-detail-lbl">${isIndic ? 'संवत' : 'Samvat'}</span>
            <span class="hud-detail-val">VS ${cal.vikramSamvat} · Śaka ${cal.shakaSamvat}</span>
          </div>
          <div class="hud-detail-pill">
            <span class="hud-detail-lbl">${isIndic ? 'मास' : 'Maas'}</span>
            <span class="hud-detail-val">${isIndic ? cal.monthHI : cal.monthEN}</span>
          </div>
          <div class="hud-detail-pill">
            <span class="hud-detail-lbl">${isIndic ? 'ऋतु' : 'Ritu'}</span>
            <span class="hud-detail-val">${isIndic ? cal.rituHI : cal.rituEN}</span>
          </div>
          <div class="hud-detail-pill">
            <span class="hud-detail-lbl">${isIndic ? 'दिशा शूल' : 'Disha Shool'}</span>
            <span class="hud-detail-val">${isIndic ? p.dishaShool.directionHI : p.dishaShool.directionEN} · ${isIndic ? p.dishaShool.remedyHI : p.dishaShool.remedyEN}</span>
          </div>
        </div>
        
        <!-- Transit Calendar (Rendered async) -->
        <div id="panchang-transit-calendar" class="transit-calendar-container" style="margin-top: 16px;">
          <div style="opacity: 0.6; font-size: 13px; text-align: center; padding: 20px;">
             ${isIndic ? 'गोचर कैलेंडर लोड हो रहा है...' : 'Loading Transit Calendar...'}
          </div>
        </div>

      </div>
    `;

    this.container.innerHTML = html;
    
    // Async load transit calendar to avoid blocking UI
    setTimeout(() => {
      this.renderTransitCalendar(p.date, p.location);
    }, 100);
  }
  
  renderTransitCalendar(dateStr, location) {
    const container = document.getElementById('panchang-transit-calendar');
    if (!container) return;
    
    const date = new Date(dateStr);
    const isIndic = this.language !== 'en';
    
    // Call the intelligence engine
    const calendarData = computeTransitCalendar(date, location.lat, location.lng);
    
    if (calendarData.events.length === 0) {
      container.innerHTML = `<div class="hud-transit-calendar-card" style="text-align: center; color: var(--t3);">${isIndic ? 'इस माह कोई प्रमुख गोचर नहीं' : 'No major transits this month'}</div>`;
      return;
    }
    
    const monthName = date.toLocaleDateString(isIndic ? 'hi-IN' : 'en-US', { month: 'long', year: 'numeric' });
    
    let eventsHtml = '';
    
    // Group events by day
    const grouped = {};
    calendarData.events.forEach(e => {
      if (!grouped[e.day]) grouped[e.day] = [];
      grouped[e.day].push(e);
    });
    
    Object.keys(grouped).sort((a,b) => a-b).forEach(day => {
      const firstEvent = grouped[day][0];
      const weekdayStr = firstEvent.date.toLocaleDateString(isIndic ? 'hi-IN' : 'en-US', { weekday: 'short' });
      
      let dayEventsHtml = '';
      grouped[day].forEach(e => {
        let typeColor = 'var(--text)';
        if (e.type === 'sign_change') typeColor = 'var(--accent)';
        if (e.type.includes('retrograde')) typeColor = '#ff6b6b';
        if (e.type.includes('combust')) typeColor = '#ffa94d';
        
        dayEventsHtml += `
          <div class="hud-transit-event-row">
            <span style="color: ${typeColor}; font-size: 14px;">${e.icon}</span>
            <span style="font-weight: 600; color: var(--t1);">${isIndic ? e.planetHI : e.planet}</span>
            <span style="opacity: 0.9; font-size: 11px; color: var(--t2); margin-left: auto;">${isIndic ? e.detailHI : e.detail}</span>
          </div>
        `;
      });

      eventsHtml += `
        <div class="hud-transit-day-cell">
          <div class="hud-transit-day-header">
            <span class="hud-transit-day-number">${day}</span>
            <span class="hud-transit-day-weekday">${weekdayStr}</span>
          </div>
          <div class="hud-transit-day-events">
            ${dayEventsHtml}
          </div>
        </div>
      `;
    });
    
    container.innerHTML = `
      <style>
        .hud-transit-calendar-card {
          background: var(--surface-translucent);
          border: 1px solid var(--b1);
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          margin-top: 24px;
          margin-bottom: 24px;
          width: 100%;
          box-sizing: border-box;
        }
        .hud-transit-calendar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--b2);
          padding-bottom: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
          gap: 8px;
        }
        .hud-transit-calendar-title {
          font-family: var(--font-cinzel);
          font-size: 18px;
          font-weight: 700;
          color: var(--gold);
          margin: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .hud-transit-calendar-month {
          font-size: 13px;
          font-weight: 700;
          color: var(--t2);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .hud-transit-calendar-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 16px;
          width: 100%;
        }
        @media (max-width: 600px) {
          .hud-transit-calendar-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
        }
        .hud-transit-day-cell {
          background: var(--s2);
          border: 1px solid var(--b1);
          border-radius: 12px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .hud-transit-day-cell:hover {
          transform: translateY(-2px);
          border-color: var(--gold);
          background: var(--s1);
          box-shadow: var(--shadow-glow);
        }
        .hud-transit-day-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          border-bottom: 1px dashed var(--b1);
          padding-bottom: 6px;
        }
        .hud-transit-day-number {
          font-family: var(--font-cinzel);
          font-size: 22px;
          font-weight: 700;
          color: var(--gold);
          line-height: 1;
        }
        .hud-transit-day-weekday {
          font-size: 11px;
          font-weight: 600;
          color: var(--t3);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .hud-transit-day-events {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .hud-transit-event-row {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--s1);
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 12px;
          color: var(--t1);
          border: 1px solid var(--b1);
        }
      </style>
      <div class="hud-transit-calendar-card">
        <div class="hud-transit-calendar-header">
          <h3 class="hud-transit-calendar-title">
            ${isIndic ? 'गोचर कैलेंडर' : 'This month in the sky'}
          </h3>
          <span class="hud-transit-calendar-month">${monthName}</span>
        </div>
        <div class="hud-transit-calendar-grid">
          ${eventsHtml}
        </div>
      </div>
    `;
  }
}
