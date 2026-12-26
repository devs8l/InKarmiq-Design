// The city search in the header (and the mobile search overlay): ranked suggestions as you type, Enter or "Set"
// to choose. Popular places answer at once; the full list loads on first use (src/core/places.js).
import { POPULAR_PLACES } from '../../data/popular-places.js';
import { loadLocations, loadedLocations } from '../../core/places.js';
import { cityOf, rankPlaces } from '../../core/place-search.js';

/**
 * Wires the search to the app: a chosen place becomes app.currentLocation, then the app recalculates.
 * @param {any} app the transits App (currentLocation, selectedLocation, dataExplorer, wheelChart,
 *   updateCoordsBadge, updatePositions); replaced by the shared store in a later step.
 */
export function setupLocationSearch(app) {
  const input = document.getElementById('header-location-input');
  const dropdown = document.getElementById('location-suggestions');
  const btnSetLocation = document.getElementById('btn-set-location');
  const recalcLoader = document.getElementById('recalc-loader');

  if (!input || !dropdown || !btnSetLocation) return;

  // Popular defaults shown when search is blank
  const POPULAR = [...POPULAR_PLACES];
  // Until the full list has loaded, search the popular places; the list loads on focus (or when idle).
  const allPlaces = () => loadedLocations() ?? POPULAR_PLACES;

  let currentSuggestions = POPULAR;

  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const primaryCity = cityOf;
  // The same ranking as the birth form's place field (src/core/place-search.js).
  const getMatches = (query) => rankPlaces(query, allPlaces(), { limit: 12, popular: POPULAR });
  let active = -1;

  const applyLocation = (place, showLoader = false) => {
    if (!place) return;
    app.selectedLocation = { name: place.name, lat: place.lat, lng: place.lng };
    app.currentLocation = { ...app.selectedLocation };
    input.value = primaryCity(app.currentLocation);
    app.updateCoordsBadge(app.currentLocation);
    app.dataExplorer.setLocation(app.currentLocation);
    dropdown.classList.remove('open');

    const runUpdate = () => {
      app.updatePositions();
      if (app.wheelChart) app.wheelChart.spinOnLoad();
    };

    if (showLoader && recalcLoader) {
      recalcLoader.classList.remove('hidden');
      setTimeout(() => {
        runUpdate();
        recalcLoader.classList.add('hidden');
      }, 350);
    } else {
      runUpdate();
    }
  };

  // ── Render suggestions (max 12 items to avoid DOM overload) ──
  const renderSuggestions = (places) => {
    const frag = document.createDocumentFragment();
    const shown = places.slice(0, 12);

    active = -1;
    shown.forEach((place, i) => {
      const item = document.createElement('div');
      item.className = 'suggestion-item';
      item.id = `location-option-${i}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      const city = document.createElement('span');
      city.textContent = primaryCity(place);
      const region = document.createElement('small');
      region.textContent = place.name.replace(primaryCity(place), '').replace(/^,\s*/, '');
      item.append(city, region);
      item.addEventListener('mousedown', (e) => {
        // mousedown fires before blur, so selection stays reliable on mobile.
        e.preventDefault();
        applyLocation(place);
        const mobileOverlay = document.getElementById('mobile-search-overlay');
        if (mobileOverlay) mobileOverlay.classList.remove('open');
        input.blur();
      });
      frag.appendChild(item);
    });

    dropdown.replaceChildren();
    dropdown.appendChild(frag);

    input.removeAttribute('aria-activedescendant');
    if (shown.length > 0) {
      dropdown.classList.add('open');
    } else {
      dropdown.classList.remove('open');
    }
  };

  // ── Close dropdown on outside click ──
  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target) && e.target !== btnSetLocation) {
      dropdown.classList.remove('open');
    }
  });

  // ── Mobile Overlay Toggle ──
  const btnMobileCity = document.getElementById('btn-mobile-city');
  const mobileSearchOverlay = document.getElementById('mobile-search-overlay');
  if (btnMobileCity && mobileSearchOverlay) {
    btnMobileCity.addEventListener('click', () => {
      mobileSearchOverlay.classList.toggle('open');
      if (mobileSearchOverlay.classList.contains('open')) {
        input.focus();
      }
    });
    // Close overlay if clicking outside the search bar
    mobileSearchOverlay.addEventListener('mousedown', (e) => {
      if (e.target === mobileSearchOverlay) {
        mobileSearchOverlay.classList.remove('open');
      }
    });
  }

  // ── On focus: show popular cities immediately ──
  input.addEventListener('focus', () => {
    currentSuggestions = getMatches(input.value);
    renderSuggestions(currentSuggestions);
  });

  // ── On input: instant prioritized fuzzy filter ──
  input.addEventListener('input', () => {
    currentSuggestions = getMatches(input.value);
    renderSuggestions(currentSuggestions);
    if (!loadedLocations()) {
      const typed = input.value;
      loadLocations().then(() => {
        if (input.value !== typed || document.activeElement !== input) return;
        currentSuggestions = getMatches(input.value);
        renderSuggestions(currentSuggestions);
      }).catch(() => { /* keep the popular-place results */ });
    }
  });
  input.addEventListener('focus', () => { loadLocations().catch(() => {}); });

  const highlight = (index) => {
    const items = dropdown.querySelectorAll('.suggestion-item');
    if (!items.length) return;
    active = (index + items.length) % items.length;
    items.forEach((item, i) => {
      item.classList.toggle('is-active', i === active);
      item.setAttribute('aria-selected', String(i === active));
    });
    items[active].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', items[active].id);
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!dropdown.classList.contains('open')) renderSuggestions(currentSuggestions);
      highlight(active + (e.key === 'ArrowDown' ? 1 : -1));
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const exact = allPlaces().find(place => normalize(place.name) === normalize(input.value) || normalize(primaryCity(place)) === normalize(input.value));
      const chosen = active >= 0 ? currentSuggestions[active] : exact || currentSuggestions[0];
      applyLocation(chosen, true);
      input.blur();
    }
    if (e.key === 'Escape') {
      dropdown.classList.remove('open');
      input.blur();
    }
  });

  // ── On blur: close dropdown after slight delay ──
  input.addEventListener('blur', () => {
    setTimeout(() => dropdown.classList.remove('open'), 150);
  });

  // ── Initialize selectedLocation ──
  app.selectedLocation = app.currentLocation;

  // ── Set Button: cinematic gear loader → recalculate → wheel spin-in ──
  btnSetLocation.addEventListener('click', () => {
    if (input.value.trim() && currentSuggestions.length > 0) {
      const inputValueRaw = input.value.trim().toLowerCase();
      const selectedRaw = app.selectedLocation ? app.selectedLocation.name.split(',')[0].trim().toLowerCase() : '';
      if (inputValueRaw !== selectedRaw) {
        const topMatch = currentSuggestions[0];
        app.selectedLocation = { name: topMatch.name, lat: topMatch.lat, lng: topMatch.lng };
      }
    }

    if (!app.selectedLocation) return;
    applyLocation(app.selectedLocation, true);
  });
}
