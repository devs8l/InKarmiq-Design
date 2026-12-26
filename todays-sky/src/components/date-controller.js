// Gochara Navigator — Top Time Scrubber
// Elegant Apple-style design, clean layout.

export class DateController {
  constructor(containerId, onDateChangeCallback) {
    this.container = document.getElementById(containerId);
    this.onDateChange = onDateChangeCallback;
    this.currentDate = new Date();

    this.isPlaying = false;
    this.playSpeed = 1;
    this.playInterval = null;
    this.isExpanded = false;
    this.language = 'en';

    this.MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    this.MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    this.init();
  }

  init() {
    this.injectStyles();
    this.renderSkeleton();
    this.bind();
    this.sync();
  }


  injectStyles() {
    if (document.getElementById('gochara-css')) return;
    const s = document.createElement('style');
    s.id = 'gochara-css';
    s.textContent = `@layer reset, tokens, base, legacy, components, pages, utilities;
      @layer legacy {
      .gochara-nav {
        background: var(--surface-translucent);
        border: 1px solid var(--b1);
        border-radius: 16px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        box-shadow: var(--shadow-sm);
        transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        position: relative;
        z-index: 100;
        pointer-events: auto !important;
      }

      .gnav-row {
        display: flex;
        align-items: center;
        width: 100%;
      }

      .gnav-header-row {
        justify-content: space-between;
        gap: 12px;
        border-bottom: 1px solid rgba(255,255,255,0.05);
        padding-bottom: 10px;
        flex-wrap: nowrap;
      }

      .gnav-playback-row {
        justify-content: space-between;
        gap: 12px;
        flex-wrap: nowrap;
      }

      .gnav-jumps-row {
        display: flex;
        gap: 6px;
        width: 100%;
        justify-content: space-between;
      }
      
      .gnav-jump-btn {
        background: rgba(255, 255, 255, 0.03);
        color: var(--t2);
        border: 1px solid var(--b2);
        border-radius: 8px;
        padding: 6px 0;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        text-align: center;
        flex: 1;
        transition: all 0.2s ease;
      }
      
      .gnav-jump-btn:hover, .gnav-jump-btn:active {
        background: var(--s3);
        color: var(--gold);
        border-color: var(--gold-muted);
        transform: translateY(-1px);
      }

      .gnav-sliders-row {
        flex-direction: row;
        gap: 12px;
        margin-top: 2px;
      }

      /* Date Display & Picker */
      .gnav-date-group {
        display: flex;
        flex-direction: column;
        flex: 1;
      }

      .gnav-label {
        font-size: 9px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--gold);
        margin-bottom: 2px;
      }

      .gnav-date-display {
        font-family: var(--font-cinzel);
        font-size: 18px;
        font-weight: 700;
        color: var(--t1);
        letter-spacing: 0.02em;
        cursor: pointer;
        display: inline-block;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.2s ease;
      }
      
      .gnav-date-display:hover {
        color: var(--gold);
      }

      .gnav-calendar-trigger {
        display: none !important;
      }

      .gnav-date-input {
        display: none;
        font-family: inherit;
        font-size: 14px;
        font-weight: 600;
        color: var(--t1);
        background: var(--s2);
        border: 1px solid var(--b2);
        border-radius: 10px;
        padding: 8px 10px;
        outline: none;
      }

      .gnav-date-input:focus {
        border-color: var(--gold);
        box-shadow: 0 0 0 3px var(--gold-muted);
      }
      
      .gnav-date-input.open {
        display: block;
        max-width: 160px;
      }

      /* Playback Controls */
      .gnav-controls {
        display: flex;
        align-items: center;
        gap: 4px;
        justify-content: flex-start;
        flex-wrap: nowrap;
      }

      .gnav-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--t2);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.2s, color 0.2s, transform 0.1s;
      }
      
      .gnav-btn:hover {
        background: var(--s2);
        color: var(--t1);
      }
      
      .gnav-btn:active {
        background: var(--s3);
        transform: scale(0.93);
      }

      .gnav-btn-play {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--gold), #F3D7A0);
        color: #120F0B;
        border: 1px solid var(--gold);
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        margin: 0 4px;
      }
      
      .gnav-btn-play:hover {
        background: linear-gradient(135deg, #F6DEAA, var(--gold));
        transform: scale(1.05);
      }

      .gnav-btn-play.playing {
        background: linear-gradient(135deg, var(--gold), #FFDFA6);
        color: #120F0B;
        border-color: var(--gold);
        box-shadow: 0 0 16px rgba(var(--gold-rgb), 0.32);
      }

      /* Speed Selector */
      .gnav-speeds {
        display: flex;
        background: rgba(0,0,0,0.2);
        border-radius: 10px;
        padding: 3px;
        border: 1px solid var(--b1);
      }

      .gnav-speed input {
        position: absolute;
        opacity: 0;
        pointer-events: none;
      }
      
      .gnav-speed {
        border: none;
        background: transparent;
        color: var(--t2);
        font-size: 11px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .gnav-speed.on {
        background: var(--s2);
        color: var(--gold);
        box-shadow: var(--shadow-sm);
      }

      /* Sliders Area */
      .gnav-sliders {
        display: flex;
        align-items: center;
        gap: 16px;
        width: 100%;
        flex-wrap: nowrap;
      }

      .gnav-slider-group {
        display: flex;
        flex-direction: column;
        flex: 1;
        gap: 6px;
      }

      .gnav-slider-header {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 700;
        color: var(--t3);
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }

      .gnav-slider-val {
        color: var(--gold);
      }

      .gnav-range {
        -webkit-appearance: none;
        width: 100%;
        height: 3px;
        border-radius: 2px;
        background: rgba(255,255,255,0.16);
        outline: none;
      }

      [data-theme="light"] .gnav-range {
        background: #3B342B;
      }

      [data-theme="light"] .gnav-slider-header {
        color: #8E877D;
      }
      
      .gnav-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--gold);
        border: 2px solid var(--bg-surface);
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
        cursor: pointer;
        transition: transform 0.1s;
      }
      
      .gnav-range::-webkit-slider-thumb:hover {
        transform: scale(1.25);
      }

      /* Reset to Today Button */
      .gnav-today {
        background: transparent;
        border: none;
        color: var(--gold);
        padding: 0 0 2px 0;
        margin: 0;
        font-size: 9px;
        font-weight: 800;
        cursor: pointer;
        transition: opacity 0.2s ease, transform 0.2s ease;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        white-space: nowrap;
        display: flex;
        align-items: center;
        opacity: 0.8;
      }
      .gnav-today::before {
        content: '';
        width: 4px;
        height: 4px;
        display: inline-block;
        margin-right: 5px;
        border-radius: 50%;
        background: var(--gold);
        box-shadow: 0 0 6px var(--gold);
      }
      .gnav-today:hover {
        opacity: 1;
        transform: translateY(-1px);
      }

      .gnav-toggle-expand {
        display: none;
      }

      .mobile-visible-controls {
        display: none;
      }

      .gnav-mobile-speeds {
        display: none;
      }      /* Mobile 2026 June UX Trends - Spotify Style Mini Player */
      @media (max-width: 768px) {
        .gochara-nav {
          position: fixed;
          top: 64px !important;
          left: 8px !important;
          right: 8px !important;
          width: auto;
          min-height: auto !important;
          max-height: none !important;
          padding: 12px 14px !important;
          background: rgba(16, 24, 41, 0.96) !important;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.42);
          border: 1px solid rgba(255, 255, 255, 0.09);
          z-index: 920 !important;
          display: flex;
          flex-direction: column !important;
          justify-content: center;
          border-radius: 18px;
          gap: 12px !important;
          overflow: visible !important;
          pointer-events: auto !important;
          backdrop-filter: blur(18px) saturate(1.1);
          -webkit-backdrop-filter: blur(18px) saturate(1.1);
        }

        [data-theme="light"] .gochara-nav {
          background: rgba(255, 252, 244, 0.98) !important;
          border-color: rgba(134, 103, 59, 0.18) !important;
          box-shadow: 0 14px 36px rgba(75, 55, 24, 0.18) !important;
        }

        .gnav-row {
          width: 100% !important;
          margin: 0;
          padding: 0;
          border: none;
          justify-content: space-between;
          flex-wrap: nowrap !important;
        }

        .gnav-drawer {
          display: none;
        }
        
        .desktop-only, .mobile-hidden-controls {
          display: none !important;
        }
        
        .mobile-visible-controls {
          display: flex !important;
        }

        .gochara-nav.expanded .gnav-drawer {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid rgba(255,255,255,0.05);
        }

        .gnav-header-row {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          grid-row-gap: 12px !important;
          grid-column-gap: 8px !important;
          width: 100% !important;
          overflow: visible !important;
          border-bottom: none !important;
          padding: 4px !important;
        }

        .gnav-playback-row {
          display: flex;
          width: 100%;
          justify-content: space-between;
        }

        .gnav-date-group {
          grid-column: 1 / -1 !important;
          grid-row: 1 !important;
          display: flex !important;
          flex-direction: row !important;
          justify-content: space-between !important;
          align-items: center !important;
          width: 100% !important;
          background: rgba(255, 255, 255, 0.04) !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          padding: 8px 12px !important;
          border-radius: 12px !important;
          box-sizing: border-box !important;
        }

        [data-theme="light"] .gnav-date-group {
          background: rgba(28, 25, 23, 0.04) !important;
          border-color: rgba(28, 25, 23, 0.08) !important;
        }

        .gnav-date-display-wrapper {
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
        }

        .gnav-calendar-trigger {
          display: flex !important;
          background: transparent !important;
          border: none !important;
          color: var(--gold) !important;
          cursor: pointer !important;
          padding: 4px !important;
        }

        [data-theme="light"] .gnav-calendar-trigger {
          color: #865D1A !important;
        }

        .gnav-date-display {
          font-size: 15px !important;
          white-space: nowrap !important;
          margin-right: 0 !important;
          line-height: 1.2 !important;
          font-weight: 700 !important;
          overflow: visible !important;
          text-overflow: clip !important;
          max-width: none !important;
          width: auto !important;
          color: #F8F4EA !important;
          font-family: var(--font-cinzel) !important;
        }

        [data-theme="light"] .gnav-date-display {
          color: #1C1917 !important;
        }

        .gnav-label, .gnav-today {
          display: block;
        }

        .gnav-today {
          background: rgba(221, 184, 120, 0.1) !important;
          border: 1px solid rgba(221, 184, 120, 0.3) !important;
          color: var(--gold) !important;
          padding: 6px 12px !important;
          border-radius: 999px !important;
          font-size: 10px !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.05em !important;
          display: flex !important;
          align-items: center !important;
          transition: all 0.2s ease !important;
        }

        [data-theme="light"] .gnav-today {
          background: rgba(134, 103, 59, 0.08) !important;
          border-color: rgba(134, 103, 59, 0.25) !important;
          color: #865D1A !important;
        }

        .gnav-today::before {
          content: '' !important;
          display: inline-block !important;
          width: 5px !important;
          height: 5px !important;
          background: var(--gold) !important;
          border-radius: 50% !important;
          margin-right: 6px !important;
          box-shadow: 0 0 6px var(--gold) !important;
        }

        [data-theme="light"] .gnav-today::before {
          background: #865D1A !important;
          box-shadow: none !important;
        }

        .gnav-date-input.open {
          max-width: 142px;
          min-height: 38px;
        }

        .gochara-nav.expanded .gnav-playback-row {
          justify-content: space-around;
        }

        .gnav-playback-row {
          display: flex;
          align-items: center;
          justify-content: flex-end;
        }

        /* The minimalist playback controls */
        .gnav-controls {
          grid-column: 2 !important;
          grid-row: 2 !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          width: auto !important;
          justify-content: flex-end !important;
          justify-self: end !important;
          align-self: center !important;
        }

        .gnav-btn {
          width: 32px !important;
          height: 32px !important;
          background: transparent !important;
          border: none !important;
          color: #F8F4EA !important;
          border-radius: 50% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex: 0 0 32px !important;
        }
        
        [data-theme="light"] .gnav-btn {
          color: #1C1917 !important;
        }

        .gnav-btn-play {
          width: 38px !important;
          height: 38px !important;
          flex-basis: 38px !important;
          background: #F8F4EA !important;
          color: #17131B !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2) !important;
        }
        
        [data-theme="light"] .gnav-btn-play {
          background: #1C1917 !important;
          color: #F8F4EA !important;
        }

        /* Hide the desktop expanded things on mobile */
        .gnav-sliders-row,
        .gnav-jumps-row,
        #gnav-prev-yr,
        #gnav-next-yr,
        .gnav-toggle-expand,
        .gnav-playback-row {
          display: none !important;
        }

        .gnav-speeds {
          grid-column: 1 !important;
          grid-row: 2 !important;
          display: flex !important;
          align-self: center !important;
          justify-self: start !important;
          background: rgba(255, 255, 255, 0.05) !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          border-radius: 999px !important;
          padding: 2px !important;
          gap: 2px !important;
          width: 120px !important;
        }

        [data-theme="light"] .gnav-speeds {
          background: rgba(28, 25, 23, 0.05) !important;
          border-color: rgba(28, 25, 23, 0.08) !important;
        }

        .gnav-speed {
          flex: 1 1 0 !important;
          min-width: 0 !important;
          padding: 5px 8px !important;
          border-radius: 999px !important;
          font-size: 10px !important;
          font-weight: 700 !important;
          text-align: center !important;
          color: rgba(248, 244, 234, 0.6) !important;
        }

        [data-theme="light"] .gnav-speed {
          color: rgba(28, 25, 23, 0.6) !important;
        }

        .gnav-speed.on {
          background: #F3EAD8 !important;
          color: #B8872E !important;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15) !important;
        }

        [data-theme="light"] .gnav-speed.on {
          background: #865D1A !important;
          color: #FCF9F2 !important;
        }

        .gnav-mobile-speeds {
          display: flex !important;
        }
        }
  }
`;
    document.head.appendChild(s);
  }


