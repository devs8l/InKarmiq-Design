// Main App Entry & Orchestration — Mythos v2.1

import { icon } from './assets/icons.js';
import { readSavedLanguage, saveLanguage } from './core/i18n/languages.js';
import { calculateVedicPositions } from './engine/calculator.js';
import { createWheel, readWheelVersion } from './components/wheel-switcher.js';
import { KundaliChart } from './components/kundali-chart.js';
import { DateController } from './components/date-controller.js';
import { PositionsTable } from './features/positions-table/positions-table.js';
import { DeltaCard } from './components/delta-card/index.js';
import { PanchangView } from './components/panchang-view.js';

import { DEFAULT_PLACE } from './data/popular-places.js';
import { prefetchLocationsWhenIdle } from './core/places.js';
import { setupLocationSearch } from './features/location-search/location-search.js';
import { showToast } from './features/toast/toast.js';
import { initGrainOverlay } from './features/ambient/grain-overlay.js';
import { detectDevice } from './features/device/detect-device.js';
import { setupFullscreenToggle } from './features/fullscreen/fullscreen.js';
import { SkyToday } from './features/sky-today/sky-today.js';
import { setupStartGuide } from './features/start-guide/start-guide.js';
import { setupSiteBar, setSiteBarLanguage } from './features/site-bar/site-bar.js';
import { setupWheelOptions } from './features/wheel-options/wheel-options.js';
import { trackPageView } from './analytics/index.js';
import { enhanceSelect } from './ui/select.js';
import { currentTheme } from './core/theme.js';
import { toggleThemeFrom } from './ui/theme-transition.js';
import { markPageReady } from './features/app-shell/page-ready.js';
import { setupTransitPlay } from './features/transit-play/transit-play.js';
import { renderSectionIntro } from './components/section-intro.js';
import { applyVisibilityClasses, watchSiteSettings } from './settings/site-settings.js';

trackPageView();

class App {
  constructor() {
    this.currentDate = new Date();
    this.currentLocation = DEFAULT_PLACE;
    this.theme = currentTheme(); // set before first paint by the inline script in transits/index.html
    this.language = readSavedLanguage(); // English unless the visitor picked another language
    this.is3DMode = false;
    this.wheel3D = null;

    this.init();
    prefetchLocationsWhenIdle(); // the full place list loads after the page is up, not before
  }

  init() {
    // 0. Initialize Landing Screen transition

    // 1. Detect device features and setup class modifiers
    detectDevice();

    // 2. Initialize Ambient Effects
    this.initCosmicParticles();
    initGrainOverlay();

    // 3. Initialize Components
    this.mountWheel(readWheelVersion());
    this.kundaliChart = new KundaliChart('kundali-chart-slot');
    this.dataExplorer = new PositionsTable('data-explorer-slot');
    this.insightsCards = new SkyToday('insights-slot');
    this.deltaCard = new DeltaCard('delta-slot');
    this.panchangView = new PanchangView('panchang-slot');
    
    // Synchronize initial location defaults
    this.dataExplorer.setLocation(this.currentLocation);
    

    this.dateController = new DateController('timeline-controller-slot', (newDate) => {
      this.currentDate = newDate;
      this.updatePositions();
    });

    // 4. Attach Event Handlers
    setupSiteBar();
    this.setupViewNavigation();
    this.setupMobileNavigation();
    this.setupSiteSettings();
    setupLocationSearch(this);
    this.setupThemeToggle();
    this.setupLanguageToggle();
    this.setup3DToggle();
    setupFullscreenToggle();
    this.setupTodayResetDelegation();
    this.wheelOptions = setupWheelOptions({ getLanguage: () => this.language });
    this.transitPlay = setupTransitPlay({
      getLanguage: () => this.language,
      onPauseRequest: () => this.dateController.pause(),
      onStopped: () => this.updatePositions(),
    });
    this.startGuide = setupStartGuide('start-guide-slot', { getLanguage: () => this.language, focusCitySearch: () => this.focusCitySearch() });
    
    // 5. Set initial language UI
    this.updateLanguageUI();

    // 6. Initial position calculation runs silently behind the cinematic intro.
    this.triggerInitialLoader();

    // 7. Show initial coords badge
    this.updateCoordsBadge(this.currentLocation);

    // Keep the startup city deterministic. Users can change it instantly from search.
    const input = document.getElementById('header-location-input');
    if (input) input.value = this.currentLocation.name.split(',')[0].trim();

    // Default visual experience is the 2D transit map.
    this.set3DMode(false, true);
    this.updateAppChrome('tab-visual');
    markPageReady();
  }

