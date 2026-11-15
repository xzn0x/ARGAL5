/* ==========================================================================
   ARGAL - Application UI Controller & Telemetry Coordination Engine
   Integrates LAK scientific matching, Three.js interactive 3D globe,
   and NASA Trek / Leaflet 2D GIS map with ARGAL's modern terracotta aesthetic.
   Supports Mars, Moon, Earth Explorers, Comparison Studio, and Discovery Rankings.
   ========================================================================== */

(function(root) {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  let globe = null;
  let currentBody = 'mars';
  let currentTargetSite = null;
  let currentEarthAnalogue = null;
  let currentMatches = [];
  let currentFilterTier = 'all';

  // 2D Map State
  let map2DInstance = null;
  let map2DCurrentLayer = null;
  let map2DLandmarksLayer = null;
  let map2DSelectedMarker = null;
  let currentObservationMode = '3d'; // '3d' | '2d'
  let currentLayerType = 'visible';  // 'visible' | 'topo'

  // Read URL query parameters and local storage
  function getUrlParam(key) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
  }

  function setUrlParam(key, val) {
    const url = new URL(window.location.href || window.location);
    if (val === null || val === undefined) {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, val);
    }
    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
  }

  // Determine initial body or page type from current pathname
  function detectBody() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('/moon/')) return 'moon';
    if (path.includes('/earth/')) return 'earth';
    if (path.includes('/comparison/')) return 'comparison';
    if (path.includes('/rankings/')) return 'rankings';
    return 'mars';
  }

  // Get canonical sites for a body
  function getSites(body) {
    const data = window.ARGAL_SITES || (typeof globalThis !== 'undefined' ? globalThis.ARGAL_SITES : null) || {};
    return data[body] || [];
  }

  // Convert WGS84 lat/lon to standard Slippy Map tile indices
  function degToTileXY(lat, lon, zoom) {
    const z = Math.max(0, Math.min(18, Math.floor(zoom)));
    const n = Math.pow(2, z);
    const lonClamped = Math.max(-180.0, Math.min(180.0, Number(lon)));
    const latClamped = Math.max(-85.05112878, Math.min(85.05112878, Number(lat)));

    const x = Math.min(n - 1, Math.max(0, Math.floor((lonClamped + 180.0) / 360.0 * n)));
    const latRad = (latClamped * Math.PI) / 180.0;
    const y = Math.min(n - 1, Math.max(0, Math.floor((1.0 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2.0 * n)));

    return { x, y, z };
  }

  // Generate satellite imagery tile URL for any site or location
  function getSiteImageUrl(site) {
    if (!site) return '';
    let body = (site.body || '').toLowerCase();
    if (!body || body === 'comparison' || body === 'rankings') {
      const allE = (window.ARGAL_SITES && window.ARGAL_SITES.earth) || [];
      const allM = (window.ARGAL_SITES && window.ARGAL_SITES.moon) || [];
      if (allE.some(s => s.name === site.name)) body = 'earth';
      else if (allM.some(s => s.name === site.name)) body = 'moon';
      else if (currentBody === 'earth' || currentBody === 'moon' || currentBody === 'mars') body = currentBody;
      else body = 'mars';
    }

    const lat = Number(site.lat) || 0;
    const lon = Number(site.lon) || 0;

    if (body === 'earth') {
      const tile = degToTileXY(lat, lon, 6);
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${tile.z}/${tile.y}/${tile.x}`;
    } else if (body === 'moon') {
      const tile = degToTileXY(lat, lon, 4);
      return `https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd/1.0.0/default/default028mm/${tile.z}/${tile.y}/${tile.x}.jpg`;
    } else {
      // mars
      const tile = degToTileXY(lat, lon, 5);
      return `https://trek.nasa.gov/tiles/Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m/1.0.0/default/default028mm/${tile.z}/${tile.y}/${tile.x}.jpg`;
    }
  }

  /* ==========================================================================
     NASA TREK & LEAFLET 2D GIS ENGINE
     ========================================================================== */

  function getNasaTrekCRS() {
    if (!window.L) return null;
    if (window._nasaTrekCRS) return window._nasaTrekCRS;

    window._nasaTrekCRS = L.extend({}, L.CRS.EPSG4326, {
      scale: function(zoom) {
        return 512 * Math.pow(2, zoom);
      },
      zoom: function(scale) {
        return Math.log(scale / 512) / Math.LN2;
      },
      distance: function(latlng1, latlng2) {
        return L.CRS.Earth.distance(latlng1, latlng2);
      }
    });

    return window._nasaTrekCRS;
  }

  function createTrekTileLayer(body, layerType) {
    if (!window.L) return null;
    const isEarth = body === 'earth';
    const isEquirectangular = !isEarth;

    let urlPattern = '';
    let maxNativeZ = 7;
    let maxZ = 8;
    let tileSize = 512;

    if (body === 'moon') {
      tileSize = 512;
      maxNativeZ = 7;
      maxZ = 8;
      if (layerType === 'topo') {
        urlPattern = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_LOLA_ClrShade_Global_128ppd_v04/1.0.0/default/default028mm/{z}/{y}/{x}.png';
      } else if (layerType === 'thermal') {
        urlPattern = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_Diviner_Global_Bolometric_Nighttime_Temp/1.0.0/default/default028mm/{z}/{y}/{x}.png';
      } else {
        urlPattern = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/{z}/{y}/{x}.jpg';
      }
    } else if (body === 'mars') {
      tileSize = 512;
      maxNativeZ = 7;
      maxZ = 8;
      if (layerType === 'topo') {
        urlPattern = 'https://trek.nasa.gov/tiles/Mars/EQ/Mars_MGS_MOLA_ClrShade_merge_global_463m/1.0.0/default/default028mm/{z}/{y}/{x}.jpg';
      } else if (layerType === 'thermal') {
        urlPattern = 'https://trek.nasa.gov/tiles/Mars/EQ/Mars_ODY_THEMIS_NightIR_ClrMerge_global_100m/1.0.0/default/default028mm/{z}/{y}/{x}.jpg';
      } else {
        urlPattern = 'https://trek.nasa.gov/tiles/Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m/1.0.0/default/default028mm/{z}/{y}/{x}.jpg';
      }
    } else {
      // earth
      tileSize = 256;
      maxNativeZ = 16;
      maxZ = 18;
      urlPattern = layerType === 'topo'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }

    const LayerClass = L.TileLayer.extend({
      getTileUrl: function(coords) {
        const z = coords.z;
        if (isEquirectangular) {
          const xTiles = Math.pow(2, z + 1);
          const yTiles = Math.pow(2, z);
          if (coords.x < 0 || coords.x >= xTiles || coords.y < 0 || coords.y >= yTiles) {
            return '';
          }
          return urlPattern
            .replace('{z}', z)
            .replace('{y}', coords.y)
            .replace('{x}', coords.x);
        } else {
          const maxTiles = Math.pow(2, z);
          if (coords.x < 0 || coords.x >= maxTiles || coords.y < 0 || coords.y >= maxTiles) {
            return '';
          }
          return urlPattern
            .replace('{z}', z)
            .replace('{y}', coords.y)
            .replace('{x}', coords.x);
        }
      }
    });

    return new LayerClass('', {
      tileSize: tileSize,
      minZoom: 0,
      maxZoom: maxZ,
      maxNativeZoom: maxNativeZ,
      noWrap: true,
      bounds: [[-90, -180], [90, 180]],
      crossOrigin: true
    });
  }

  function init2DMap(body, onSelect) {
    if (!window.L) return;
    const container = document.getElementById('map2D');
    if (!container) return;

    if (map2DInstance) {
      map2DInstance.remove();
      map2DInstance = null;
    }

    const isEarth = body === 'earth';
    const crs = isEarth ? L.CRS.EPSG3857 : getNasaTrekCRS();
    const maxLat = isEarth ? 85.0511 : 90.0;
    const minLat = isEarth ? -85.0511 : -90.0;

    const activeSite = isEarth ? currentEarthAnalogue : currentTargetSite;
    const initialZoom = activeSite ? (isEarth ? 3 : 1) : 0;

    map2DInstance = L.map('map2D', {
      crs: crs,
      center: activeSite ? [activeSite.lat, activeSite.lon] : [0, 0],
      zoom: initialZoom,
      minZoom: 0,
      maxZoom: isEarth ? 17 : 8,
      maxBounds: [[minLat - 5, -190], [maxLat + 5, 190]],
      maxBoundsViscosity: 0.9,
      worldCopyJump: false,
      zoomControl: false,
      attributionControl: false
    });

    if (window.ResizeObserver && !container._roAttached) {
      container._roAttached = true;
      const ro = new ResizeObserver(() => {
        if (map2DInstance && currentObservationMode === '2d') {
          map2DInstance.invalidateSize({ animate: false });
        }
      });
      ro.observe(container);
    }

    map2DCurrentLayer = createTrekTileLayer(body, currentLayerType);
    if (map2DCurrentLayer) map2DCurrentLayer.addTo(map2DInstance);

    map2DLandmarksLayer = L.layerGroup().addTo(map2DInstance);

    render2DLandmarks(body, onSelect);
    update2DSelectedMarker(activeSite);

    // Map click handler: probe coordinate
    map2DInstance.on('click', e => {
      const lat = e.latlng.lat;
      const lon = ((((e.latlng.lng + 180) % 360) + 360) % 360) - 180;

      if (lat < minLat || lat > maxLat) return;

      if (body === 'earth') {
        const custom = {
          name: `Earth [${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}]`,
          body: 'earth',
          lat, lon,
          features: { temp: 15, press: 1013, uv: 800, elev: 1.0, grain: 0.3, slope: 8 },
          desc: 'Custom terrestrial survey coordinate.'
        };
        currentEarthAnalogue = custom;
        update2DSelectedMarker(custom);
        updateEarthSidebar(custom, currentTargetSite);
        if (typeof onSelect === 'function') onSelect(custom);
      } else {
        const sampled = window.samplePlanetaryTelemetry ? window.samplePlanetaryTelemetry(body, lat, lon) : {};
        const custom = {
          name: `${body.toUpperCase()} [${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}]`,
          body: body,
          lat, lon,
          features: sampled,
          desc: `Analyzed planetary surface coordinate on ${body.toUpperCase()}. Telemetry synthesized from orbital models.`,
          ref_code: `${body.toUpperCase().slice(0, 3)}-LOC`
        };
        currentTargetSite = custom;
        currentMatches = window.computeLocalMatches ? window.computeLocalMatches(custom) : [];
        update2DSelectedMarker(custom);
        updatePlanetarySidebar(custom, currentMatches[0]);
        if (typeof onSelect === 'function') onSelect(custom);
      }
    });

    // Mouse coordinates readout on HUD
    map2DInstance.on('mousemove', e => {
      const hudCoords = document.getElementById('hudCoords');
      if (hudCoords) {
        const lat = e.latlng.lat;
        const lon = ((((e.latlng.lng + 180) % 360) + 360) % 360) - 180;
        hudCoords.textContent = `${Math.abs(lat).toFixed(3)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(3)}° ${lon >= 0 ? 'E' : 'W'}`;
      }
    });
  }

  function render2DLandmarks(body, onSelect) {
    if (!map2DLandmarksLayer || !window.L) return;
    map2DLandmarksLayer.clearLayers();

    const sites = body === 'earth'
      ? (currentMatches.length > 0 ? currentMatches : getSites('earth'))
      : getSites(body);

    sites.forEach((s) => {
      let iconHtml = '<div class="argal-landmark-dot"></div>';
      if (body === 'earth') {
        const score = s.score || 75;
        let color = '#f59e0b';
        if (score >= 80) color = '#10b981';
        else if (score >= 70) color = '#06b6d4';
        iconHtml = `<div class="argal-landmark-dot" style="background:${color}; box-shadow: 0 0 6px ${color};"></div>`;
      }

      const icon = L.divIcon({
        className: 'argal-landmark-wrapper',
        html: iconHtml,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      });

      const m = L.marker([s.lat, s.lon], { icon: icon }).addTo(map2DLandmarksLayer);
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (typeof onSelect === 'function') onSelect(s);
      });
    });
  }

  function update2DSelectedMarker(site) {
    if (!map2DInstance || !window.L) return;

    if (map2DSelectedMarker) {
      map2DSelectedMarker.remove();
      map2DSelectedMarker = null;
    }

    if (!site) return;

    const color = site.body === 'earth' ? '#10b981' : '#df8464';
    const pinHtml = `
      <div class="argal-map-pin">
        <div class="argal-map-pin-body" style="background:${color};">
          <div class="argal-map-pin-dot"></div>
        </div>
        <div class="argal-map-pin-pulse" style="border-color:${color};"></div>
      </div>
    `;

    const icon = L.divIcon({
      className: 'argal-pin-wrapper',
      html: pinHtml,
      iconSize: [28, 38],
      iconAnchor: [14, 38]
    });

    map2DSelectedMarker = L.marker([site.lat, site.lon], { icon: icon, zIndexOffset: 1000 }).addTo(map2DInstance);
    map2DInstance.panTo([site.lat, site.lon], { animate: true });
  }

  function fit2DGlobalBounds() {
    if (!map2DInstance || !window.L) return;
    map2DInstance.invalidateSize({ animate: false });
    if (currentBody === 'earth') {
      map2DInstance.fitBounds([[-70, -180], [75, 180]], {
        padding: [20, 20],
        maxZoom: 2,
        animate: false
      });
    } else {
      map2DInstance.setView([0, 0], 0, { animate: false });
    }
  }

  function apply2DView() {
    if (!map2DInstance || !window.L) return;
    map2DInstance.invalidateSize({ animate: false });
    const activeSite = currentBody === 'earth' ? currentEarthAnalogue : currentTargetSite;
    if (activeSite) {
      update2DSelectedMarker(activeSite);
      const targetZoom = currentBody === 'earth' ? 3 : 1;
      map2DInstance.setView([activeSite.lat, activeSite.lon], targetZoom, { animate: false });
    } else {
      update2DSelectedMarker(null);
      fit2DGlobalBounds();
    }
  }

  function setObservationMode(mode) {
    currentObservationMode = mode;
    const is2D = mode === '2d';

    const reticle = document.getElementById('globeReticleContainer');
    const map2D = document.getElementById('map2D');
    const btn3D = document.getElementById('btnMode3D');
    const btn2D = document.getElementById('btnMode2D');
    const compassEl = document.getElementById('globeCompass');
    const autoRotateBtn = document.getElementById('btnAutoRotate');

    if (is2D) {
      if (reticle) reticle.style.display = 'none';
      if (map2D) map2D.style.display = 'block';
      if (compassEl) compassEl.style.display = 'none';
      if (autoRotateBtn) autoRotateBtn.style.display = 'none';

      if (btn3D) {
        btn3D.className = 'px-2.5 h-7 rounded-full font-mono text-[10px] transition-colors cursor-pointer text-zinc-400 hover:text-white flex items-center gap-1 bg-transparent';
      }
      if (btn2D) {
        btn2D.className = 'px-2.5 h-7 rounded-full font-mono text-[10px] transition-colors cursor-pointer bg-brand text-black font-semibold flex items-center gap-1';
      }

      // Allow browser to perform reflow before Leaflet measures container
      requestAnimationFrame(() => {
        if (!map2DInstance) {
          init2DMap(currentBody, (s) => handleSiteSelect(s));
        } else {
          map2DInstance.invalidateSize({ animate: false });
        }
        apply2DView();

        setTimeout(() => {
          if (map2DInstance && currentObservationMode === '2d') {
            map2DInstance.invalidateSize({ animate: false });
          }
        }, 80);
      });
    } else {
      // 3D
      if (map2D) map2D.style.display = 'none';
      if (reticle) reticle.style.display = 'flex';
      if (compassEl) compassEl.style.display = 'flex';
      if (autoRotateBtn) autoRotateBtn.style.display = 'flex';

      if (btn3D) {
        btn3D.className = 'px-2.5 h-7 rounded-full font-mono text-[10px] transition-colors cursor-pointer bg-brand text-black font-semibold flex items-center gap-1';
      }
      if (btn2D) {
        btn2D.className = 'px-2.5 h-7 rounded-full font-mono text-[10px] transition-colors cursor-pointer text-zinc-400 hover:text-white flex items-center gap-1 bg-transparent';
      }

      window.dispatchEvent(new Event('resize'));
      if (globe && typeof globe.resize === 'function') {
        globe.resize();
      }

      const activeSite = currentBody === 'earth' ? currentEarthAnalogue : currentTargetSite;
      if (activeSite && globe) {
        globe.selectSite(activeSite);
      }
    }
  }

  // Synchronize comparison links, buttons, and state with selected area
  function updateComparisonLinks(targetSite, analogueSite) {
    const t = targetSite || currentTargetSite;
    const a = analogueSite || (currentBody === 'earth' ? currentEarthAnalogue : (currentMatches && currentMatches[0]));
    if (!t && !a) return;

    const targetBody = t ? (t.body || currentBody) : (currentBody === 'earth' ? 'mars' : currentBody);
    const targetName = t ? t.name : (targetBody === 'mars' ? 'Jezero Crater' : 'Shackleton Crater');
    const analogueName = a ? a.name : 'Lake Salda, Turkey';
    const latParam = t && t.lat !== undefined ? `&lat=${t.lat}` : '';
    const lonParam = t && t.lon !== undefined ? `&lon=${t.lon}` : '';
    const compUrl = `../comparison/comparison.html?target=${targetBody}|${encodeURIComponent(targetName)}&site=${encodeURIComponent(analogueName)}${latParam}${lonParam}`;
    const rankUrl = `../rankings/rankings.html?target=${targetBody}|${encodeURIComponent(targetName)}`;

    // Update all navigation links pointing to comparison.html
    document.querySelectorAll('a[href*="comparison.html"]').forEach(link => {
      link.href = compUrl;
    });

    // Update rankings links
    document.querySelectorAll('a[href*="rankings.html"]').forEach(link => {
      link.href = rankUrl;
    });

    // Update CTA compare button
    const btnCompare = document.getElementById('btnCompare');
    if (btnCompare) {
      if (currentBody === 'earth') {
        const nameToShow = a ? a.name : 'Selected Analogue';
        btnCompare.innerHTML = `<span>Compare with ${nameToShow} in Studio</span><span class="material-symbols-outlined text-[16px]">arrow_forward</span>`;
      } else {
        btnCompare.innerHTML = `<span>Compare ${targetName} &amp; Earth Terrains</span><span class="material-symbols-outlined text-[16px]">arrow_forward</span>`;
      }
    }

    const btnCardCompare = document.getElementById('btnCardCompare');
    if (btnCardCompare) {
      btnCardCompare.href = compUrl;
      btnCardCompare.classList.remove('hidden');
    }

    // Persist in sessionStorage for cross-page persistence
    try {
      if (t) sessionStorage.setItem('argal_selected_target', JSON.stringify(t));
      if (a) sessionStorage.setItem('argal_selected_analogue', JSON.stringify(a));
    } catch(e) {}
  }

  // Unified Site Selection Dispatcher
  function handleSiteSelect(site) {
    if (!site) return;

    if (currentBody === 'earth') {
      currentEarthAnalogue = site;
      globe?.selectSite(site);
      update2DSelectedMarker(site);
      updateEarthSidebar(site, currentTargetSite);
      renderEarthRankedList(currentMatches, (s) => handleSiteSelect(s));
      updateComparisonLinks(currentTargetSite, currentEarthAnalogue);
    } else {
      currentTargetSite = site;
      currentMatches = window.computeLocalMatches ? window.computeLocalMatches(site) : [];
      globe?.selectSite(site);
      update2DSelectedMarker(site);
      updatePlanetarySidebar(site, currentMatches[0]);
      setUrlParam('site', encodeURIComponent(site.name));

      const searchInput = document.getElementById('siteSearchInput');
      const clearBtn = document.getElementById('searchClearBtn');
      if (searchInput) searchInput.value = site.name;
      if (clearBtn) clearBtn.classList.remove('hidden');

      updateComparisonLinks(currentTargetSite, currentMatches[0]);
    }
  }

  /* ==========================================================================
     SIDEBAR TELEMETRY & VIEW UPDATERS
     ========================================================================== */

  function updatePlanetarySidebar(site, topAnalogue) {
    const isMars = currentBody === 'mars';
    const fallbackTexture = `../globe/${currentBody}.jpg`;
    const sidebarImage = document.getElementById('sidebarImage');
    const sidebarSensor = document.getElementById('sidebarSensor');
    const lockBadge = document.getElementById('sidebarLockBadge');

    // 1. Unselected / Global Survey Mode
    if (!site) {
      const refEl = document.getElementById('sidebarRef');
      if (refEl) refEl.textContent = currentBody.toUpperCase();
      if (lockBadge) lockBadge.textContent = 'GLOBAL SURVEY';

      const titleEl = document.getElementById('sidebarTitle');
      if (titleEl) titleEl.textContent = isMars ? 'Mars Global Survey' : 'Lunar Global Survey';

      const subEl = document.getElementById('sidebarSubtitle');
      if (subEl) subEl.textContent = 'Select a benchmark landmark from the search bar or click anywhere on the globe or 2D map to probe terrain and sample orbital telemetry.';

      const coordsEl = document.getElementById('sidebarCoords');
      if (coordsEl) coordsEl.textContent = 'COORD: GLOBAL ORBITAL PROJECTION';

      if (sidebarImage) {
        sidebarImage.src = fallbackTexture;
        sidebarImage.alt = `${currentBody} Global Mosaic`;
      }
      if (sidebarSensor) {
        sidebarSensor.textContent = isMars ? 'MRO MARCI GLOBAL MOSAIC' : 'LRO WAC GLOBAL MOSAIC';
      }

      // Default planetary mean metrics
      const slopeEl = document.getElementById('sidebarSlope');
      if (slopeEl) slopeEl.textContent = isMars ? '11.5°' : '14.2°';
      const grainEl = document.getElementById('sidebarGrain');
      if (grainEl) grainEl.textContent = isMars ? '0.25 mm' : '0.07 mm';
      const reliefEl = document.getElementById('sidebarRelief');
      if (reliefEl) reliefEl.textContent = isMars ? '3.2 km' : '2.8 km';
      const pressEl = document.getElementById('sidebarPress');
      if (pressEl) pressEl.textContent = isMars ? '6.1 mbar' : '0.0 mbar';
      const tempEl = document.getElementById('sidebarTemp');
      if (tempEl) tempEl.textContent = isMars ? '-63.0 °C' : '-130.0 °C';

      // Unset analogue card
      const matchScoreEl = document.getElementById('analogueScore');
      if (matchScoreEl) matchScoreEl.textContent = '--% MATCH';
      const matchBarEl = document.getElementById('analogueBar');
      if (matchBarEl) matchBarEl.style.width = '0%';
      const matchNameEl = document.getElementById('analogueName');
      if (matchNameEl) matchNameEl.textContent = 'Awaiting Target Selection';
      const matchCoordsEl = document.getElementById('analogueCoords');
      if (matchCoordsEl) matchCoordsEl.textContent = 'Select site on globe or map';
      const matchDescEl = document.getElementById('analogueDesc');
      if (matchDescEl) matchDescEl.textContent = 'Select a landmark or click the globe/map to calculate dual-subspace terrestrial analogue matches.';
      return;
    }

    // 2. Specific Site Selected Mode
    const refEl = document.getElementById('sidebarRef');
    if (refEl) {
      refEl.textContent = currentBody.toUpperCase();
    }
    if (lockBadge) lockBadge.textContent = 'ACTIVE LOCK';

    // Title & Subtitle
    const titleEl = document.getElementById('sidebarTitle');
    if (titleEl) titleEl.textContent = site.name;

    const subEl = document.getElementById('sidebarSubtitle');
    if (subEl) subEl.textContent = site.desc || `${currentBody.toUpperCase()} surface formation.`;

    // Coordinates
    const coordsEl = document.getElementById('sidebarCoords');
    if (coordsEl) {
      const latStr = `${Math.abs(site.lat).toFixed(3)}° ${site.lat >= 0 ? 'N' : 'S'}`;
      const lonStr = `${Math.abs(site.lon).toFixed(3)}° ${site.lon >= 0 ? 'E' : 'W'}`;
      coordsEl.textContent = `COORD: ${latStr}, ${lonStr}`;
    }

    // Remote Sensing Satellite Tile Image
    if (sidebarImage) {
      sidebarImage.src = getSiteImageUrl(site);
      sidebarImage.alt = `${site.name} Terrain Tile`;
    }
    if (sidebarSensor) {
      sidebarSensor.textContent = site.sensor || (isMars ? 'MRO HiRISE RAW · 0.25 M/PX' : 'LRO NAC RAW · 0.50 M/PX');
    }

    // Telemetry physical profile
    const f = site.features || {};
    const slopeEl = document.getElementById('sidebarSlope');
    if (slopeEl) slopeEl.textContent = `${(f.slope !== undefined ? f.slope : 12).toFixed(1)}°`;

    const grainEl = document.getElementById('sidebarGrain');
    if (grainEl) grainEl.textContent = `${(f.grain !== undefined ? f.grain : 0.2).toFixed(2)} mm`;

    const reliefEl = document.getElementById('sidebarRelief');
    if (reliefEl) reliefEl.textContent = `${(f.elev !== undefined ? f.elev : 2.5).toFixed(1)} km`;

    const pressEl = document.getElementById('sidebarPress');
    if (pressEl) {
      pressEl.textContent = currentBody === 'moon' ? '0.0 mbar' : `${(f.press !== undefined ? f.press : 6.1).toFixed(1)} mbar`;
    }

    const tempEl = document.getElementById('sidebarTemp');
    if (tempEl) tempEl.textContent = `${(f.temp !== undefined ? f.temp : -65).toFixed(1)} °C`;

    // Closest Earth Analogue Card
    if (topAnalogue) {
      const matchScoreEl = document.getElementById('analogueScore');
      if (matchScoreEl) matchScoreEl.textContent = `${topAnalogue.score}% MATCH`;

      const matchBarEl = document.getElementById('analogueBar');
      if (matchBarEl) matchBarEl.style.width = `${topAnalogue.score}%`;

      const matchNameEl = document.getElementById('analogueName');
      if (matchNameEl) matchNameEl.textContent = topAnalogue.name;

      const matchCoordsEl = document.getElementById('analogueCoords');
      if (matchCoordsEl) {
        const aLat = `${Math.abs(topAnalogue.lat).toFixed(2)}° ${topAnalogue.lat >= 0 ? 'N' : 'S'}`;
        const aLon = `${Math.abs(topAnalogue.lon).toFixed(2)}° ${topAnalogue.lon >= 0 ? 'E' : 'W'}`;
        matchCoordsEl.textContent = `${aLat}, ${aLon}`;
      }

      const matchDescEl = document.getElementById('analogueDesc');
      if (matchDescEl) {
        matchDescEl.textContent = topAnalogue.desc || 'Premier terrestrial planetary surface simulation terrain.';
      }
    }
  }

  function updateEarthSidebar(earthSite, targetRef) {
    const sidebarImage = document.getElementById('sidebarImage');
    const sidebarSensor = document.getElementById('sidebarSensor');
    const refEl = document.getElementById('sidebarRef');
    const titleEl = document.getElementById('sidebarTitle');
    const subEl = document.getElementById('sidebarSubtitle');
    const coordsEl = document.getElementById('sidebarCoords');
    const scoreBadge = document.getElementById('earthSiteScoreBadge');
    const terrainVal = document.getElementById('earthSubspaceTerrainVal');
    const terrainBar = document.getElementById('earthSubspaceTerrainBar');
    const teleVal = document.getElementById('earthSubspaceTelemetryVal');
    const teleBar = document.getElementById('earthSubspaceTelemetryBar');
    const rationaleList = document.getElementById('earthRationaleList');
    const slopeEl = document.getElementById('sidebarSlope');
    const grainEl = document.getElementById('sidebarGrain');
    const reliefEl = document.getElementById('sidebarRelief');
    const pressEl = document.getElementById('sidebarPress');
    const tempEl = document.getElementById('sidebarTemp');
    const targetRefName = document.getElementById('earthTargetRefName');

    if (!earthSite) {
      if (sidebarImage) {
        sidebarImage.src = '../globe/earth.png';
        sidebarImage.alt = 'Earth Global Mosaic';
      }
      if (sidebarSensor) {
        sidebarSensor.textContent = 'MODIS TERRA / AQUA GLOBAL MOSAIC';
      }
      if (refEl) {
        refEl.textContent = 'EARTH';
      }
      if (titleEl) {
        titleEl.textContent = 'Global Analogue Survey';
      }
      if (subEl) {
        subEl.textContent = 'Select an analogue site from the list or click anywhere on the globe or map.';
      }
      if (coordsEl) {
        coordsEl.textContent = 'COORD: GLOBAL ORBITAL PROJECTION';
      }
      if (scoreBadge) {
        scoreBadge.textContent = '--% MATCH';
        scoreBadge.className = 'font-mono text-[10px] font-bold text-zinc-400 px-2 py-0.5 bg-zinc-900 border border-zinc-800';
      }
      if (terrainVal) terrainVal.textContent = '--%';
      if (terrainBar) terrainBar.style.width = '0%';
      if (teleVal) teleVal.textContent = '--%';
      if (teleBar) teleBar.style.width = '0%';
      if (targetRefName && targetRef) {
        targetRefName.textContent = `${targetRef.body === 'mars' ? '🔴 Mars' : '⚪ Moon'} · ${targetRef.name}`;
      }
      if (rationaleList) {
        rationaleList.innerHTML = `
          <li class="flex items-start gap-2 text-zinc-400 text-[12px] py-1 border-b border-zinc-800/40">
            <span class="text-zinc-600 font-mono">•</span>
            <span>Awaiting analogue site selection to render mission test profiles.</span>
          </li>
        `;
      }
      if (slopeEl) slopeEl.textContent = '--°';
      if (grainEl) grainEl.textContent = '-- mm';
      if (reliefEl) reliefEl.textContent = '-- km';
      if (pressEl) pressEl.textContent = '1013 mbar';
      if (tempEl) tempEl.textContent = '15.0 °C';
      return;
    }

    // Remote Sensing Satellite Tile Image
    if (sidebarImage) {
      sidebarImage.src = getSiteImageUrl(earthSite);
      sidebarImage.alt = `${earthSite.name} Terrain Tile`;
    }
    if (sidebarSensor) {
      sidebarSensor.textContent = 'ESRI WORLD IMAGERY · HIGH-RES';
    }

    // Ref code
    if (refEl) {
      refEl.textContent = 'EARTH';
    }

    // Title & Subtitle
    if (titleEl) titleEl.textContent = earthSite.name;

    if (subEl) {
      const latStr = `${Math.abs(earthSite.lat).toFixed(2)}° ${earthSite.lat >= 0 ? 'N' : 'S'}`;
      const lonStr = `${Math.abs(earthSite.lon).toFixed(2)}° ${earthSite.lon >= 0 ? 'E' : 'W'}`;
      subEl.textContent = `Earth · (${latStr}, ${lonStr})`;
    }

    // Score badge & Rank tag
    if (scoreBadge) {
      scoreBadge.textContent = `${earthSite.score || 94}% MATCH`;
      scoreBadge.className = 'font-mono text-[10px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-950/60 border border-emerald-800/80';
    }

    // Subspace breakdown
    if (terrainVal) terrainVal.textContent = `${earthSite.terrain_score || 96}%`;
    if (terrainBar) terrainBar.style.width = `${earthSite.terrain_score || 96}%`;

    if (teleVal) teleVal.textContent = `${earthSite.telemetry_score || 88}%`;
    if (teleBar) teleBar.style.width = `${earthSite.telemetry_score || 88}%`;

    // Coordinates display
    if (coordsEl) {
      const latStr = `${Math.abs(earthSite.lat).toFixed(3)}° ${earthSite.lat >= 0 ? 'N' : 'S'}`;
      const lonStr = `${Math.abs(earthSite.lon).toFixed(3)}° ${earthSite.lon >= 0 ? 'E' : 'W'}`;
      coordsEl.textContent = `COORD: ${latStr}, ${lonStr}`;
    }

    // Rationale list
    if (rationaleList) {
      const profile = (window.EARTH_ANALOGUE_MISSION_PROFILES || {})[earthSite.name] || {};
      const subs = profile.subsystems_tested || [
        'Wheel grouser traction and slope climbing stability',
        'Autonomous visual odometry under harsh lighting',
        'Percussive rock core drilling and caching'
      ];
      rationaleList.innerHTML = subs.map(s => `
        <li class="flex items-start gap-2 text-zinc-300 text-[12px] py-1 border-b border-zinc-800/40">
          <span class="text-emerald-400 font-mono">✓</span>
          <span>${s}</span>
        </li>
      `).join('');
    }

    // Physical profile metrics & Deltas
    const eF = earthSite.features || {};
    const tF = (targetRef && targetRef.features) ? targetRef.features : { slope: 12, grain: 0.2, elev: 2.5, press: 6.1, temp: -65, uv: 590 };

    if (slopeEl) slopeEl.textContent = `${(eF.slope || 10).toFixed(1)}° (Δ${Math.abs((eF.slope || 10) - (tF.slope || 12)).toFixed(1)}°)`;

    if (grainEl) grainEl.textContent = `${(eF.grain || 0.3).toFixed(2)} mm`;

    if (reliefEl) reliefEl.textContent = `${(eF.elev || 1.8).toFixed(1)} km`;

    if (pressEl) pressEl.textContent = `${(eF.press || 1013).toFixed(0)} mbar (Δ${Math.abs((eF.press || 1013) - (tF.press || 6.1)).toFixed(0)} mbar)`;

    if (tempEl) tempEl.textContent = `${(eF.temp || 15).toFixed(1)} °C (Δ${Math.abs((eF.temp || 15) - (tF.temp || -65)).toFixed(1)}°C)`;

    // Matched Target Name Pill
    if (targetRefName && targetRef) {
      targetRefName.textContent = `${targetRef.body === 'mars' ? '🔴 Mars' : '⚪ Moon'} · ${targetRef.name}`;
    }
  }

  function renderEarthRankedList(matches, onSelect) {
    const listEl = document.getElementById('earthRankedList');
    if (!listEl) return;

    listEl.innerHTML = (matches || []).map((site, idx) => {
      const isPicked = currentEarthAnalogue && currentEarthAnalogue.name === site.name;
      const score = site.score || 75;

      let scoreBadgeClass = 'text-amber-400 bg-amber-950/60 border-amber-800/80';
      if (score >= 80) scoreBadgeClass = 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80';
      else if (score >= 70) scoreBadgeClass = 'text-cyan-400 bg-cyan-950/60 border-cyan-800/80';

      return `
        <div class="analogue-item p-3 border rounded-sm cursor-pointer transition-all ${
          isPicked
            ? 'bg-brand/15 border-brand shadow-lg'
            : 'bg-zinc-950/60 border-zinc-800/80 hover:bg-zinc-900/60 hover:border-zinc-700'
        }" data-name="${site.name}">
          <div class="flex items-center justify-between mb-1">
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs font-bold text-brand">#${idx + 1}</span>
              <span class="font-sans text-[13px] font-semibold text-white">${site.name}</span>
            </div>
            <span class="font-mono text-[10px] font-bold px-1.5 py-0.5 border ${scoreBadgeClass}">
              ${score}%
            </span>
          </div>
          <p class="font-sans text-[11px] text-zinc-400 line-clamp-2 mb-2 leading-relaxed">${site.desc || 'Terrestrial surface analogue.'}</p>
          <div class="flex items-center justify-between font-mono text-[10px] text-zinc-500 pt-1 border-t border-zinc-800/40">
            <span>Terrain: <strong class="text-zinc-300">${site.terrain_score || 90}%</strong></span>
            <span>Telemetry: <strong class="text-zinc-300">${site.telemetry_score || 80}%</strong></span>
            <span>${Math.abs(site.lat).toFixed(1)}°${site.lat >= 0 ? 'N' : 'S'}, ${Math.abs(site.lon).toFixed(1)}°${site.lon >= 0 ? 'E' : 'W'}</span>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.analogue-item').forEach(el => {
      el.addEventListener('click', () => {
        const name = el.dataset.name;
        const found = (matches || []).find(s => s.name === name);
        if (found && typeof onSelect === 'function') {
          onSelect(found);
        }
      });
    });
  }

  // Autocomplete search bar with clear button, uploaded locations list and selection reset
  function initSearchBar(body, onSelect) {
    const searchInput = document.getElementById('siteSearchInput');
    if (!searchInput) return;

    const sites = getSites(body);
    const locationsBtn = document.getElementById('searchLocationsBtn');
    const parent = searchInput.parentElement;
    const container = (locationsBtn && locationsBtn.parentElement) || parent;
    if (container && !container.classList.contains('relative')) {
      container.classList.add('relative');
    }

    let clearBtn = document.getElementById('searchClearBtn');
    if (!clearBtn) {
      clearBtn = document.createElement('button');
      clearBtn.id = 'searchClearBtn';
      clearBtn.type = 'button';
      clearBtn.className = 'absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center text-zinc-400 hover:text-white font-mono text-[11px] rounded-full cursor-pointer hidden z-20';
      clearBtn.title = 'Clear selection';
      clearBtn.innerHTML = '✕';
      parent.appendChild(clearBtn);
    }

    let dropdown = document.getElementById('searchDropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'searchDropdown';
      dropdown.className = 'absolute top-full right-0 w-80 sm:w-96 mt-2 max-h-84 overflow-y-auto border border-zinc-700 rounded shadow-2xl z-[100] hidden divide-y divide-zinc-800';
      container.appendChild(dropdown);
    }
    dropdown.style.cssText = 'background-color: #0c0d12 !important; opacity: 1 !important; z-index: 100 !important;';

    function clearSelection(keepDropdownOpen = false) {
      searchInput.value = '';
      clearBtn.classList.add('hidden');
      if (!keepDropdownOpen) {
        dropdown.classList.add('hidden');
      }
      currentTargetSite = null;

      if (globe) {
        globe.selectSite(null);
      }
      update2DSelectedMarker(null);
      setUrlParam('site', null);

      if (body === 'earth') {
        currentEarthAnalogue = null;
        updateEarthSidebar(null, currentTargetSite);
      } else {
        updatePlanetarySidebar(null, null);
      }

      // Reset comparison links back to default
      document.querySelectorAll('a[href*="comparison.html"]').forEach(link => {
        link.href = '../comparison/comparison.html';
      });
      try {
        sessionStorage.removeItem('argal_selected_target');
        sessionStorage.removeItem('argal_selected_analogue');
      } catch(e) {}

      const btnCompare = document.getElementById('btnCompare');
      if (btnCompare) {
        if (body === 'earth') {
          btnCompare.innerHTML = `<span>Open Full Comparison in Studio ↗</span>`;
        } else {
          btnCompare.innerHTML = `<span>Compare ${body === 'mars' ? 'Mars' : 'Moon'} &amp; Earth Terrains</span><span class="material-symbols-outlined text-[16px]">arrow_forward</span>`;
        }
      }

      const btnCardCompare = document.getElementById('btnCardCompare');
      if (btnCardCompare) {
        btnCardCompare.href = '../comparison/comparison.html';
        btnCardCompare.classList.add('hidden');
      }

      if (keepDropdownOpen) {
        renderLocationsList(sites, true);
      }
    }

    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearSelection(true);
      searchInput.focus();
    });

    function renderLocationsList(items, isFullList, query = '') {
      if (!items || items.length === 0) {
        dropdown.innerHTML = `
          <div class="p-4 text-center space-y-2">
            <div class="text-[11px] text-zinc-400 font-mono">No matching locations found for "${query}"</div>
            <button type="button" id="btnShowAllUploaded" class="px-3 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-brand text-[10px] font-mono rounded cursor-pointer transition-colors">
              Show all ${sites.length} uploaded locations
            </button>
          </div>
        `;
        const btnShowAll = dropdown.querySelector('#btnShowAllUploaded');
        if (btnShowAll) {
          btnShowAll.addEventListener('click', (e) => {
            e.stopPropagation();
            searchInput.value = '';
            clearBtn.classList.add('hidden');
            renderLocationsList(sites, true);
            searchInput.focus();
          });
        }
        dropdown.classList.remove('hidden');
        return;
      }

      const headerHtml = isFullList ? `
        <div class="px-3 py-2.5 border-b border-zinc-800 flex items-center justify-between sticky top-0 z-10" style="background-color: #14151b !important; opacity: 1 !important;">
          <div class="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-100 font-semibold">
            <span class="w-2 h-2 rounded-full bg-brand"></span>
            <span>UPLOADED LOCATIONS</span>
          </div>
          <span class="font-mono text-[9px] text-brand-light font-medium bg-[#221c15] border border-brand/40 px-2 py-0.5 rounded">${items.length} SITES</span>
        </div>
      ` : `
        <div class="px-3 py-2.5 border-b border-zinc-800 flex items-center justify-between sticky top-0 z-10" style="background-color: #14151b !important; opacity: 1 !important;">
          <span class="font-mono text-[10px] uppercase tracking-wider text-zinc-200 font-medium">SEARCH RESULTS (${items.length})</span>
          <button type="button" id="btnShowAllUploaded" class="font-mono text-[9px] text-brand hover:underline cursor-pointer bg-transparent border-0 p-0 font-medium">View All Uploaded (${sites.length}) →</button>
        </div>
      `;

      const itemsHtml = items.map(s => `
        <div class="search-item px-3 py-2.5 cursor-pointer transition-colors border-b border-zinc-800/80" style="background-color: #0c0d12 !important; opacity: 1 !important;" data-name="${s.name}">
          <div class="flex items-center justify-between gap-2">
            <div class="font-sans text-[12px] text-white font-medium flex items-center gap-1.5 truncate">
              <span class="text-brand text-[10px]">●</span>
              <span class="truncate">${s.name}</span>
            </div>
            <span class="font-mono text-[9px] text-brand-light bg-[#171821] px-1.5 py-0.5 rounded border border-zinc-700 shrink-0">${s.ref_code || (s.body ? s.body.toUpperCase().slice(0,3) : '')}</span>
          </div>
          <div class="flex items-center justify-between font-mono text-[10px] text-zinc-400 pt-1">
            <span>${Math.abs(s.lat).toFixed(2)}°${s.lat >= 0 ? 'N' : 'S'}, ${Math.abs(s.lon).toFixed(2)}°${s.lon >= 0 ? 'E' : 'W'}</span>
            ${s.featured ? '<span class="text-[9px] text-amber-400 font-sans font-medium">★ Benchmark Target</span>' : ''}
          </div>
          ${s.desc ? `<div class="font-sans text-[11px] text-zinc-400 truncate pt-1 leading-tight">${s.desc}</div>` : ''}
        </div>
      `).join('');

      dropdown.innerHTML = headerHtml + itemsHtml;

      const btnShowAll = dropdown.querySelector('#btnShowAllUploaded');
      if (btnShowAll) {
        btnShowAll.addEventListener('click', (e) => {
          e.stopPropagation();
          searchInput.value = '';
          clearBtn.classList.add('hidden');
          renderLocationsList(sites, true);
          searchInput.focus();
        });
      }

      dropdown.querySelectorAll('.search-item').forEach(item => {
        item.addEventListener('mouseenter', () => {
          item.style.setProperty('background-color', '#1c1d27', 'important');
        });
        item.addEventListener('mouseleave', () => {
          item.style.setProperty('background-color', '#0c0d12', 'important');
        });
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          const name = item.dataset.name;
          const s = sites.find(x => x.name === name);
          if (s && typeof onSelect === 'function') {
            searchInput.value = s.name;
            clearBtn.classList.remove('hidden');
            dropdown.classList.add('hidden');
            onSelect(s);
          }
        });
      });

      dropdown.classList.remove('hidden');
    }

    function filterAndRender(query) {
      const q = (query || '').trim();
      if (!q) {
        clearBtn.classList.add('hidden');
        renderLocationsList(sites, true);
        return;
      }

      clearBtn.classList.remove('hidden');
      const lowerQ = q.toLowerCase();
      const filtered = sites.filter(s => s.name.toLowerCase().includes(lowerQ) || (s.desc && s.desc.toLowerCase().includes(lowerQ)));
      renderLocationsList(filtered, false, q);
    }

    searchInput.addEventListener('input', e => filterAndRender(e.target.value));
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) {
        filterAndRender(searchInput.value);
      } else {
        renderLocationsList(sites, true);
      }
    });

    if (locationsBtn) {
      locationsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!dropdown.classList.contains('hidden')) {
          dropdown.classList.add('hidden');
        } else {
          searchInput.value = '';
          clearBtn.classList.add('hidden');
          renderLocationsList(sites, true);
        }
      });
    }

    document.addEventListener('click', e => {
      const isInside = searchInput.contains(e.target) || 
                       dropdown.contains(e.target) || 
                       clearBtn.contains(e.target) || 
                       (locationsBtn && locationsBtn.contains(e.target));
      if (!isInside) {
        dropdown.classList.add('hidden');
      }
    });

    window.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
        renderLocationsList(sites, true);
      } else if (e.key === 'Escape' && (document.activeElement === searchInput || !dropdown.classList.contains('hidden'))) {
        dropdown.classList.add('hidden');
        searchInput.blur();
      }
    });
  }

  // Spectral layer button switcher
  function initLayerButtons() {
    const layerButtons = document.querySelectorAll('footer button[type="button"]');
    layerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        layerButtons.forEach(b => {
          b.classList.remove('border-brand', 'text-white');
          b.classList.add('border-transparent', 'text-zinc-400');
        });
        btn.classList.remove('border-transparent', 'text-zinc-400');
        btn.classList.add('border-brand', 'text-white');

        const layerType = btn.dataset.layer || (btn.id === 'btnLayerTopo' ? 'topo' : (btn.id === 'btnLayerThermal' ? 'thermal' : 'visible'));
        currentLayerType = layerType;

        if (globe) {
          globe.setLayer(currentLayerType);
        }

        if (map2DInstance && window.L) {
          if (map2DCurrentLayer) map2DCurrentLayer.remove();
          map2DCurrentLayer = createTrekTileLayer(currentBody, currentLayerType);
          if (map2DCurrentLayer) map2DCurrentLayer.addTo(map2DInstance);
        }
      });
    });
  }

  // Floating controls: Mode Switch, Zoom, Recenter, AutoRotate, Landmarks toggle, Compass
  function initFloatingControls() {
    const btnZoomIn = document.getElementById('btnZoomIn');
    const btnZoomOut = document.getElementById('btnZoomOut');
    const btnResetGlobe = document.getElementById('btnResetGlobe');
    const btnAutoRotate = document.getElementById('btnAutoRotate');
    const btnToggleLandmarks = document.getElementById('btnToggleLandmarks');
    const globeCompass = document.getElementById('globeCompass');

    const btnMode3D = document.getElementById('btnMode3D');
    const btnMode2D = document.getElementById('btnMode2D');

    if (btnMode3D) btnMode3D.addEventListener('click', () => setObservationMode('3d'));
    if (btnMode2D) btnMode2D.addEventListener('click', () => setObservationMode('2d'));

    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => {
        if (currentObservationMode === '2d' && map2DInstance) {
          map2DInstance.zoomIn();
        } else {
          globe?.zoomIn();
        }
      });
    }

    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => {
        if (currentObservationMode === '2d' && map2DInstance) {
          map2DInstance.zoomOut();
        } else {
          globe?.zoomOut();
        }
      });
    }

    if (btnResetGlobe) {
      btnResetGlobe.addEventListener('click', () => {
        if (currentObservationMode === '2d' && map2DInstance) {
          fit2DGlobalBounds();
        } else {
          globe?.resetOrientation();
        }
      });
    }

    if (btnAutoRotate) {
      btnAutoRotate.addEventListener('click', () => {
        if (!globe) return;
        const state = globe.toggleAutoRotate();
        btnAutoRotate.classList.toggle('bg-brand/20', state);
        btnAutoRotate.classList.toggle('text-brand-light', state);
      });
    }

    if (btnToggleLandmarks) {
      btnToggleLandmarks.addEventListener('click', () => {
        if (!globe) return;
        const state = globe.toggleLandmarks();
        const textEl = document.getElementById('landmarkToggleText');
        if (textEl) {
          textEl.textContent = state ? 'Location: ON' : 'Location: OFF';
        }
        btnToggleLandmarks.classList.toggle('text-brand-light', state);
        btnToggleLandmarks.classList.toggle('border-brand', state);

        if (map2DLandmarksLayer) {
          if (state) {
            render2DLandmarks(currentBody, (s) => handleSiteSelect(s));
          } else {
            map2DLandmarksLayer.clearLayers();
          }
        }
      });
    }

    if (globeCompass) {
      globeCompass.addEventListener('click', () => globe?.resetOrientation());
    }
  }

  // Export Comparison Dossier Markdown
  function exportComparisonDossier(targetSite, earthSite) {
    if (!targetSite || !earthSite) return;

    const comp = window.getEarthAnalogueComparison
      ? window.getEarthAnalogueComparison(targetSite, earthSite, earthSite.score || 94)
      : null;

    const content = `# ARGAL Planetary Analogue Mission Dossier\n\n` +
      `**Planetary Target:** ${targetSite.name} (${(targetSite.body || 'mars').toUpperCase()})\n` +
      `**Terrestrial Analogue:** ${earthSite.name} (EARTH)\n` +
      `**Match Score:** ${comp?.match_score || earthSite.score || 94}%\n` +
      `**Generated:** ${new Date().toISOString()}\n\n` +
      `## 1. Quick Scientific Summary\n` +
      `- **Similarities:** ${comp?.quick_review?.similarities_brief || 'High morphological alignment.'}\n` +
      `- **Discrepancies:** ${comp?.quick_review?.unmatched_brief || 'Atmospheric & gravitational deltas.'}\n` +
      `- **Rover Suitability:** ${comp?.quick_review?.rover_brief || 'Optimal mobility testbed.'}\n` +
      `- **Recommended Field Protocols:** ${comp?.quick_review?.test_brief || 'Drill & traction benchmark.'}\n\n` +
      `## 2. Environmental Telemetry Comparison\n` +
      `| Parameter | Target (${targetSite.name}) | Analogue (${earthSite.name}) | Delta |\n` +
      `|---|---|---|---|\n` +
      (window.ARGAL_FEATURES || [
        { key: 'slope', label: 'Slope Incline', unit: '°' },
        { key: 'grain', label: 'Grain Size', unit: 'mm' },
        { key: 'elev', label: 'Topographic Relief', unit: 'km' },
        { key: 'press', label: 'Ambient Pressure', unit: 'mbar' },
        { key: 'temp', label: 'Surface Temperature', unit: '°C' },
        { key: 'uv', label: 'Solar / UV Flux', unit: 'W/m²' }
      ]).map(f => {
        const tVal = targetSite.features?.[f.key] ?? 'N/A';
        const eVal = earthSite.features?.[f.key] ?? 'N/A';
        const d = (typeof tVal === 'number' && typeof eVal === 'number') ? Math.abs(tVal - eVal).toFixed(1) : 'N/A';
        return `| ${f.label} | ${tVal} ${f.unit} | ${eVal} ${f.unit} | Δ ${d} ${f.unit} |`;
      }).join('\n') +
      `\n\n## 3. Rover Subsystems Validated\n` +
      (comp?.detailed_comparison?.rover_compatibility?.subsystems_tested || []).map(s => `- ${s}`).join('\n') +
      `\n\n## 4. Pre-Mission Field Protocols\n` +
      (comp?.detailed_comparison?.pre_mission_experiments?.protocols || []).map(p => `### ${p.title}\n- **Objective:** ${p.objective || p.method}\n- **Method:** ${p.method || p.desc}\n- **Flight Relevance:** ${p.flight_relevance || p.expected_outcome}\n`).join('\n') +
      `\n## Target Description\n${targetSite.desc || 'N/A'}\n\n` +
      `## Analogue Description\n${earthSite.desc || 'N/A'}\n`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ARGAL_Dossier_${targetSite.name.replace(/\s+/g, '_')}_vs_${earthSite.name.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Full Comparison Modal (Quick Preview)
  function showComparisonModal(targetSite, earthSite, matchScore) {
    let modal = document.getElementById('comparisonModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'comparisonModal';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto';
      document.body.appendChild(modal);
    }

    const t = targetSite || currentTargetSite || (getSites('mars')[0]) || { name: 'Jezero Crater', body: 'mars', features: { temp: -65, press: 6.1, uv: 590, elev: 2.5, grain: 0.2, slope: 12 } };
    const e = earthSite || currentEarthAnalogue || (getSites('earth')[0]) || { name: 'Lake Salda, Turkey', features: { temp: 15, press: 880, uv: 950, elev: 1.2, grain: 0.3, slope: 10 } };
    const score = matchScore || e.score || 94;

    const comp = window.getEarthAnalogueComparison ? window.getEarthAnalogueComparison(t, e, score) : null;

    const tF = t.features || {};
    const eF = e.features || {};

    modal.innerHTML = `
      <div class="relative w-full max-w-4xl bg-[#0a0a0c] border border-zinc-800 rounded-sm shadow-2xl p-6 sm:p-8 flex flex-col space-y-6 my-auto text-zinc-200">
        <!-- Header -->
        <div class="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div>
            <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
              <span>PRE-MISSION CROSS-BODY TESTBED DOSSIER</span>
              <span class="text-zinc-600">/</span>
              <span class="text-zinc-400">FLIGHT CERTIFICATION</span>
            </div>
            <h2 class="font-sans text-[22px] font-bold text-white pt-1">
              ${t.name} (${(t.body || 'mars').toUpperCase()}) ⇄ ${e.name}
            </h2>
          </div>
          <button type="button" id="btnCloseCompModal" class="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-white font-mono text-sm border border-zinc-800 rounded-full hover:bg-zinc-800 transition-colors">✕</button>
        </div>

        <!-- KPI Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3 bg-zinc-950 border border-zinc-800/80 rounded-sm">
            <span class="block font-mono text-[10px] uppercase text-zinc-400">Scenario Fidelity</span>
            <span class="font-mono text-xl font-bold text-emerald-400">${score}%</span>
            <span class="block font-sans text-[11px] text-zinc-400 pt-0.5">Dual-subspace rank #1</span>
          </div>
          <div class="p-3 bg-zinc-950 border border-zinc-800/80 rounded-sm">
            <span class="block font-mono text-[10px] uppercase text-zinc-400">Atmospheric Delta</span>
            <span class="font-mono text-xl font-bold text-white">Δ ${Math.abs((eF.press || 1013) - (tF.press || 6.1)).toFixed(0)} mbar</span>
            <span class="block font-sans text-[11px] text-zinc-400 pt-0.5">Vacuum barrier</span>
          </div>
          <div class="p-3 bg-zinc-950 border border-zinc-800/80 rounded-sm">
            <span class="block font-mono text-[10px] uppercase text-zinc-400">Rover Traversability</span>
            <span class="font-mono text-xl font-bold text-emerald-400">${comp?.quick_review?.rover_score || 93} / 100</span>
            <span class="block font-sans text-[11px] text-zinc-400 pt-0.5">High Mobility Validated</span>
          </div>
          <div class="p-3 bg-zinc-950 border border-zinc-800/80 rounded-sm">
            <span class="block font-mono text-[10px] uppercase text-zinc-400">Field Simulation</span>
            <span class="font-mono text-xl font-bold text-brand-light">${Math.min(98, score + 4)}%</span>
            <span class="block font-sans text-[11px] text-zinc-400 pt-0.5">Field Test Readiness</span>
          </div>
        </div>

        <!-- 2-Column Summary Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-4 bg-zinc-950 border border-zinc-800/80 rounded-sm space-y-2">
            <h3 class="font-sans text-[13px] uppercase tracking-wider font-semibold text-emerald-400 flex items-center gap-1.5">
              <span>●</span>
              <span>Geomorphological Alignments</span>
            </h3>
            <p class="font-sans text-[12px] text-zinc-300 leading-relaxed">
              ${comp?.quick_review?.similarities_brief || 'Sublacustrine shorelines and hydromagnesite beaches provide authentic soil mechanics.'}
            </p>
          </div>
          <div class="p-4 bg-zinc-950 border border-zinc-800/80 rounded-sm space-y-2">
            <h3 class="font-sans text-[13px] uppercase tracking-wider font-semibold text-amber-400 flex items-center gap-1.5">
              <span>▲</span>
              <span>Physical Discrepancies &amp; Workarounds</span>
            </h3>
            <p class="font-sans text-[12px] text-zinc-300 leading-relaxed">
              ${comp?.quick_review?.unmatched_brief || 'Gravity disparity requires lightweight surrogate chassis.'}
            </p>
          </div>
        </div>

        <!-- Modal Actions -->
        <div class="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800">
          <div class="flex items-center gap-3">
            <a href="../comparison/comparison.html?target=${(t.body || 'mars')}|${encodeURIComponent(t.name)}&site=${encodeURIComponent(e.name)}" class="px-5 py-2.5 bg-brand hover:bg-brand-light text-black font-sans text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer flex items-center gap-2">
              <span>Open in Comparison Studio</span>
              <span class="font-mono">↗</span>
            </a>
            <button type="button" id="btnModalExport" class="px-4 py-2 border border-zinc-700 text-zinc-300 hover:text-white font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer">
              Export Dossier ↓
            </button>
          </div>
          <button type="button" id="btnModalClose" class="px-4 py-2 border border-zinc-800 text-zinc-400 hover:text-white font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer">
            Close Esc
          </button>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');

    const closeModal = () => modal.classList.add('hidden');
    document.getElementById('btnCloseCompModal')?.addEventListener('click', closeModal);
    document.getElementById('btnModalClose')?.addEventListener('click', closeModal);
    document.getElementById('btnModalExport')?.addEventListener('click', () => exportComparisonDossier(t, e));

    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeModal();
        window.removeEventListener('keydown', onKey);
      }
    };
    window.addEventListener('keydown', onKey);
  }

  // Comparison Studio Page Controller
  function initComparisonPage() {
    const marsSites = getSites('mars');
    const moonSites = getSites('moon');
    const earthSites = getSites('earth');

    const urlTarget = getUrlParam('target');
    const urlSite = getUrlParam('site');

    let activeTarget = null;
    let activeAnalogue = null;

    if (urlTarget) {
      const [body, name] = urlTarget.includes('|') ? urlTarget.split('|') : ['mars', urlTarget];
      const validBody = (body || 'mars').toLowerCase();
      const decodedName = decodeURIComponent(name || '').trim();
      const sitesForBody = getSites(validBody);
      const found = sitesForBody.find(s => s.name.toLowerCase() === decodedName.toLowerCase());
      if (found) {
        activeTarget = found;
      } else {
        // Try sessionStorage
        let storedTarget = null;
        try { storedTarget = JSON.parse(sessionStorage.getItem('argal_selected_target')); } catch(e) {}
        if (storedTarget && storedTarget.name && storedTarget.name.toLowerCase() === decodedName.toLowerCase()) {
          activeTarget = storedTarget;
        } else {
          // Reconstruct custom or probed coordinate
          const latParam = getUrlParam('lat');
          const lonParam = getUrlParam('lon');
          let parsedLat = latParam !== null && latParam !== '' ? parseFloat(latParam) : null;
          let parsedLon = lonParam !== null && lonParam !== '' ? parseFloat(lonParam) : null;
          if (parsedLat === null || isNaN(parsedLat) || parsedLon === null || isNaN(parsedLon)) {
            const m = decodedName.match(/\[([0-9.]+)°([NS]),\s*([0-9.]+)°([EW])\]/i);
            if (m) {
              parsedLat = parseFloat(m[1]) * (m[2].toUpperCase() === 'S' ? -1 : 1);
              parsedLon = parseFloat(m[3]) * (m[4].toUpperCase() === 'W' ? -1 : 1);
            } else {
              parsedLat = 0;
              parsedLon = 0;
            }
          }
          const sampled = window.samplePlanetaryTelemetry ? window.samplePlanetaryTelemetry(validBody, parsedLat, parsedLon) : {};
          activeTarget = {
            name: decodedName,
            body: validBody,
            lat: parsedLat,
            lon: parsedLon,
            features: sampled,
            desc: `Analyzed planetary surface coordinate on ${validBody.toUpperCase()}. Telemetry synthesized from orbital models.`,
            ref_code: `${validBody.toUpperCase().slice(0, 3)}-LOC`
          };
        }
      }
    } else {
      // Check if user previously selected a target in this session
      try {
        const stored = JSON.parse(sessionStorage.getItem('argal_selected_target'));
        if (stored && stored.name) {
          const foundS = getSites(stored.body || 'mars').find(s => s.name.toLowerCase() === stored.name.toLowerCase());
          activeTarget = foundS || stored;
        }
      } catch(e) {}
    }

    if (!activeTarget) {
      activeTarget = marsSites[0];
    }

    try {
      sessionStorage.setItem('argal_selected_target', JSON.stringify(activeTarget));
    } catch(e) {}

    let matches = window.computeLocalMatches ? window.computeLocalMatches(activeTarget) : earthSites;

    if (urlSite) {
      const decodedSite = decodeURIComponent(urlSite).trim().toLowerCase();
      const foundA = earthSites.find(s => s.name.toLowerCase() === decodedSite) || matches.find(s => s.name.toLowerCase() === decodedSite);
      if (foundA) activeAnalogue = foundA;
    }
    if (!activeAnalogue) {
      try {
        const storedA = JSON.parse(sessionStorage.getItem('argal_selected_analogue'));
        if (storedA && storedA.name) {
          activeAnalogue = matches.find(s => s.name.toLowerCase() === storedA.name.toLowerCase()) || earthSites.find(s => s.name.toLowerCase() === storedA.name.toLowerCase());
        }
      } catch(e) {}
    }
    if (!activeAnalogue) {
      activeAnalogue = matches[0] || earthSites[0];
    }

    try {
      sessionStorage.setItem('argal_selected_analogue', JSON.stringify(activeAnalogue));
    } catch(e) {}

    const originSelect = document.getElementById('compOriginSelect');
    const targetSelect = document.getElementById('compTargetSelect');
    const siteABody = document.getElementById('compSiteABody');
    const siteBBody = document.getElementById('compSiteBBody');

    function populateOriginSelect() {
      if (!originSelect) return;
      const isCustomTarget = !marsSites.some(s => s.name === activeTarget.name) && !moonSites.some(s => s.name === activeTarget.name);
      originSelect.innerHTML = `
        ${isCustomTarget ? `
          <optgroup label="Probed Planetary Area">
            <option value="${activeTarget.body}|${activeTarget.name}" selected>📍 ${activeTarget.name} (${(activeTarget.body || 'mars').toUpperCase()})</option>
          </optgroup>
        ` : ''}
        <optgroup label="Mars Target Regions (${marsSites.length})">
          ${marsSites.map(s => `<option value="mars|${s.name}" ${activeTarget.name === s.name && activeTarget.body === 'mars' ? 'selected' : ''}>${s.name} (Mars)</option>`).join('')}
        </optgroup>
        <optgroup label="Moon Target Regions (${moonSites.length})">
          ${moonSites.map(s => `<option value="moon|${s.name}" ${activeTarget.name === s.name && activeTarget.body === 'moon' ? 'selected' : ''}>${s.name} (Moon)</option>`).join('')}
        </optgroup>
      `;
      originSelect.value = `${activeTarget.body || 'mars'}|${activeTarget.name}`;
    }

    function populateTargetSelect() {
      if (!targetSelect) return;
      if (!matches.some(m => m.name === activeAnalogue.name)) {
        matches.unshift(activeAnalogue);
      }
      targetSelect.innerHTML = matches.map(e => `
        <option value="${e.name}" ${activeAnalogue.name === e.name ? 'selected' : ''}>${e.name} (${e.score || 75}% Match)</option>
      `).join('');
      targetSelect.value = activeAnalogue.name;
    }

    function renderComparisonView() {
      if (siteABody) {
        siteABody.textContent = (activeTarget.body || 'mars').toUpperCase();
        siteABody.className = 'font-mono text-[10px] uppercase tracking-[0.18em] text-brand font-medium';
      }
      if (siteBBody) {
        siteBBody.textContent = 'EARTH';
        siteBBody.className = 'font-mono text-[10px] uppercase tracking-[0.18em] text-brand font-medium';
      }

      // Update Target Preview Card (Image, Name, Coords, 3D Globe Link)
      const targetThumb = document.getElementById('compTargetThumb');
      const targetNameEl = document.getElementById('compTargetName');
      const targetCoordsEl = document.getElementById('compTargetCoords');
      const targetFallback = activeTarget.body === 'moon' ? '../globe/moon.jpg' : '../globe/mars.jpg';

      if (targetThumb) {
        targetThumb.src = getSiteImageUrl(activeTarget);
        targetThumb.alt = `${activeTarget.name} Surface Tile`;
        targetThumb.onerror = function() {
          this.onerror = null;
          this.src = targetFallback;
        };
      }
      if (targetNameEl) {
        targetNameEl.textContent = activeTarget.name;
      }
      if (targetCoordsEl) {
        const tLat = activeTarget.lat !== undefined ? `${Math.abs(activeTarget.lat).toFixed(2)}°${activeTarget.lat >= 0 ? 'N' : 'S'}` : '';
        const tLon = activeTarget.lon !== undefined ? `${Math.abs(activeTarget.lon).toFixed(2)}°${activeTarget.lon >= 0 ? 'E' : 'W'}` : '';
        const tBodyName = (activeTarget.body || 'mars').charAt(0).toUpperCase() + (activeTarget.body || 'mars').slice(1);
        targetCoordsEl.textContent = (tLat && tLon) ? `${tLat}, ${tLon} · ${tBodyName}` : (activeTarget.coords || `0.00°N, 0.00°E · ${tBodyName}`);
      }

      const matchObj = matches.find(m => m.name === activeAnalogue.name);
      const score = matchObj ? matchObj.score : (activeAnalogue.score || 84);

      // Update Analogue Preview Card (Image, Name, Score, Coords, Earth Globe Link)
      const analogueThumb = document.getElementById('compAnalogueThumb');
      const analogueNameEl = document.getElementById('compAnalogueName');
      const analogueCoordsEl = document.getElementById('compAnalogueCoords');
      const analogueScoreEl = document.getElementById('compAnalogueScore');

      if (analogueThumb) {
        analogueThumb.src = getSiteImageUrl(activeAnalogue);
        analogueThumb.alt = `${activeAnalogue.name} Surface Tile`;
        analogueThumb.onerror = function() {
          this.onerror = null;
          this.src = '../globe/earth.jpg';
        };
      }
      if (analogueNameEl) {
        analogueNameEl.textContent = activeAnalogue.name;
      }
      if (analogueScoreEl) {
        analogueScoreEl.textContent = `${score}%`;
      }
      if (analogueCoordsEl) {
        const aLat = activeAnalogue.lat !== undefined ? `${Math.abs(activeAnalogue.lat).toFixed(2)}°${activeAnalogue.lat >= 0 ? 'N' : 'S'}` : '';
        const aLon = activeAnalogue.lon !== undefined ? `${Math.abs(activeAnalogue.lon).toFixed(2)}°${activeAnalogue.lon >= 0 ? 'E' : 'W'}` : '';
        const aCountry = activeAnalogue.country || (activeAnalogue.name.includes(',') ? activeAnalogue.name.split(',')[1].trim() : 'Earth');
        analogueCoordsEl.textContent = (aLat && aLon) ? `${aLat}, ${aLon} · ${aCountry}` : (activeAnalogue.coords || `0.00°N, 0.00°E · ${aCountry}`);
      }

      const btnViewTargetGlobe = document.getElementById('btnViewTargetGlobe');
      if (btnViewTargetGlobe) {
        const tBody = activeTarget.body || 'mars';
        btnViewTargetGlobe.href = `../${tBody}/${tBody}.html?site=${encodeURIComponent(activeTarget.name)}`;
        btnViewTargetGlobe.textContent = `View on ${tBody.charAt(0).toUpperCase() + tBody.slice(1)} Globe ↗`;
      }
      const btnViewAnalogueGlobe = document.getElementById('btnViewAnalogueGlobe');
      if (btnViewAnalogueGlobe) {
        btnViewAnalogueGlobe.href = `../earth/earth.html?site=${encodeURIComponent(activeAnalogue.name)}&target=${activeTarget.body || 'mars'}`;
        btnViewAnalogueGlobe.textContent = 'Inspect on Earth Globe ↗';
      }

      const compData = window.getEarthAnalogueComparison
        ? window.getEarthAnalogueComparison(activeTarget, activeAnalogue, score, 0)
        : null;

      if (compData) {
        const kpiScore = document.getElementById('kpiSimilarityScore');
        const kpiNote = document.getElementById('kpiSimilarityNote');
        if (kpiScore) kpiScore.textContent = `${compData.match_score}%`;
        if (kpiNote) kpiNote.textContent = compData.match_score >= 80 ? 'Strong Morphological Match' : 'Moderate Subsystem Match';

        const kpiPress = document.getElementById('kpiPressureDelta');
        const kpiPressNote = document.getElementById('kpiPressureNote');
        const pressDelta = compData.pressure_delta_mbar !== undefined ? compData.pressure_delta_mbar : '873.9';
        if (kpiPress) kpiPress.textContent = `Δ ${pressDelta} mbar`;
        if (kpiPressNote) kpiPressNote.textContent = activeTarget.body === 'moon' ? 'Complete Lunar Vacuum Barrier' : 'Martian Thin Atmosphere Barrier';

        const kpiRover = document.getElementById('kpiRoverScore');
        const kpiRoverNote = document.getElementById('kpiRoverNote');
        const roverScore = compData.quick_review?.rover_score || 92;
        if (kpiRover) kpiRover.textContent = `${roverScore} / 100`;
        if (kpiRoverNote) kpiRoverNote.textContent = roverScore >= 85 ? 'High Traversability (Validated)' : 'Moderate Mobility Testbed';

        const kpiTest = document.getElementById('kpiTestScore');
        const kpiTestNote = document.getElementById('kpiTestNote');
        const testScore = Math.min(98, Math.max(70, compData.match_score + 4));
        if (kpiTest) kpiTest.textContent = `${testScore}%`;
        if (kpiTestNote) kpiTestNote.textContent = 'Recommended Field Testbed';

        const simList = document.getElementById('compSimilaritiesList');
        const similarities = compData.similarities || compData.detailed_comparison?.similarities || [];
        const badgeSim = document.getElementById('badgeSimCount');
        if (badgeSim) {
          badgeSim.textContent = `${similarities.length} Match${similarities.length === 1 ? '' : 'es'}`;
        }
        if (simList) {
          simList.innerHTML = similarities.map(s => `
            <div class="p-4 bg-zinc-950/80 border border-zinc-800/80 rounded-sm space-y-1.5 hover:border-zinc-700 transition-colors">
              <div class="flex items-center justify-between">
                <h4 class="font-sans text-[14px] font-semibold text-white flex items-center gap-2">
                  <span class="text-brand text-[10px]">●</span>
                  <span>${s.category || s.title}</span>
                </h4>
                <span class="font-mono text-[9px] uppercase px-2 py-0.5 bg-brand/10 text-brand border border-brand/30 rounded-xs font-medium">Match</span>
              </div>
              <p class="font-sans text-[12px] text-zinc-300 leading-relaxed">${s.description || s.desc}</p>
            </div>
          `).join('');
        }

        const unmatchList = document.getElementById('compUnmatchedList');
        const unmatched = compData.unmatched || compData.detailed_comparison?.unmatched || [];
        const badgeDiff = document.getElementById('badgeDiffCount');
        if (badgeDiff) {
          badgeDiff.textContent = `${unmatched.length} Challenge${unmatched.length === 1 ? '' : 's'}`;
        }
        if (unmatchList) {
          unmatchList.innerHTML = unmatched.map(u => `
            <div class="p-4 bg-zinc-950/80 border border-zinc-800/80 rounded-sm space-y-2 hover:border-zinc-700 transition-colors">
              <div class="flex items-center justify-between">
                <h4 class="font-sans text-[14px] font-semibold text-white flex items-center gap-2">
                  <span class="text-amber-500 text-[10px]">▲</span>
                  <span>${u.challenge || u.category || u.title}</span>
                </h4>
                <span class="font-mono text-[9px] uppercase px-2 py-0.5 bg-amber-950/80 text-amber-400 border border-amber-800/80 rounded-xs font-medium">${u.severity || 'Challenge'}</span>
              </div>
              <p class="font-sans text-[12px] text-zinc-300 leading-relaxed">${u.desc || u.impact}</p>
              ${u.workaround ? `<div class="p-2.5 bg-brand/10 border-l-2 border-brand font-sans text-[11px] text-brand-light leading-snug"><strong class="text-brand">Testing Workaround:</strong> ${u.workaround}</div>` : ''}
            </div>
          `).join('');
        }

        const roverBox = document.getElementById('compRoverTelemetry');
        const rover = compData.rover_compatibility || compData.detailed_comparison?.rover_compatibility || {};
        const badgeRover = document.getElementById('badgeRoverStatus');
        if (badgeRover) {
          badgeRover.textContent = rover.status || 'Tested Systems';
        }
        if (roverBox) {
          const subs = rover.subsystems_tested || ['Wheel traction', 'Autonomous visual navigation', 'Rock core drilling'];
          const rovers = rover.compatible_rovers || ['Perseverance / Curiosity class', 'ExoMars Rosalind Franklin'];
          roverBox.innerHTML = `
            <div class="p-5 bg-zinc-950/80 border border-zinc-800/80 rounded-sm space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pb-3 border-b border-zinc-800/60">
                <div>
                  <span class="font-mono text-[10px] uppercase text-zinc-400 block mb-1 tracking-[0.16em]">Terrain &amp; Traction:</span>
                  <p class="font-sans text-[13px] text-zinc-200 leading-relaxed"><strong class="text-brand font-medium">${rover.status || 'High Compatibility'}</strong> — ${rover.terrain_type || 'Basaltic bedrock & sand ripples'}</p>
                </div>
                <div>
                  <span class="font-mono text-[10px] uppercase text-zinc-400 block mb-1 tracking-[0.16em]">Recommended Chassis:</span>
                  <p class="font-sans text-[13px] text-zinc-200 leading-relaxed">${rover.chassis_recommendation || '6-wheel Rocker-Bogie with titanium suspension'}</p>
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span class="font-mono text-[10px] uppercase text-zinc-400 block mb-2 tracking-[0.16em]">Tested Systems:</span>
                  <div class="flex flex-wrap gap-1.5">
                    ${subs.map(s => `<span class="px-2 py-0.5 bg-zinc-900 border border-zinc-700/60 text-zinc-300 font-mono text-[11px] rounded-xs">${s}</span>`).join('')}
                  </div>
                </div>
                <div>
                  <span class="font-mono text-[10px] uppercase text-zinc-400 block mb-2 tracking-[0.16em]">Compatible Rovers:</span>
                  <div class="flex flex-wrap gap-1.5">
                    ${rovers.map(r => `<span class="px-2 py-0.5 bg-brand/10 border border-brand/30 text-brand-light font-mono text-[11px] rounded-xs font-medium">${r}</span>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          `;
        }

        const expBox = document.getElementById('compMissionExperiments');
        const protocols = compData.mission_protocols || compData.detailed_comparison?.pre_mission_experiments?.protocols || [];
        const badgeTest = document.getElementById('badgeTestCount');
        if (badgeTest) {
          badgeTest.textContent = `${protocols.length} Procedure${protocols.length === 1 ? '' : 's'}`;
        }
        if (expBox) {
          expBox.innerHTML = protocols.map((p, idx) => `
            <div class="p-4 bg-zinc-950/80 border border-zinc-800/80 rounded-sm space-y-2 hover:border-zinc-700 transition-colors">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-[11px] font-bold text-brand">Test 0${idx + 1}</span>
                  <h4 class="font-sans text-[14px] font-semibold text-white">${p.title}</h4>
                </div>
                <span class="font-mono text-[9px] uppercase px-2 py-0.5 bg-zinc-900 text-zinc-300 border border-zinc-700 rounded-xs font-medium">Field Test</span>
              </div>
              <p class="font-sans text-[12px] text-zinc-300 leading-relaxed"><strong class="text-zinc-200">Procedure:</strong> ${p.method || p.desc || p.objective}</p>
              ${p.expected_outcome ? `<p class="font-sans text-[11px] text-zinc-400 leading-relaxed"><strong class="text-zinc-300">Expected Result:</strong> ${p.expected_outcome}</p>` : ''}
              ${p.flight_relevance ? `<p class="font-sans text-[11px] text-brand-light leading-relaxed"><strong class="text-brand">Validates:</strong> ${p.flight_relevance}</p>` : ''}
            </div>
          `).join('');
        }

        renderTelemetryTable(activeTarget, activeAnalogue);
      }
    }

    function renderTelemetryTable(t, a) {
      const tableBody = document.getElementById('telemetryTableBody');
      if (!tableBody) return;

      const feats = window.ARGAL_FEATURES || [
        { key: 'slope', label: 'Slope Incline', unit: '°' },
        { key: 'grain', label: 'Grain Size', unit: 'mm' },
        { key: 'elev', label: 'Topographic Relief', unit: 'km' },
        { key: 'press', label: 'Ambient Pressure', unit: 'mbar' },
        { key: 'temp', label: 'Surface Temperature', unit: '°C' },
        { key: 'uv', label: 'Solar / UV Flux', unit: 'W/m²' }
      ];

      const badgeParam = document.getElementById('badgeParamCount');
      if (badgeParam) {
        badgeParam.textContent = `${feats.length} Metrics`;
      }

      const tF = t.features || {};
      const aF = a.features || {};

      tableBody.innerHTML = feats.map(f => {
        const tVal = tF[f.key] !== undefined ? tF[f.key] : '--';
        const aVal = aF[f.key] !== undefined ? aF[f.key] : '--';
        const delta = (typeof tVal === 'number' && typeof aVal === 'number') ? Math.abs(tVal - aVal).toFixed(1) : '--';
        return `
          <tr class="border-b border-zinc-800/60 font-mono text-[12px] hover:bg-zinc-900/40 transition-colors">
            <td class="py-3 px-4 text-zinc-300 font-sans font-medium flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-brand"></span>
              <span>${f.label}</span>
            </td>
            <td class="py-3 px-4 text-white font-mono">${tVal} <span class="text-zinc-500 text-[10px]">${f.unit}</span></td>
            <td class="py-3 px-4 text-white font-mono">${aVal} <span class="text-zinc-500 text-[10px]">${f.unit}</span></td>
            <td class="py-3 px-4 font-mono font-bold text-brand">Δ ${delta} <span class="text-brand-light/70 text-[10px]">${f.unit}</span></td>
          </tr>
        `;
      }).join('');
    }

    if (originSelect) {
      populateOriginSelect();
      originSelect.addEventListener('change', (e) => {
        const [body, name] = e.target.value.split('|');
        const found = getSites(body).find(s => s.name === name) || (activeTarget && activeTarget.name === name ? activeTarget : null);
        if (found) {
          activeTarget = { ...found, body: body || found.body || 'mars' };
          matches = window.computeLocalMatches ? window.computeLocalMatches(activeTarget) : earthSites;
          activeAnalogue = matches[0] || earthSites[0];
          populateTargetSelect();
          renderComparisonView();
          setUrlParam('target', `${activeTarget.body}|${encodeURIComponent(activeTarget.name)}`);
          setUrlParam('site', encodeURIComponent(activeAnalogue.name));
          try {
            sessionStorage.setItem('argal_selected_target', JSON.stringify(activeTarget));
            sessionStorage.setItem('argal_selected_analogue', JSON.stringify(activeAnalogue));
          } catch(err) {}
        }
      });
    }

    if (targetSelect) {
      populateTargetSelect();
      targetSelect.addEventListener('change', (e) => {
        const found = matches.find(s => s.name === e.target.value) || earthSites.find(s => s.name === e.target.value);
        if (found) {
          activeAnalogue = { ...found, body: 'earth' };
          renderComparisonView();
          setUrlParam('site', encodeURIComponent(activeAnalogue.name));
          try {
            sessionStorage.setItem('argal_selected_analogue', JSON.stringify(activeAnalogue));
          } catch(err) {}
        }
      });
    }

    const btnExport = document.getElementById('btnExportCompReport');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        exportComparisonDossier(activeTarget, activeAnalogue);
      });
    }

    initSearchBar('comparison', (selectedSite) => {
      if (!selectedSite) return;
      if (selectedSite.body === 'earth') {
        activeAnalogue = selectedSite;
        populateTargetSelect();
        renderComparisonView();
        setUrlParam('site', encodeURIComponent(activeAnalogue.name));
        try { sessionStorage.setItem('argal_selected_analogue', JSON.stringify(activeAnalogue)); } catch(e) {}
      } else {
        // Mars or Moon
        activeTarget = selectedSite;
        matches = window.computeLocalMatches ? window.computeLocalMatches(activeTarget) : earthSites;
        activeAnalogue = matches[0] || earthSites[0];
        populateOriginSelect();
        populateTargetSelect();
        renderComparisonView();
        setUrlParam('target', `${activeTarget.body}|${encodeURIComponent(activeTarget.name)}`);
        setUrlParam('site', encodeURIComponent(activeAnalogue.name));
        try {
          sessionStorage.setItem('argal_selected_target', JSON.stringify(activeTarget));
          sessionStorage.setItem('argal_selected_analogue', JSON.stringify(activeAnalogue));
        } catch(e) {}
      }
    });

    function initAccordions() {
      const accordionItems = document.querySelectorAll('[data-accordion-item]');
      const btnToggleAll = document.getElementById('btnToggleAllSections');
      const toggleAllText = document.getElementById('toggleAllSectionsText');
      const toggleAllIcon = document.getElementById('toggleAllIcon');

      function updateToggleAllState() {
        if (!btnToggleAll || !toggleAllText) return;
        const total = accordionItems.length;
        if (total === 0) return;
        const openCount = document.querySelectorAll('[data-accordion-item] [data-accordion-content]:not(.hidden)').length;
        if (openCount === total) {
          toggleAllText.textContent = 'Collapse All';
          if (toggleAllIcon) toggleAllIcon.textContent = 'unfold_less';
        } else {
          toggleAllText.textContent = 'Expand All';
          if (toggleAllIcon) toggleAllIcon.textContent = 'unfold_more';
        }
      }

      function setItemExpanded(item, expand) {
        const toggleBtn = item.querySelector('[data-accordion-toggle]');
        const content = item.querySelector('[data-accordion-content]');
        const icon = item.querySelector('.accordion-icon');
        if (!content) return;

        if (expand) {
          content.classList.remove('hidden');
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
          if (icon) icon.classList.add('rotate-180');
        } else {
          content.classList.add('hidden');
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
          if (icon) icon.classList.remove('rotate-180');
        }
      }

      accordionItems.forEach(item => {
        const toggleBtn = item.querySelector('[data-accordion-toggle]');
        const content = item.querySelector('[data-accordion-content]');
        const closeBtn = item.querySelector('[data-accordion-close]');

        if (toggleBtn && content) {
          toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const isOpen = !content.classList.contains('hidden');
            setItemExpanded(item, !isOpen);
            updateToggleAllState();
          });
        }

        if (closeBtn) {
          closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            setItemExpanded(item, false);
            updateToggleAllState();
            try {
              item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } catch (err) {}
          });
        }
      });

      if (btnToggleAll) {
        btnToggleAll.addEventListener('click', (e) => {
          e.preventDefault();
          const openCount = document.querySelectorAll('[data-accordion-item] [data-accordion-content]:not(.hidden)').length;
          const shouldExpandAll = openCount < accordionItems.length;

          accordionItems.forEach(item => {
            setItemExpanded(item, shouldExpandAll);
          });

          updateToggleAllState();
        });
      }

      updateToggleAllState();
    }

    initAccordions();
    renderComparisonView();
  }

  // Discovery Rankings Page Controller
  function initRankingsPage() {
    const marsSites = getSites('mars');
    const moonSites = getSites('moon');
    const earthSites = getSites('earth');

    const urlTarget = getUrlParam('target');
    let activeTarget = null;
    if (urlTarget) {
      const [body, name] = urlTarget.includes('|') ? urlTarget.split('|') : ['mars', urlTarget];
      const found = getSites(body).find(s => s.name.toLowerCase() === decodeURIComponent(name).toLowerCase());
      if (found) activeTarget = found;
    }
    if (!activeTarget) {
      try {
        const stored = JSON.parse(sessionStorage.getItem('argal_selected_target'));
        if (stored && stored.name) {
          const foundS = getSites(stored.body || 'mars').find(s => s.name.toLowerCase() === stored.name.toLowerCase());
          activeTarget = foundS || stored;
        }
      } catch(e) {}
    }
    if (!activeTarget) {
      activeTarget = marsSites[0];
    }

    let activeFilter = 'all';
    let searchQuery = '';

    const targetSelect = document.getElementById('rankingsTargetSelect');
    const targetIndicator = document.getElementById('rankingsTargetIndicator');
    const tableBody = document.getElementById('fullRankingsBody');

    function populateTargetSelect() {
      if (!targetSelect) return;
      targetSelect.innerHTML = `
        <optgroup label="Mars Target Regions (10)">
          ${marsSites.map(s => `<option value="mars|${s.name}" ${activeTarget.name === s.name && activeTarget.body === 'mars' ? 'selected' : ''}>${s.name} (Mars)</option>`).join('')}
        </optgroup>
        <optgroup label="Moon Target Regions (10)">
          ${moonSites.map(s => `<option value="moon|${s.name}" ${activeTarget.name === s.name && activeTarget.body === 'moon' ? 'selected' : ''}>${s.name} (Moon)</option>`).join('')}
        </optgroup>
      `;
    }

    function renderTable() {
      if (targetIndicator) {
        targetIndicator.innerHTML = `
          <span class="text-brand">●</span>
          <span>Target: <strong class="text-white">${activeTarget.name}</strong> <span class="text-brand font-semibold">(${(activeTarget.body || 'mars').toUpperCase()})</span></span>
        `;
      }

      const matches = window.computeLocalMatches ? window.computeLocalMatches(activeTarget) : earthSites;

      const filtered = matches.filter(m => {
        const score = m.score || 75;
        if (activeFilter === 'high' && score < 80) return false;
        if (activeFilter === 'good' && (score < 70 || score >= 80)) return false;
        if (activeFilter === 'med' && (score < 60 || score >= 70)) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          return m.name.toLowerCase().includes(q) || (m.desc && m.desc.toLowerCase().includes(q));
        }
        return true;
      });

      if (!tableBody) return;

      if (filtered.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="4" class="py-8 text-center text-zinc-500 font-mono text-xs">
              No Earth analogues found matching the current filter criteria.
            </td>
          </tr>
        `;
        return;
      }

      tableBody.innerHTML = filtered.map((m, idx) => {
        const score = m.score || 75;
        const locationStr = m.country || (m.name.includes(',') ? m.name.split(',')[1].trim() : 'Earth Site');

        return `
          <tr class="border-b border-zinc-800/60 hover:bg-zinc-900/40 transition-colors">
            <td class="py-3 px-4 font-mono font-bold text-brand">#${idx + 1}</td>
            <td class="py-3 px-4">
              <div class="font-sans font-semibold text-white text-[13px]">${m.name}</div>
              <div class="font-mono text-[10px] text-zinc-400">${locationStr}</div>
            </td>
            <td class="py-3 px-4">
              <span class="inline-block px-2.5 py-0.5 font-mono text-xs font-bold rounded-xs border ${score >= 80 ? 'bg-brand/10 text-brand border-brand/30' : 'bg-zinc-900 text-zinc-300 border-zinc-700'}">
                ${score}%
              </span>
            </td>
            <td class="py-3 px-4 text-right">
              <div class="flex items-center justify-end gap-2">
                <a href="../earth/earth.html?site=${encodeURIComponent(m.name)}&target=${activeTarget.body}" class="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white font-mono text-[10px] rounded-xs border border-zinc-800 hover:border-zinc-700 transition-colors whitespace-nowrap">
                  Inspect on Earth ↗
                </a>
                <a href="../comparison/comparison.html?target=${activeTarget.body}|${encodeURIComponent(activeTarget.name)}&site=${encodeURIComponent(m.name)}" class="px-2.5 py-1 bg-brand/10 hover:bg-brand/20 text-brand hover:text-brand-light font-mono text-[10px] rounded-xs border border-brand/30 hover:border-brand/60 transition-colors whitespace-nowrap font-medium">
                  Compare ⇄
                </a>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    if (targetSelect) {
      populateTargetSelect();
      targetSelect.addEventListener('change', (e) => {
        const [body, name] = e.target.value.split('|');
        const found = getSites(body).find(s => s.name === name);
        if (found) {
          activeTarget = found;
          setUrlParam('target', `${body}|${encodeURIComponent(activeTarget.name)}`);
          renderTable();
        }
      });
    }

    document.querySelectorAll('[data-rank-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-rank-filter]').forEach(b => {
          b.classList.remove('bg-brand', 'text-white', 'border-brand');
          b.classList.add('bg-zinc-900', 'text-zinc-400', 'border-zinc-800');
        });
        btn.classList.remove('bg-zinc-900', 'text-zinc-400', 'border-zinc-800');
        btn.classList.add('bg-brand', 'text-white', 'border-brand');
        activeFilter = btn.dataset.rankFilter;
        renderTable();
      });
    });

    const searchInput = document.getElementById('rankingsSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderTable();
      });
    }

    initSearchBar('rankings', (selectedSite) => {
      if (!selectedSite) {
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        renderTable();
        return;
      }
      if (selectedSite.body === 'earth') {
        searchQuery = selectedSite.name;
        if (searchInput) searchInput.value = selectedSite.name;
        renderTable();
      } else {
        activeTarget = selectedSite;
        populateTargetSelect();
        setUrlParam('target', `${activeTarget.body}|${encodeURIComponent(activeTarget.name)}`);
        try { sessionStorage.setItem('argal_selected_target', JSON.stringify(activeTarget)); } catch(e) {}
        renderTable();
      }
    });

    renderTable();
  }

  // Application initialization
  function initApp() {
    currentBody = detectBody();

    if (currentBody === 'comparison') {
      initComparisonPage();
      return;
    }

    if (currentBody === 'rankings') {
      initRankingsPage();
      return;
    }

    const urlTarget = getUrlParam('target');
    const urlSite = getUrlParam('site');
    const sites = getSites(currentBody);

    // Initial site resolution
    if (currentBody === 'earth') {
      const refBody = urlTarget || 'mars';
      const refSites = getSites(refBody);
      currentTargetSite = refSites[0];

      const earthSites = getSites('earth');
      const requestedEarthSite = urlSite ? earthSites.find(s => s.name.toLowerCase() === decodeURIComponent(urlSite).toLowerCase()) : null;
      currentEarthAnalogue = requestedEarthSite || null;

      currentMatches = window.computeLocalMatches ? window.computeLocalMatches(currentTargetSite) : earthSites;

      globe = window.ArgalGlobe.init({
        canvasId: 'earthGlobe',
        body: 'earth',
        initialSite: currentEarthAnalogue,
        onSelectSite: (site) => {
          handleSiteSelect(site);
        },
        onPickCoordinate: (body, lat, lon) => {
          const custom = {
            name: `Earth [${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}]`,
            body: 'earth',
            lat, lon,
            features: { temp: 15, press: 1013, uv: 800, elev: 1.0, grain: 0.3, slope: 8 },
            desc: 'Custom terrestrial survey coordinate.'
          };
          handleSiteSelect(custom);
        },
        onUpdateCenterCoords: (lat, lon) => {
          const hudCoords = document.getElementById('hudCoords');
          if (hudCoords && currentObservationMode === '3d') {
            hudCoords.textContent = `${Math.abs(lat).toFixed(3)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(3)}° ${lon >= 0 ? 'E' : 'W'}`;
          }
        }
      });

      if (globe) {
        globe.updateMatches(currentMatches, currentFilterTier);
      }

      updateEarthSidebar(currentEarthAnalogue, currentTargetSite);
      renderEarthRankedList(currentMatches, (s) => handleSiteSelect(s));

      document.querySelectorAll('[data-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active', 'border-brand'));
          btn.classList.add('active', 'border-brand');
          currentFilterTier = btn.dataset.filter;
          globe?.updateMatches(currentMatches, currentFilterTier);
          if (map2DInstance) render2DLandmarks('earth', (s) => handleSiteSelect(s));
        });
      });

      const earthTargetSelect = document.getElementById('earthTargetSelect');
      if (earthTargetSelect) {
        const marsList = getSites('mars');
        const moonList = getSites('moon');
        earthTargetSelect.innerHTML = `
          <optgroup label="Mars Target Regions">
            ${marsList.map(s => `<option value="mars:${s.name}" ${currentTargetSite.name === s.name && currentTargetSite.body === 'mars' ? 'selected' : ''}>🔴 ${s.name} (Mars)</option>`).join('')}
          </optgroup>
          <optgroup label="Moon Target Regions">
            ${moonList.map(s => `<option value="moon:${s.name}" ${currentTargetSite.name === s.name && currentTargetSite.body === 'moon' ? 'selected' : ''}>⚪ ${s.name} (Moon)</option>`).join('')}
          </optgroup>
        `;

        earthTargetSelect.addEventListener('change', () => {
          const [b, name] = earthTargetSelect.value.split(':');
          const refS = getSites(b).find(x => x.name === name);
          if (refS) {
            currentTargetSite = refS;
            currentMatches = window.computeLocalMatches ? window.computeLocalMatches(currentTargetSite) : getSites('earth');
            globe?.updateMatches(currentMatches, currentFilterTier);
            if (currentEarthAnalogue) globe?.selectSite(currentEarthAnalogue);
            updateEarthSidebar(currentEarthAnalogue, currentTargetSite);
            renderEarthRankedList(currentMatches, (s) => handleSiteSelect(s));
            if (map2DInstance) {
              render2DLandmarks('earth', (s) => handleSiteSelect(s));
              update2DSelectedMarker(currentEarthAnalogue);
            }
            updateComparisonLinks(currentTargetSite, currentEarthAnalogue);
          }
        });
      }
    } else {
      // Mars or Moon page
      currentTargetSite = (urlSite && sites.find(s => s.name.toLowerCase() === decodeURIComponent(urlSite).toLowerCase())) || null;
      currentMatches = currentTargetSite && window.computeLocalMatches ? window.computeLocalMatches(currentTargetSite) : [];
      const topAnalogue = currentMatches[0] || null;

      const canvasId = currentBody === 'moon' ? 'moonGlobe' : 'marsGlobe';

      globe = window.ArgalGlobe.init({
        canvasId: canvasId,
        body: currentBody,
        initialSite: currentTargetSite,
        showLandmarks: false,
        onSelectSite: (site) => {
          handleSiteSelect(site);
        },
        onPickCoordinate: (b, lat, lon) => {
          const resolvedBody = (typeof b === 'string' ? b : currentBody) || 'mars';
          const actualLat = typeof b === 'number' ? b : lat;
          const actualLon = typeof b === 'number' ? lat : lon;
          const sampled = window.samplePlanetaryTelemetry ? window.samplePlanetaryTelemetry(resolvedBody, actualLat, actualLon) : {};
          const custom = {
            name: `${resolvedBody.toUpperCase()} [${Math.abs(actualLat).toFixed(1)}°${actualLat >= 0 ? 'N' : 'S'}, ${Math.abs(actualLon).toFixed(1)}°${actualLon >= 0 ? 'E' : 'W'}]`,
            body: resolvedBody,
            lat: actualLat,
            lon: actualLon,
            features: sampled,
            desc: `Analyzed planetary surface coordinate on ${resolvedBody.toUpperCase()}. Telemetry synthesized from orbital models.`,
            ref_code: `${resolvedBody.toUpperCase().slice(0, 3)}-LOC`
          };
          handleSiteSelect(custom);
        },
        onUpdateCenterCoords: (lat, lon) => {
          const hudCoords = document.getElementById('hudCoords');
          if (hudCoords && currentObservationMode === '3d') {
            hudCoords.textContent = `${Math.abs(lat).toFixed(3)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(3)}° ${lon >= 0 ? 'E' : 'W'}`;
          }
        }
      });

      updatePlanetarySidebar(currentTargetSite, topAnalogue);
    }

    // Initialize UI controls
    initSearchBar(currentBody, (s) => handleSiteSelect(s));
    initLayerButtons();
    initFloatingControls();

    // Compare CTA button: Navigate to dedicated Comparison Studio
    const btnCompare = document.getElementById('btnCompare') || document.querySelector('aside button[type="button"]');
    if (btnCompare) {
      btnCompare.addEventListener('click', () => {
        if (currentBody === 'earth') {
          const targetBody = currentTargetSite ? currentTargetSite.body : 'mars';
          const targetName = currentTargetSite ? currentTargetSite.name : 'Jezero Crater';
          const analogueName = currentEarthAnalogue ? currentEarthAnalogue.name : ((currentMatches[0] && currentMatches[0].name) || 'Lake Salda, Turkey');
          window.location.href = `../comparison/comparison.html?target=${targetBody}|${encodeURIComponent(targetName)}&site=${encodeURIComponent(analogueName)}`;
        } else {
          const targetBody = currentTargetSite ? currentTargetSite.body : currentBody;
          const targetName = currentTargetSite ? currentTargetSite.name : (currentBody === 'mars' ? 'Jezero Crater' : 'Shackleton Crater');
          const analogueName = (currentMatches[0] && currentMatches[0].name) || 'Lake Salda, Turkey';
          const latParam = currentTargetSite?.lat !== undefined ? `&lat=${currentTargetSite.lat}` : '';
          const lonParam = currentTargetSite?.lon !== undefined ? `&lon=${currentTargetSite.lon}` : '';
          window.location.href = `../comparison/comparison.html?target=${targetBody}|${encodeURIComponent(targetName)}&site=${encodeURIComponent(analogueName)}${latParam}${lonParam}`;
        }
      });
    }

    // Header Compare link button & all links to comparison.html
    document.querySelectorAll('a[href*="comparison.html"]').forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href') || '';
        if (!href.includes('?')) {
          e.preventDefault();
          if (currentBody === 'earth') {
            const targetBody = currentTargetSite ? currentTargetSite.body : 'mars';
            const targetName = currentTargetSite ? currentTargetSite.name : 'Jezero Crater';
            const analogueName = currentEarthAnalogue ? currentEarthAnalogue.name : ((currentMatches[0] && currentMatches[0].name) || 'Lake Salda, Turkey');
            window.location.href = `../comparison/comparison.html?target=${targetBody}|${encodeURIComponent(targetName)}&site=${encodeURIComponent(analogueName)}`;
          } else {
            const targetBody = currentTargetSite ? currentTargetSite.body : currentBody;
            const targetName = currentTargetSite ? currentTargetSite.name : (currentBody === 'mars' ? 'Jezero Crater' : 'Shackleton Crater');
            const analogueName = (currentMatches[0] && currentMatches[0].name) || 'Lake Salda, Turkey';
            const latParam = currentTargetSite?.lat !== undefined ? `&lat=${currentTargetSite.lat}` : '';
            const lonParam = currentTargetSite?.lon !== undefined ? `&lon=${currentTargetSite.lon}` : '';
            window.location.href = `../comparison/comparison.html?target=${targetBody}|${encodeURIComponent(targetName)}&site=${encodeURIComponent(analogueName)}${latParam}${lonParam}`;
          }
        }
      });
    });

    if (currentTargetSite || currentEarthAnalogue) {
      updateComparisonLinks(currentTargetSite, currentEarthAnalogue || (currentMatches && currentMatches[0]));
    }
  }

  // Export
  root.ArgalApp = {
    init: initApp,
    showComparison: showComparisonModal,
    exportDossier: exportComparisonDossier,
    setObservationMode: setObservationMode
  };

  // Auto-init on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }

})(window);