  renderSkeleton() {
    this.container.innerHTML = `
        <div class="gochara-nav">
          <!-- Row 1: Always Visible Top Header -->
          <div class="gnav-row gnav-header-row">
            <div class="gnav-controls gnav-transport-controls">
              <button class="gnav-btn" id="gnav-prev-day" title="Previous Day">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>
              
              <button class="gnav-btn gnav-btn-play" id="gnav-play" title="Play Transits">
                <svg id="gnav-play-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6 3 20 12 6 21 6 3"/>
                </svg>
              </button>
              
              <button class="gnav-btn" id="gnav-next-day" title="Next Day">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>

            <div class="gnav-speeds gnav-mobile-speeds" role="radiogroup" aria-label="Mobile playback speed">
              <label class="gnav-speed on">
                <input type="radio" name="gnav-mobile-speed" value="1" checked />
                1d
              </label>
              <label class="gnav-speed">
                <input type="radio" name="gnav-mobile-speed" value="7" />
                7d
              </label>
              <label class="gnav-speed">
                <input type="radio" name="gnav-mobile-speed" value="30" />
                30d
              </label>
            </div>

            <div class="gnav-date-group">
              <div class="gnav-date-display-wrapper">
                <div id="gnav-date-display" class="gnav-date-display">04 June 2026</div>
                <button id="gnav-calendar-trigger" class="gnav-calendar-trigger" title="Select Date">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </button>
              </div>
              <button id="gnav-today" class="gnav-today" title="Reset to today">Today</button>
              <input type="date" id="gnav-date-input" class="gnav-date-input" aria-labelledby="gnav-calendar-trigger" style="position: absolute; opacity: 0; pointer-events: none; width: 0; height: 0; border: none; padding: 0; margin: 0; overflow: hidden;" />
            </div>
            
            <button id="gnav-toggle-expand" class="gnav-toggle-expand" title="Expand Timeline Options">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          </div>

          <!-- Dynamic Drawer Area -->
          <div class="gnav-drawer">
            <!-- Row 2: Playback & Speeds -->
            <div class="gnav-row gnav-playback-row">
              <div class="gnav-controls">
                <button class="gnav-btn" id="gnav-prev-yr" title="Previous Year">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="11 17 6 12 11 7"></polyline>
                    <polyline points="18 17 13 12 18 7"></polyline>
                  </svg>
                </button>
                
                <button class="gnav-btn" id="gnav-next-yr" title="Next Year">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="13 17 18 12 13 7"></polyline>
                    <polyline points="6 17 11 12 6 7"></polyline>
                  </svg>
                </button>
              </div>

              <div class="gnav-speeds" role="radiogroup" aria-label="Playback speed">
                <label class="gnav-speed on">
                  <input type="radio" name="gnav-speed" value="1" checked />
                  1d
                </label>
                <label class="gnav-speed">
                  <input type="radio" name="gnav-speed" value="7" />
                  7d
                </label>
                <label class="gnav-speed">
                  <input type="radio" name="gnav-speed" value="30" />
                  30d
                </label>
              </div>
            </div>


            <!-- Row 3: Jumps -->
            <div class="gnav-row gnav-jumps-row">
              <button class="gnav-jump-btn" id="gnav-jump-minus-1m">-1 Month</button>
              <button class="gnav-jump-btn" id="gnav-jump-minus-1w">-1 Week</button>
              <button class="gnav-jump-btn" id="gnav-jump-plus-1w">+1 Week</button>
              <button class="gnav-jump-btn" id="gnav-jump-plus-1m">+1 Month</button>
            </div>

            <!-- Row 4: Scrubbers (Sliders) -->
            <div class="gnav-row gnav-sliders-row">
              <div class="gnav-sliders">
                <div class="gnav-slider-group">
                  <div class="gnav-slider-header">
                    <span id="lbl-month">Month</span>
                    <span id="gnav-mo-val" class="gnav-slider-val">Jun</span>
                  </div>
                  <input type="range" class="gnav-range" id="gnav-mo-range" aria-labelledby="lbl-month" min="0" max="11" value="5" />
                </div>
                
                <div class="gnav-slider-group">
                  <div class="gnav-slider-header">
                    <span id="lbl-day">Day</span>
                    <span id="gnav-day-val" class="gnav-slider-val">04</span>
                  </div>
                  <input type="range" class="gnav-range" id="gnav-day-range" aria-labelledby="lbl-day" min="1" max="31" value="4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
  }

  bind() {
    // Sliders
    document.getElementById('gnav-mo-range').addEventListener('input', e => {
      const m = parseInt(e.target.value);
      const y = this.currentDate.getFullYear();
      const d = Math.min(this.currentDate.getDate(), this.daysIn(y, m));
      this.set(y, m, d);
    });

    document.getElementById('gnav-day-range').addEventListener('input', e => {
      const d = parseInt(e.target.value);
      const y = this.currentDate.getFullYear();
      const m = this.currentDate.getMonth();
      this.set(y, m, d);
    });

    // Prev / Next
    const bindShift = (id, amount) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => this.shift(amount));
    };
    const bindShiftYear = (id, amount) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => this.shiftYear(amount));
    };

    bindShift('gnav-prev-day', -1);
    bindShift('gnav-next-day', 1);
    bindShiftYear('gnav-prev-yr', -1);
    bindShiftYear('gnav-next-yr', 1);

    // Jump Buttons
    document.getElementById('gnav-jump-minus-1m').addEventListener('click', () => this.shiftMonth(-1));
    document.getElementById('gnav-jump-minus-1w').addEventListener('click', () => this.shift(-7));
    document.getElementById('gnav-jump-plus-1w').addEventListener('click', () => this.shift(7));
    document.getElementById('gnav-jump-plus-1m').addEventListener('click', () => this.shiftMonth(1));

    // Play / Pause
    const playBtn = document.getElementById('gnav-play');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        this.isPlaying ? this.pause() : this.play();
      });
    }

    // Speeds
    document.querySelectorAll('.gnav-speed input').forEach(input => {
      input.addEventListener('change', () => {
        document.querySelectorAll('.gnav-speed').forEach(label => label.classList.remove('on'));
        document.querySelectorAll(`.gnav-speed input[value="${input.value}"]`).forEach(peer => {
          peer.checked = true;
          peer.closest('.gnav-speed').classList.add('on');
        });
        this.playSpeed = parseInt(input.value);
      });
    });

    // Toggle Expand
    const toggleBtn = document.getElementById('gnav-toggle-expand');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const nav = this.container.querySelector('.gochara-nav');
        if (nav) {
          nav.classList.toggle('expanded');
          this.isExpanded = nav.classList.contains('expanded');
        }
      });
    }

    const todayBtn = document.getElementById('gnav-today');
    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        this.currentDate = new Date();
        this.sync();
        this.emit();

        const wheelContainer = document.getElementById('wheel-chart-slot');
        if (wheelContainer) {
          wheelContainer.classList.remove('wheel-today-glimmer');
          void wheelContainer.offsetWidth;
          wheelContainer.classList.add('wheel-today-glimmer');
          setTimeout(() => wheelContainer.classList.remove('wheel-today-glimmer'), 1500);
        }
      });
    }

    // Click Date or Calendar to Edit
    const disp = document.getElementById('gnav-date-display');
    const inp = document.getElementById('gnav-date-input');
    const calTrigger = document.getElementById('gnav-calendar-trigger');

    const openDatePicker = (e) => {
      if (e) e.stopPropagation();
      const d = this.currentDate;
      inp.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (typeof inp.showPicker === 'function') {
        try {
          inp.showPicker();
        } catch (err) {
          disp.style.display = 'none';
          inp.classList.add('open');
          inp.focus();
        }
      } else {
        disp.style.display = 'none';
        inp.classList.add('open');
        inp.focus();
      }
    };

    disp.addEventListener('click', openDatePicker);
    if (calTrigger) {
      calTrigger.addEventListener('click', openDatePicker);
    }

    const closeInput = () => {
      inp.classList.remove('open');
      disp.style.display = 'block';
    };

    inp.addEventListener('change', () => {
      const [y, m, d] = inp.value.split('-').map(Number);
      if (y && m && d) this.set(y, m - 1, d);
      closeInput();
    });

    inp.addEventListener('blur', closeInput);
    inp.addEventListener('keydown', e => { if (e.key === 'Escape') closeInput(); });

    // Setup mobile tools (legacy clean up, doesn't throw if missing)
    const mTheme = this.container.querySelector('#mobile-theme-toggle');
    const mLang = this.container.querySelector('#mobile-lang-toggle');

    // Legacy mobile bindings cleaned up
    // Scroll Auto-Hide Logic
    const navBar = this.container.querySelector('.gochara-nav');
    const wheelSlot = document.getElementById('wheel-chart-slot');
    if (wheelSlot && window.IntersectionObserver) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (navBar) {
            if (entry.isIntersecting) {
              navBar.classList.remove('nav-hidden');
            } else {
              navBar.classList.add('nav-hidden');
            }
          }
        });
      }, { threshold: 0.1 });
      observer.observe(wheelSlot);
    }

    if (mTheme) {
      mTheme.addEventListener('click', () => {
        const headerBtn = document.getElementById('btn-theme-toggle');
        if (headerBtn) headerBtn.click();
      });
    }

    if (mLang) {
      mLang.addEventListener('click', () => {
        const headerBtn = document.getElementById('btn-lang-toggle');
        if (headerBtn) headerBtn.click();

        // Update label based on current class of document (or logic in main)
        const isEn = document.documentElement.lang === 'en';
        mLang.textContent = isEn ? 'HI' : 'EN';
      });
    }
  }

  daysIn(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  setDate(date) {
    this.currentDate = new Date(date);
    this.sync();
  }

  set(y, m, d) {
    this.currentDate = new Date(y, m, d);
    this.sync();
    this.emit();
  }

  shift(days) {
    this.currentDate.setDate(this.currentDate.getDate() + days);
    this.sync();
    this.emit();
  }

  shiftYear(yrs) {
    this.currentDate.setFullYear(this.currentDate.getFullYear() + yrs);
    this.sync();
    this.emit();
  }

  shiftMonth(months) {
    this.currentDate.setMonth(this.currentDate.getMonth() + months);
    this.sync();
    this.emit();
  }

  setLanguage(lang) {
    this.language = lang;
    const isEn = lang === 'en';
    
    // Update Labels
    const elMonth = document.getElementById('lbl-month');
    const elDay = document.getElementById('lbl-day');
    const elToday = document.getElementById('gnav-today');
    const btnM1M = document.getElementById('gnav-jump-minus-1m');
    const btnM1W = document.getElementById('gnav-jump-minus-1w');
    const btnP1W = document.getElementById('gnav-jump-plus-1w');
    const btnP1M = document.getElementById('gnav-jump-plus-1m');
    
    if (elMonth) elMonth.textContent = isEn ? 'Month' : 'माह';
    if (elDay) elDay.textContent = isEn ? 'Day' : 'दिन';
    if (elToday) elToday.textContent = isEn ? 'Today' : 'आज';
    
    if (btnM1M) btnM1M.textContent = isEn ? '-1 Month' : '-1 माह';
    if (btnM1W) btnM1W.textContent = isEn ? '-1 Week' : '-1 सप्.';
    if (btnP1W) btnP1W.textContent = isEn ? '+1 Week' : '+1 सप्.';
    if (btnP1M) btnP1M.textContent = isEn ? '+1 Month' : '+1 माह';
    
    this.sync();
  }

  emit() {
    this.onDateChange(new Date(this.currentDate));
  }

  play() {
    this.isPlaying = true;
    window.dispatchEvent(new CustomEvent('inkarmiq:transit-play', { detail: { speed: this.playSpeed } }));
    const btn = document.getElementById('gnav-play');
    const icon = document.getElementById('gnav-play-icon');
    btn.classList.add('playing');
    // Pause SVG
    icon.innerHTML = '<rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/>';

    // One step every 0.4 s: slow enough to follow a planet across the wheel (it was 0.1 s, too fast to read).
    this.playInterval = setInterval(() => {
      this.shift(this.playSpeed);
    }, 400);
  }

  pause() {
    this.isPlaying = false;
    window.dispatchEvent(new CustomEvent('inkarmiq:transit-pause'));
    const btn = document.getElementById('gnav-play');
    const icon = document.getElementById('gnav-play-icon');
    btn.classList.remove('playing');
    // Play SVG
    icon.innerHTML = '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor"/>';

    clearInterval(this.playInterval);
  }

  sync() {
    const y = this.currentDate.getFullYear();
    const m = this.currentDate.getMonth();
    const d = this.currentDate.getDate();

    const isCompact = window.innerWidth <= 768;
    const newText = isCompact
      ? `${String(d).padStart(2, '0')} ${this.MONTHS_SHORT[m]} ${y}`
      : `${String(d).padStart(2, '0')} ${this.MONTHS_FULL[m]} ${y}`;
    const displayEl = document.getElementById('gnav-date-display');

    if (displayEl) {
      const oldText = displayEl.textContent;
      if (oldText && oldText !== newText) {
        // Compare date times to get direction
        const oldTime = this.lastDateVal || 0;
        const newTime = this.currentDate.getTime();
        const isForward = newTime >= oldTime;

        this.lastDateVal = newTime;

        // Slide out
        const slideOutClass = isForward ? 'sliding-out-up' : 'sliding-out-down';
        const slideInClass = isForward ? 'sliding-in-up' : 'sliding-in-down';

        displayEl.classList.add(slideOutClass);

        setTimeout(() => {
          displayEl.textContent = newText;
          displayEl.classList.remove(slideOutClass);
          displayEl.classList.add(slideInClass);

          // Force reflow
          displayEl.offsetHeight;

          displayEl.classList.remove(slideInClass);
        }, 120);
      } else {
        displayEl.textContent = newText;
        this.lastDateVal = this.currentDate.getTime();
      }
    }

    document.getElementById('gnav-mo-range').value = m;
    const dayRange = document.getElementById('gnav-day-range');
    dayRange.max = this.daysIn(y, m);
    dayRange.value = d;

    document.getElementById('gnav-mo-val').textContent = this.MONTHS_SHORT[m];
    document.getElementById('gnav-day-val').textContent = String(d).padStart(2, '0');
  }
}