  triggerInitialLoader() {
    this.updatePositions();

    setTimeout(() => {
      if (this.wheelChart) {
        this.wheelChart.spinOnLoad();
      }
    }, 2200);
  }

  updateCoordsBadge(location) {
    const badge = document.getElementById('city-coords-badge');
    if (!badge || !location) return;
    const lat = location.lat;
    const lng = location.lng;
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    const cityName = location.name || `${Math.abs(lat).toFixed(4)}°${latDir}`;
    badge.innerHTML = `\ud83d\udccd ${Math.abs(lat).toFixed(4)}\u00b0${latDir}, ${Math.abs(lng).toFixed(4)}\u00b0${lngDir} \u2014 ${cityName}`;
    // Flash the badge to draw attention
    badge.style.color = 'var(--accent)';
    badge.style.borderColor = 'var(--accent)';
    setTimeout(() => {
      badge.style.color = '';
      badge.style.borderColor = '';
    }, 1200);
  }

  // ── Cosmic Particles Background ────────────────────
  initCosmicParticles() {
    const canvas = document.getElementById('cosmic-particles');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const particles = [];
    const count = 60;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.1,
        size: Math.random() * 1.5 + 0.3,
        alpha: Math.random() * 0.4 + 0.1,
        phase: Math.random() * Math.PI * 2
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      
      if (!isDark) {
        // Very subtle in light mode
        canvas.style.opacity = '0.15';
      } else {
        canvas.style.opacity = '0.4';
      }

      const time = Date.now() * 0.001;

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        const twinkle = 0.5 + 0.5 * Math.sin(time * 1.5 + p.phase);
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        
        if (isDark) {
          ctx.fillStyle = `rgba(197, 168, 128, ${p.alpha * twinkle})`; // Soothing Champagne Gold
        } else {
          ctx.fillStyle = `rgba(78, 107, 94, ${p.alpha * twinkle * 0.8})`; // Soothing Sage Green
        }
        ctx.fill();
      });

      requestAnimationFrame(animate);
    };

    animate();
  }

  // ── Film Grain Overlay ─────────────────────────────
  // Celestial (new) or Classic wheel; switching keeps the current positions.
  mountWheel(version) {
    const previous = this.wheelChart?.currentPlanetsData;
    this.wheelChart = createWheel('wheel-chart-slot', version, (next) => this.mountWheel(next));
    if (previous) this.wheelChart.update(previous, this.language);
  }

  // ── 3D Toggle ──────────────────────────────────────
  setup3DToggle() {
    const btn = document.getElementById('btn-3d-toggle');
    if (!btn) return;

    btn.addEventListener('click', () => {
      this.set3DMode(!this.is3DMode);
    });
  }

  set3DMode(enabled, silent = false) {
    const btn = document.getElementById('btn-3d-toggle');
    const wheelSlot = document.getElementById('wheel-chart-slot');
    if (!wheelSlot) return;

    this.is3DMode = enabled;
    if (btn) btn.classList.toggle('active-3d', this.is3DMode);

    const svgCard = document.querySelector('#wheel-chart-slot .borderless-chart-container');
    const zoomControls = document.querySelector('.zoom-controls');

    // The 3D view is off by default, so its code loads the first time it's switched on, then this call repeats.
    if (this.is3DMode && !this.wheel3D) {
      import('./features/orrery/orrery.js').then(({ Orrery }) => {
        this.wheel3D ??= new Orrery(wheelSlot);
        if (this.is3DMode) this.set3DMode(true, silent);
      }).catch((err) => console.error('3D view failed to load:', err));
      return;
    }

    if (this.is3DMode) {
      this.wheel3D.activate();
      if (svgCard) svgCard.style.display = 'none';
      if (zoomControls) zoomControls.style.display = 'none';
      if (btn) {
        btn.innerHTML = `
          <span class="mode-label">2D</span>
        `;
      }
      if (!silent) this.showToast(this.language === 'en' ? '3D view on' : '3D दृश्य चालू');
    } else {
      if (this.wheel3D) this.wheel3D.deactivate();
      if (svgCard) svgCard.style.display = '';
      if (zoomControls) zoomControls.style.display = 'flex';
      if (btn) {
        btn.innerHTML = `
          <span class="mode-label">3D</span>
        `;
      }
      if (!silent) this.showToast(this.language === 'en' ? 'Flat wheel on' : 'सपाट चक्र चालू');
    }

    this.updatePositions();
    window.dispatchEvent(new Event('resize'));
  }

  resetToToday() {
    this.currentDate = new Date();
    if (this.dateController) {
      this.dateController.setDate(this.currentDate);
    }
    if (this.dataExplorer && typeof this.dataExplorer.resetToToday === 'function') {
      this.dataExplorer.resetToToday();
    }
    this.updatePositions();
    this.showToast(this.language === 'en' ? 'Date reset to today' : 'तिथि आज पर सेट');
  }

  setupTodayResetDelegation() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-reset-today');
      if (!btn) return;
      e.preventDefault();
      this.resetToToday();
    });
  }

  focusCitySearch() {
    const input = document.getElementById('header-location-input');
    input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    input?.focus({ preventScroll: true });
  }

  showToast(message) {
    showToast(message);
  }

  updateLanguageUI() {
    const select = document.getElementById('lang-select');
    if (select && select.value !== this.language) {
      select.value = this.language;
    }
    const mobileSelect = document.getElementById('mobile-lang-select');
    if (mobileSelect && mobileSelect.value !== this.language) {
      mobileSelect.value = this.language;
    }
    const tabVisual = document.getElementById('tab-visual');
    const tabKundali = document.getElementById('tab-kundali');
    const tabPanch = document.getElementById('tab-panchang');
    const tabData = document.getElementById('tab-insights');
    const tabAbout = document.getElementById('tab-about');
    const badge = document.getElementById('header-data-badge');

    const labels = {
      en: ['Sky map', 'Sky chart', 'Panchang', 'Data', 'About', '100+ Years Data'],
      hi: ['गोचर', 'गोचर कुंडली', 'पंचांग', 'डेटा', 'परिचय', '100+ वर्ष गोचर'],
      ta: ['கோச்சாரம்', 'குண்டலி', 'பஞ்சாங்கம்', 'தரவு', 'Creator', '100+ ஆண்டு தரவு'],
      te: ['గోచారం', 'కుండలి', 'పంచాంగం', 'డేటా', 'Creator', '100+ ఏళ్ల డేటా'],
      kn: ['ಗೋಚಾರ', 'ಕುಂಡಲಿ', 'ಪಂಚಾಂಗ', 'ಡೇಟಾ', 'Creator', '100+ ವರ್ಷ ಡೇಟಾ'],
      bn: ['গোচার', 'কুণ্ডলী', 'পঞ্জিকা', 'ডেটা', 'Creator', '100+ বছরের ডেটা'],
      pa: ['ਗੋਚਰ', 'ਕੁੰਡਲੀ', 'ਪੰਚਾਂਗ', 'ਡਾਟਾ', 'Creator', '100+ ਸਾਲ ਡਾਟਾ'],
      mr: ['गोचर', 'कुंडली', 'पंचांग', 'डेटा', 'Creator', '100+ वर्ष डेटा'],
      gu: ['ગોચર', 'કુંડળી', 'પંચાંગ', 'ડેટા', 'Creator', '100+ વર્ષ ડેટા']
    };
    const activeLabels = labels[this.language] || labels.en;
    if (tabVisual) tabVisual.textContent = activeLabels[0];
    if (tabKundali) tabKundali.textContent = activeLabels[1];
    if (tabPanch) tabPanch.textContent = activeLabels[2];
    if (tabData) tabData.textContent = activeLabels[3];
    if (tabAbout) tabAbout.textContent = activeLabels[4];
    const myKundali = this.language === 'hi' || this.language === 'mr' ? 'मेरी कुंडली' : 'My Kundali';
    document.querySelectorAll('[data-my-kundali]').forEach((el) => { el.textContent = myKundali; });
    renderSectionIntro(this.activeTabId, this.language);
    if (badge) badge.textContent = activeLabels[5];
    
    const searchInput = document.getElementById('header-location-input');
    if (searchInput) {
      const searchLabels = { en: 'Search city', hi: 'शहर खोजें' };
      searchInput.placeholder = searchLabels[this.language] || searchLabels.en;
    }
    
    const btnSet = document.getElementById('btn-set-location');
    if (btnSet) {
      const setLabels = { en: 'Set', hi: 'सेट' };
      btnSet.textContent = setLabels[this.language] || setLabels.en;
    }
    
    const mobileLabels = {
      visual: activeLabels[0],
      kundali: activeLabels[1],
      panchang: activeLabels[2],
      data: activeLabels[3],
      about: activeLabels[4]
    };
    document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
      const span = btn.querySelector('span');
      if (span && mobileLabels[btn.dataset.tab]) span.textContent = mobileLabels[btn.dataset.tab];
    });
    
    setSiteBarLanguage(this.language);
    // Update component languages
    this.wheelOptions?.setLanguage();
    this.startGuide?.setLanguage();
    if (this.dataExplorer) this.dataExplorer.setLanguage(this.language);
    if (this.dateController && typeof this.dateController.setLanguage === 'function') {
      this.dateController.setLanguage(this.language);
    }
  }

  setupViewNavigation() {
    const tabVisual = document.getElementById('tab-visual');
    const tabKundali = document.getElementById('tab-kundali');
    const tabInsights = document.getElementById('tab-insights');
    const tabPanchang = document.getElementById('tab-panchang');
    const tabAbout = document.getElementById('tab-about');
    const viewVisual = document.getElementById('view-visual');
    const viewData = document.getElementById('view-data');
    const viewPanchang = document.getElementById('view-panchang');
    const viewAbout = document.getElementById('view-about');

    const allTabs = [tabVisual, tabKundali, tabInsights, tabPanchang, tabAbout].filter(Boolean);
    const allViews = [viewVisual, viewData, viewPanchang, viewAbout].filter(Boolean);

    const activateTab = (tab, view) => {
      allTabs.forEach(t => t.classList.remove('active'));
      allViews.forEach(v => v.classList.remove('active'));
      tab.classList.add('active');
      if (view) view.classList.add('active');
      this.updateAppChrome(tab.id);
    };

    if (tabVisual) tabVisual.addEventListener('click', () => {
      activateTab(tabVisual, viewVisual);
      this.toggleKundaliView(false);
    });

    if (tabKundali) tabKundali.addEventListener('click', () => {
      activateTab(tabKundali, viewVisual);
      this.toggleKundaliView(true);
    });

    if (tabInsights) tabInsights.addEventListener('click', () => {
      activateTab(tabInsights, viewData);
    });

    if (tabAbout && viewAbout) tabAbout.addEventListener('click', () => {
      activateTab(tabAbout, viewAbout);
      this.toggleKundaliView(false);
    });

    if (tabPanchang && viewPanchang) {
      tabPanchang.addEventListener('click', () => {
        activateTab(tabPanchang, viewPanchang);
        // Trigger panchang compute on first tab click
        this.panchangView.update(this.currentDate, this.currentLocation, this.language);
      });
    }
  }

  setupMobileNavigation() {
    // Only in-app tabs (data-tab); plain links such as Blog navigate normally.
    const navButtons = document.querySelectorAll('.mobile-nav-btn[data-tab]');
    if (navButtons.length === 0) return;

    // Set default body class on load
    document.body.classList.add('mobile-tab-map');
    document.getElementById('footer-about')?.addEventListener('click', () => {
      document.querySelector('.mobile-nav-btn[data-tab="about"]')?.click();
    });

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;

        // Remove active class from all buttons
        navButtons.forEach(b => b.classList.remove('active'));
        // Add active class to clicked button
        btn.classList.add('active');

        // Remove all mobile tab classes from body
        document.body.classList.remove('mobile-tab-map', 'mobile-tab-kundali', 'mobile-tab-panchang', 'mobile-tab-insights', 'mobile-tab-visual', 'mobile-tab-data', 'mobile-tab-about');
        
        // Add active tab class
        if (targetTab === 'visual') {
            document.body.classList.add('mobile-tab-map');
        } else {
            document.body.classList.add(`mobile-tab-${targetTab}`);
        }

        // Handle desktop tab syncing
        if (targetTab === 'visual') {
          const t = document.getElementById('tab-visual');
          if (t) t.click();
        } else if (targetTab === 'kundali') {
          const t = document.getElementById('tab-kundali');
          if (t) t.click();
        } else if (targetTab === 'panchang') {
          const t = document.getElementById('tab-panchang');
          if (t) t.click();
        } else if (targetTab === 'data' || targetTab === 'insights') {
          const t = document.getElementById('tab-insights');
          if (t) t.click();
        } else if (targetTab === 'about') {
          const t = document.getElementById('tab-about');
          if (t) t.click();
        }

        // Force resize trigger for charts to redraw/adjust sizes
        window.dispatchEvent(new Event('resize'));
        this.updatePositions();
        this.updateAppChrome(targetTab === 'visual' ? 'tab-visual' : targetTab === 'kundali' ? 'tab-kundali' : targetTab === 'panchang' ? 'tab-panchang' : targetTab === 'about' ? 'tab-about' : 'tab-insights');
      });
    });
  }

  // Admins can hide the Data tab and the Daily Delta card from /admin (convex/settings.ts). Hiding only hides
  // them (CSS classes on <html>, see calm.css): both stay mounted, so showing them again needs no reload.
  // Someone on the Data tab when it goes is moved to the sky map.
  setupSiteSettings() {
    watchSiteSettings((settings) => this.applySiteSettings(settings));
  }

  applySiteSettings(settings) {
    applyVisibilityClasses(settings);
    if (settings.dataTab || this.activeTabId !== 'tab-insights') return;
    // The mobile button also switches the desktop tab, so it works on any screen size.
    const home = document.querySelector('.mobile-nav-btn[data-tab="visual"]') ?? document.getElementById('tab-visual');
    home?.click();
  }

  updateAppChrome(activeTabId = 'tab-visual') {
    const isVisual = activeTabId === 'tab-visual';
    this.activeTabId = activeTabId;
    renderSectionIntro(activeTabId, this.language);
    document.body.classList.toggle('view-visual-active', isVisual);
    document.body.classList.toggle('view-nonvisual-active', !isVisual);
    document.body.dataset.tab = activeTabId;

    const btn3d = document.getElementById('btn-3d-toggle');
    const btnFullscreen = document.getElementById('btn-fullscreen-toggle');
    const themeToggle = document.getElementById('btn-theme-toggle');
    const mobileTheme = document.getElementById('mobile-theme-toggle');
    const search = document.querySelector('.location-search-container');

    [btn3d, btnFullscreen].forEach(el => {
      if (!el) return;
      el.style.display = isVisual ? '' : 'none';
    });

    [themeToggle, mobileTheme].forEach(el => {
      if (!el) return;
      el.style.display = '';
    });

    if (search) {
      search.style.display = isVisual || activeTabId === 'tab-kundali' || activeTabId === 'tab-panchang' ? '' : 'none';
    }
  }

  setupThemeToggle() {
    const btn = document.getElementById('btn-theme-toggle');
    const mobileBtn = document.getElementById('mobile-theme-toggle');
    const buttons = [btn, mobileBtn].filter(Boolean);
    if (buttons.length === 0) return;

    const moonIcon = icon('moon');
    const sunIcon = icon('sun');
    const syncIcons = () => buttons.forEach(button => { button.innerHTML = this.theme === 'light' ? moonIcon : sunIcon; });

    syncIcons();
    
    buttons.forEach(button => button.addEventListener('click', () => {
      this.theme = toggleThemeFrom(button);
      syncIcons();
        
      this.showToast(this.theme === 'light' 
        ? (this.language === 'en' ? 'Day theme on' : 'दिन की थीम पर स्विच किया')
        : (this.language === 'en' ? 'Night theme on' : 'रात की थीम पर स्विच किया')
      );
    }));
  }



  setupLanguageToggle() {
    const select = document.getElementById('lang-select');
    const mobileSelect = document.getElementById('mobile-lang-select');
    const selects = [select, mobileSelect].filter(Boolean);
    if (selects.length === 0) return;

    const syncSelects = () => {
      selects.forEach(item => {
        if (item.value !== this.language) item.value = this.language;
      });
    };

    syncSelects();
    // Desktop gets the shared dropdown; phones keep the native picker, which suits touch best.
    if (select) enhanceSelect(select, { className: 'ui-select-lang', label: 'Language' });
    selects.forEach(item => item.addEventListener('change', (e) => {
      this.language = e.target.value;
      saveLanguage(this.language);
      syncSelects();
      this.updateLanguageUI();
      this.updatePositions();
    }));
  }

  toggleKundaliView(showKundali) {
    const wheelSlot = document.getElementById('wheel-chart-slot');
    const kundaliSlot = document.getElementById('kundali-chart-slot');
    const floatingControls = document.getElementById('floating-controls-panel');

    if (!wheelSlot || !kundaliSlot) return;

    if (showKundali) {
      if (this.is3DMode) {
        this.is3DMode = false;
        if (this.wheel3D) this.wheel3D.deactivate();
        const toggle3D = document.getElementById('btn-3d-toggle');
        if (toggle3D) {
          toggle3D.classList.remove('active-3d');
          toggle3D.innerHTML = `
            <span class="mode-label">3D</span>
          `;
        }
      }
      wheelSlot.style.display = 'none';
      kundaliSlot.style.display = 'flex';
      if (floatingControls) floatingControls.style.display = 'none';
    } else {
      wheelSlot.style.display = '';
      kundaliSlot.style.display = 'none';
      if (floatingControls) floatingControls.style.display = '';
      this.set3DMode(false, true);
    }

    window.dispatchEvent(new Event('resize'));
  }

  updatePositions() {
    // Calculate precise Vedic planet positions
    const positions = calculateVedicPositions(
      this.currentDate, 
      this.currentLocation.lat, 
      this.currentLocation.lng
    );

    // Feed updates to visualization components
    this.wheelChart.update(positions.planets, this.language);
    this.kundaliChart.update(positions.planets, this.language);
    // While the dates play, only the wheels follow; the details refresh once when play stops.
    const playing = this.transitPlay?.isPlaying() ?? false;
    if (!playing) this.insightsCards.updateData(positions.planets, this.currentLocation, this.currentDate, this.language);
    if (!playing) this.deltaCard?.update({ date: this.currentDate, location: this.currentLocation, language: this.language, planets: positions.planets });
    
    // Live countdowns tick every 60s
    if (!this.insightsTick) {
      this.insightsTick = setInterval(() => {
        // Only recompute time-sensitive parts if we're on "Now"
        const isLive = Math.abs(this.currentDate - new Date()) < 60000;
        if (isLive) {
          this.currentDate = new Date();
          this.insightsCards.updateData(positions.planets, this.currentLocation, this.currentDate, this.language);
        }
      }, 60000);
    }
    
    // Update 3D wheel if active
    if (this.is3DMode && this.wheel3D) {
      this.wheel3D.update(positions.planets, this.language, this.currentDate);
    }

    // Update Panchang if the tab is active
    const panchangView = document.getElementById('view-panchang');
    if (!playing && panchangView && panchangView.classList.contains('active')) {
      this.panchangView.update(this.currentDate, this.currentLocation, this.language);
    }
    
    // Sync Data Explorer unless overridden
    if (!playing && this.dataExplorer && typeof this.dataExplorer.setDateFromCalendar === 'function') {
      this.dataExplorer.setDateFromCalendar(this.currentDate);
    }

    // Update Mobile Tab Dates
    const dateSpans = document.querySelectorAll('.tab-date-display');
    const dateStr = this.currentDate.toLocaleDateString(
      this.language === 'en' ? 'en-US' : 'hi-IN', 
      { day: 'numeric', month: 'short' }
    );
    dateSpans.forEach(span => {
      span.textContent = dateStr;
    });
  }

}

// Start application
window.addEventListener('DOMContentLoaded', () => {
  new App();
});
