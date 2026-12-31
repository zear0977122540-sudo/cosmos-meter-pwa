// Pure ES Module — LiveMap & PipMiniMap (Leaflet Dark Matter + Offline Canvas Radar Fallback)

const DEFAULT_CENTER = [25.033964, 121.564468]; // 台北101 / 信義區
const DEFAULT_ZOOM = 14;
const TRACKING_ZOOM = 16;
const MAP_STYLE_ID = 'cosmos-live-map-styles';

function ensureMapStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(MAP_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = MAP_STYLE_ID;
  style.textContent = `
    .cosmos-live-map-container {
      background-color: #080d17 !important;
      background-image:
        linear-gradient(rgba(59, 130, 246, 0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(59, 130, 246, 0.06) 1px, transparent 1px) !important;
      background-size: 28px 28px !important;
    }
    .cosmos-live-map-container .leaflet-control-attribution {
      background: rgba(7, 10, 16, 0.68) !important;
      color: rgba(148, 163, 184, 0.68) !important;
      font-size: 9px !important;
      padding: 1px 6px !important;
      border-top-left-radius: 6px;
      backdrop-filter: blur(4px);
    }
    .cosmos-live-map-container .leaflet-control-attribution a {
      color: rgba(96, 165, 250, 0.85) !important;
      text-decoration: none;
    }
    .cosmos-marker-wrap {
      background: transparent !important;
      border: none !important;
    }
    @keyframes cosmos-gps-pulse {
      0% {
        transform: translate(-50%, -50%) scale(0.7);
        opacity: 0.88;
      }
      70% {
        transform: translate(-50%, -50%) scale(2.25);
        opacity: 0;
      }
      100% {
        transform: translate(-50%, -50%) scale(2.25);
        opacity: 0;
      }
    }
    .cosmos-pulse-ring {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgba(59, 130, 246, 0.55);
      animation: cosmos-gps-pulse 1.8s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
      pointer-events: none;
    }
    .cosmos-pulse-core {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #3b82f6;
      border: 2.5px solid #ffffff;
      box-shadow: 0 0 12px rgba(59, 130, 246, 0.95), 0 0 4px rgba(0, 0, 0, 0.7);
    }
    .cosmos-pin-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2.5px solid #ffffff;
    }
    .cosmos-pin-start {
      background: #10b981;
      box-shadow: 0 0 12px rgba(16, 185, 129, 0.92), 0 2px 6px rgba(0, 0, 0, 0.6);
    }
    .cosmos-pin-end {
      background: #ef4444;
      box-shadow: 0 0 12px rgba(239, 68, 68, 0.92), 0 2px 6px rgba(0, 0, 0, 0.6);
    }
  `;
  document.head.appendChild(style);
}

function isValidPoint(p) {
  return (
    Boolean(p) &&
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180
  );
}

const SVG_ICONS = {
  crosshair: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>`,
  plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  minus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  wifiOff: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 13a10 10 0 0 1 5.2-2.7"/><path d="M10.7 5.1A15 15 0 0 1 22 9"/><path d="M2 9a15 15 0 0 1 4.2-2.7"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
  maximize: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  minimize: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  nav: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
};

function drawRadarCanvas(canvas, route, currentPoint, showStartEndMarkers) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.scale(dpr, dpr);

  // Obsidian background
  ctx.fillStyle = '#080d17';
  ctx.fillRect(0, 0, w, h);

  // Subtle sapphire tactical grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.08)';
  ctx.lineWidth = 1;
  const gridStep = 28;
  for (let x = gridStep / 2; x < w; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = gridStep / 2; y < h; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const validRoute = (route || []).filter(isValidPoint);
  const validCurrent = isValidPoint(currentPoint) ? currentPoint : null;
  const allPts = [...validRoute];
  if (validCurrent) {
    const last = allPts[allPts.length - 1];
    if (!last || last.lat !== validCurrent.lat || last.lng !== validCurrent.lng) {
      allPts.push(validCurrent);
    }
  }

  // Concentric radar rings centered on map or current point
  const drawRadarRings = (cx, cy) => {
    const radii = [28, 56, 88];
    radii.forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(59, 130, 246, ${0.14 - i * 0.035})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  };

  if (allPts.length === 0) {
    drawRadarRings(w / 2, h / 2);
    ctx.restore();
    return;
  }

  // Compute aspect-preserving projection
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const pt of allPts) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }

  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.max(0.2, Math.cos((midLat * Math.PI) / 180));
  const pad = 28;
  const availW = Math.max(20, w - pad * 2);
  const availH = Math.max(20, h - pad * 2);

  const spanLng = Math.max((maxLng - minLng) * cosLat, 0.0008);
  const spanLat = Math.max(maxLat - minLat, 0.0008);
  const scale = Math.min(availW / spanLng, availH / spanLat);

  const midLng = (minLng + maxLng) / 2;
  const project = (pt) => ({
    x: w / 2 + (pt.lng - midLng) * cosLat * scale,
    y: h / 2 - (pt.lat - midLat) * scale,
  });

  const projected = allPts.map(project);

  // Subtle radar rings at current or center
  const focusPt = validCurrent ? project(validCurrent) : { x: w / 2, y: h / 2 };
  drawRadarRings(focusPt.x, focusPt.y);

  // Glowing sapphire polyline
  if (projected.length >= 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer glow
    ctx.beginPath();
    ctx.moveTo(projected[0].x, projected[0].y);
    for (let i = 1; i < projected.length; i++) {
      ctx.lineTo(projected[i].x, projected[i].y);
    }
    ctx.strokeStyle = 'rgba(43, 127, 255, 0.3)';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Inner bright core
    ctx.beginPath();
    ctx.moveTo(projected[0].x, projected[0].y);
    for (let i = 1; i < projected.length; i++) {
      ctx.lineTo(projected[i].x, projected[i].y);
    }
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  const drawDot = (x, y, fill, glowColor, radius = 6) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  };

  // Start marker (emerald)
  if (showStartEndMarkers && validRoute.length >= 1) {
    const p0 = project(validRoute[0]);
    drawDot(p0.x, p0.y, '#10b981', 'rgba(16, 185, 129, 0.28)', 5.5);
  }

  // Current position marker (pulsing sapphire) OR end marker (rose)
  if (validCurrent) {
    const pc = project(validCurrent);
    drawDot(pc.x, pc.y, '#3b82f6', 'rgba(59, 130, 246, 0.36)', 6.5);
  } else if (showStartEndMarkers && validRoute.length >= 2) {
    const pe = project(validRoute[validRoute.length - 1]);
    drawDot(pe.x, pe.y, '#ef4444', 'rgba(239, 68, 68, 0.28)', 5.5);
  }

  ctx.restore();
}

/**
 * Create a live/replay map powered by Leaflet (CartoDB Dark Matter) with automatic
 * high-DPI Canvas dark radar fallback when Leaflet or tiles are unavailable offline.
 */
export function createLiveMap(container, initialOpts = {}) {
  ensureMapStyles();

  const state = {
    route: Array.isArray(initialOpts.route) ? initialOpts.route : [],
    currentPoint: initialOpts.currentPoint ?? null,
    height: initialOpts.height ?? 240,
    interactive: initialOpts.interactive !== false,
    showStartEndMarkers: initialOpts.showStartEndMarkers !== false,
  };

  const root = document.createElement('div');
  const resolveH = (h) => (typeof h === 'number' ? `${h}px` : String(h || '240px'));
  root.style.cssText = `
    position: relative;
    width: 100%;
    height: ${resolveH(state.height)};
    flex-shrink: 0;
    border-radius: inherit;
    overflow: hidden;
    background-color: #080d17;
    transition: height 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  `;

  const mapDiv = document.createElement('div');
  mapDiv.className = 'cosmos-live-map-container';
  mapDiv.style.cssText = 'position: relative; width: 100%; height: 100%; z-index: 1;';

  const canvas = document.createElement('canvas');
  canvas.style.cssText = `
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 5;
    display: none;
    pointer-events: none;
  `;

  const emptyBadge = document.createElement('div');
  emptyBadge.textContent = '等待 GPS 定位訊號…';
  emptyBadge.style.cssText = `
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 450;
    pointer-events: none;
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(11, 16, 28, 0.84);
    border: 1px solid rgba(59, 130, 246, 0.28);
    color: #94a3b8;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    backdrop-filter: blur(8px);
    display: none;
  `;

  const offlineBadge = document.createElement('div');
  offlineBadge.innerHTML = `${SVG_ICONS.wifiOff}<span>離線軌跡模式</span>`;
  offlineBadge.style.cssText = `
    position: absolute;
    right: 10px;
    bottom: 8px;
    z-index: 450;
    pointer-events: none;
    display: none;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 999px;
    background: rgba(15, 20, 32, 0.88);
    border: 1px solid rgba(245, 158, 11, 0.38);
    color: #fbbf24;
    font-size: 10px;
    font-weight: 600;
  `;

  // Custom dark OLED interactive controls
  const controlsWrap = document.createElement('div');
  controlsWrap.style.cssText = `
    position: absolute;
    right: 10px;
    bottom: 24px;
    z-index: 450;
    display: none;
    flex-direction: column;
    gap: 6px;
  `;

  const recenterBtn = document.createElement('button');
  recenterBtn.type = 'button';
  recenterBtn.title = '重新置中軌跡';
  recenterBtn.setAttribute('aria-label', '重新置中軌跡');
  recenterBtn.innerHTML = SVG_ICONS.crosshair;
  recenterBtn.style.cssText = `
    width: 32px;
    height: 32px;
    border-radius: 10px;
    border: 1px solid rgba(148, 163, 184, 0.24);
    background: rgba(11, 16, 28, 0.85);
    color: #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    backdrop-filter: blur(8px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  `;

  const zoomBox = document.createElement('div');
  zoomBox.style.cssText = `
    display: flex;
    flex-direction: column;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid rgba(148, 163, 184, 0.22);
    background: rgba(11, 16, 28, 0.85);
    backdrop-filter: blur(8px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  `;

  const zoomInBtn = document.createElement('button');
  zoomInBtn.type = 'button';
  zoomInBtn.title = '放大';
  zoomInBtn.setAttribute('aria-label', '放大');
  zoomInBtn.innerHTML = SVG_ICONS.plus;
  zoomInBtn.style.cssText = `
    width: 32px;
    height: 30px;
    border: none;
    border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    background: transparent;
    color: #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  `;

  const zoomOutBtn = document.createElement('button');
  zoomOutBtn.type = 'button';
  zoomOutBtn.title = '縮小';
  zoomOutBtn.setAttribute('aria-label', '縮小');
  zoomOutBtn.innerHTML = SVG_ICONS.minus;
  zoomOutBtn.style.cssText = `
    width: 32px;
    height: 30px;
    border: none;
    background: transparent;
    color: #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  `;

  zoomBox.append(zoomInBtn, zoomOutBtn);
  controlsWrap.append(recenterBtn, zoomBox);
  root.append(mapDiv, canvas, emptyBadge, offlineBadge, controlsWrap);
  container.appendChild(root);

  const L = typeof window !== 'undefined' ? window.L : null;
  let map = null;
  let glowLine = null;
  let coreLine = null;
  let startMarker = null;
  let endMarker = null;
  let currentMarker = null;
  let userPanned = false;
  let hasInitialFit = false;
  let tileErrorCount = 0;
  let useCanvasFallback = !L;
  let destroyed = false;
  let rafId = 0;
  let mountTimer = 0;
  let resizeTimer = 0;
  let resizeObserver = null;

  function createStartIcon() {
    return L.divIcon({
      className: 'cosmos-marker-wrap',
      html: '<div class="cosmos-pin-dot cosmos-pin-start" title="起點"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  }

  function createEndIcon() {
    return L.divIcon({
      className: 'cosmos-marker-wrap',
      html: '<div class="cosmos-pin-dot cosmos-pin-end" title="終點"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  }

  function createCurrentIcon() {
    return L.divIcon({
      className: 'cosmos-marker-wrap',
      html: '<div style="position:relative;width:28px;height:28px;"><div class="cosmos-pulse-ring"></div><div class="cosmos-pulse-core"></div></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  function syncFallbackVisibility() {
    if (useCanvasFallback) {
      canvas.style.display = 'block';
      offlineBadge.style.display = 'inline-flex';
      controlsWrap.style.display = 'none';
      drawRadarCanvas(canvas, state.route, state.currentPoint, state.showStartEndMarkers);
    } else {
      canvas.style.display = 'none';
      offlineBadge.style.display = 'none';
      controlsWrap.style.display = state.interactive ? 'flex' : 'none';
    }
  }

  function updateRecenterStyle() {
    const hasAny = state.route.some(isValidPoint) || isValidPoint(state.currentPoint);
    recenterBtn.style.display = userPanned || hasAny ? 'flex' : 'none';
    recenterBtn.style.borderColor = userPanned
      ? 'rgba(59, 130, 246, 0.72)'
      : 'rgba(148, 163, 184, 0.24)';
    recenterBtn.style.background = userPanned
      ? 'rgba(43, 127, 255, 0.26)'
      : 'rgba(11, 16, 28, 0.85)';
    recenterBtn.style.color = userPanned ? '#60a5fa' : '#e2e8f0';
  }

  function syncInteractive() {
    if (!map) return;
    const handlers = [
      map.dragging,
      map.touchZoom,
      map.scrollWheelZoom,
      map.doubleClickZoom,
      map.boxZoom,
      map.keyboard,
    ];
    handlers.forEach((h) => {
      if (!h) return;
      if (state.interactive) h.enable();
      else h.disable();
    });
    if (!state.interactive) {
      userPanned = false;
    }
    syncFallbackVisibility();
    updateRecenterStyle();
  }

  function renderLayers() {
    if (destroyed) return;
    const validRoute = (state.route || []).filter(isValidPoint);
    const validCurrent = isValidPoint(state.currentPoint) ? state.currentPoint : null;
    const hasAny = validRoute.length > 0 || Boolean(validCurrent);

    emptyBadge.style.display = hasAny ? 'none' : 'block';
    updateRecenterStyle();

    if (useCanvasFallback || !map) {
      syncFallbackVisibility();
      return;
    }

    const latLngs = validRoute.map((p) => [p.lat, p.lng]);
    if (validCurrent && latLngs.length > 0) {
      const last = latLngs[latLngs.length - 1];
      if (last[0] !== validCurrent.lat || last[1] !== validCurrent.lng) {
        latLngs.push([validCurrent.lat, validCurrent.lng]);
      }
    }

    glowLine.setLatLngs(latLngs);
    coreLine.setLatLngs(latLngs);

    // Start marker (green)
    if (state.showStartEndMarkers && validRoute.length >= 1) {
      const startPos = [validRoute[0].lat, validRoute[0].lng];
      if (!startMarker) {
        startMarker = L.marker(startPos, {
          icon: createStartIcon(),
          interactive: false,
          zIndexOffset: 200,
        }).addTo(map);
      } else {
        startMarker.setLatLng(startPos);
      }
    } else if (startMarker) {
      startMarker.remove();
      startMarker = null;
    }

    // Current position marker (pulsing blue)
    if (validCurrent) {
      const currPos = [validCurrent.lat, validCurrent.lng];
      if (!currentMarker) {
        currentMarker = L.marker(currPos, {
          icon: createCurrentIcon(),
          interactive: false,
          zIndexOffset: 400,
        }).addTo(map);
      } else {
        currentMarker.setLatLng(currPos);
      }
    } else if (currentMarker) {
      currentMarker.remove();
      currentMarker = null;
    }

    // End marker (red) in finished/replay mode
    if (!validCurrent && state.showStartEndMarkers && validRoute.length >= 2) {
      const lastPt = validRoute[validRoute.length - 1];
      const endPos = [lastPt.lat, lastPt.lng];
      if (!endMarker) {
        endMarker = L.marker(endPos, {
          icon: createEndIcon(),
          interactive: false,
          zIndexOffset: 300,
        }).addTo(map);
      } else {
        endMarker.setLatLng(endPos);
      }
    } else if (endMarker) {
      endMarker.remove();
      endMarker = null;
    }

    // Auto-pan or fitBounds
    if (latLngs.length === 0 && !validCurrent) {
      hasInitialFit = false;
      userPanned = false;
      updateRecenterStyle();
    } else if (validCurrent) {
      if (!userPanned) {
        const targetZoom = hasInitialFit ? Math.max(map.getZoom(), 15) : TRACKING_ZOOM;
        if (!hasInitialFit) {
          map.setView([validCurrent.lat, validCurrent.lng], targetZoom, { animate: false });
          hasInitialFit = true;
        } else {
          map.panTo([validCurrent.lat, validCurrent.lng], { animate: true, duration: 0.4 });
        }
      }
    } else if (latLngs.length >= 2) {
      const bounds = L.latLngBounds(latLngs);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 17, animate: false });
        hasInitialFit = true;
      }
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], TRACKING_ZOOM, { animate: false });
      hasInitialFit = true;
    }
  }

  function recenter() {
    if (!map) return;
    userPanned = false;
    updateRecenterStyle();
    const validCurrent = isValidPoint(state.currentPoint) ? state.currentPoint : null;
    const validRoute = (state.route || []).filter(isValidPoint);

    if (validCurrent) {
      map.setView([validCurrent.lat, validCurrent.lng], Math.max(map.getZoom(), TRACKING_ZOOM), {
        animate: true,
      });
    } else if (validRoute.length >= 2) {
      const bounds = L.latLngBounds(validRoute.map((p) => [p.lat, p.lng]));
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 17, animate: true });
      }
    } else if (validRoute.length === 1) {
      map.setView([validRoute[0].lat, validRoute[0].lng], TRACKING_ZOOM, { animate: true });
    }
  }

  recenterBtn.addEventListener('click', recenter);
  zoomInBtn.addEventListener('click', () => map?.zoomIn());
  zoomOutBtn.addEventListener('click', () => map?.zoomOut());

  // Initialize Leaflet if available
  if (L) {
    try {
      map = L.map(mapDiv, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false,
        attributionControl: true,
        dragging: state.interactive,
        touchZoom: state.interactive,
        scrollWheelZoom: state.interactive,
        doubleClickZoom: state.interactive,
        boxZoom: state.interactive,
        keyboard: state.interactive,
      });
      map.attributionControl?.setPrefix(false);

      const tileLayer = L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        {
          subdomains: 'abcd',
          maxZoom: 20,
          attribution: '&copy; OSM &copy; CARTO',
          crossOrigin: true,
        }
      );

      tileLayer.on('tileload', () => {
        tileErrorCount = 0;
        if (useCanvasFallback) {
          useCanvasFallback = false;
          syncFallbackVisibility();
          renderLayers();
        }
      });

      tileLayer.on('tileerror', () => {
        tileErrorCount += 1;
        if (tileErrorCount >= 3 && !useCanvasFallback) {
          useCanvasFallback = true;
          syncFallbackVisibility();
        }
      });

      tileLayer.addTo(map);

      glowLine = L.polyline([], {
        color: '#2B7FFF',
        weight: 10,
        opacity: 0.28,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);

      coreLine = L.polyline([], {
        color: '#3B82F6',
        weight: 4,
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);

      map.on('dragstart', () => {
        userPanned = true;
        updateRecenterStyle();
      });
    } catch {
      useCanvasFallback = true;
      map = null;
    }
  }

  function invalidateSize() {
    if (destroyed) return;
    if (useCanvasFallback || !map) {
      drawRadarCanvas(canvas, state.route, state.currentPoint, state.showStartEndMarkers);
      return;
    }
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      if (destroyed || !map) return;
      map.invalidateSize({ animate: false });
      const validCurr = isValidPoint(state.currentPoint) ? state.currentPoint : null;
      const validPts = (state.route || []).filter(isValidPoint);
      if (!userPanned && !validCurr && validPts.length >= 2) {
        const bounds = L.latLngBounds(validPts.map((p) => [p.lat, p.lng]));
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 17, animate: false });
        }
      }
    });
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => invalidateSize());
    resizeObserver.observe(root);
  }

  syncInteractive();
  renderLayers();
  mountTimer = window.setTimeout(invalidateSize, 180);

  return {
    update(nextOpts = {}) {
      if (destroyed) return;
      let sizeChanged = false;
      let interactiveChanged = false;

      if ('route' in nextOpts) {
        state.route = Array.isArray(nextOpts.route) ? nextOpts.route : [];
      }
      if ('currentPoint' in nextOpts) {
        state.currentPoint = nextOpts.currentPoint ?? null;
      }
      if ('showStartEndMarkers' in nextOpts) {
        state.showStartEndMarkers = nextOpts.showStartEndMarkers !== false;
      }
      if ('height' in nextOpts && nextOpts.height !== state.height) {
        state.height = nextOpts.height;
        root.style.height = resolveH(state.height);
        sizeChanged = true;
      }
      if ('interactive' in nextOpts && Boolean(nextOpts.interactive) !== state.interactive) {
        state.interactive = Boolean(nextOpts.interactive);
        interactiveChanged = true;
      }

      if (interactiveChanged) syncInteractive();
      renderLayers();

      if (sizeChanged || interactiveChanged) {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(invalidateSize, 240);
      }
    },
    invalidateSize,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.clearTimeout(mountTimer);
      window.clearTimeout(resizeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (map) {
        map.remove();
        map = null;
      }
      if (root.parentNode) {
        root.parentNode.removeChild(root);
      }
    },
  };
}

/**
 * Create a Cosmos Meter style compact/expandable floating PIP mini-map card.
 */
export function createPipMiniMap(container, { onClose } = {}) {
  let expanded = false;
  let destroyed = false;

  const card = document.createElement('div');
  card.className = 'animate-fade-in';
  card.style.cssText = `
    position: relative;
    width: 100%;
    border-radius: 18px;
    overflow: hidden;
    background: var(--bg-surface, #0f1420);
    border: 1px solid rgba(148, 163, 184, 0.18);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  `;

  const mapHost = document.createElement('div');
  mapHost.style.cssText = 'width: 100%; border-radius: inherit;';

  // Top-left live telemetry pill
  const pill = document.createElement('div');
  pill.style.cssText = `
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 500;
    pointer-events: none;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 11px;
    border-radius: 999px;
    background: rgba(7, 10, 16, 0.82);
    border: 1px solid rgba(59, 130, 246, 0.32);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
  `;

  const statusDot = document.createElement('span');
  statusDot.style.cssText = `
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #64748b;
    flex-shrink: 0;
  `;

  const speedEl = document.createElement('span');
  speedEl.className = 'tabular-nums';
  speedEl.style.cssText = 'font-size: 13px; font-weight: 700; color: #f8fafc;';
  speedEl.innerHTML = '0 <span style="font-size:10px;font-weight:500;color:#94a3b8;">km/h</span>';

  const divider = document.createElement('span');
  divider.style.cssText = 'width: 1px; height: 12px; background: rgba(148, 163, 184, 0.28);';

  const distEl = document.createElement('span');
  distEl.className = 'tabular-nums';
  distEl.style.cssText = 'font-size: 13px; font-weight: 700; color: #60a5fa;';
  distEl.innerHTML = '0.00 <span style="font-size:10px;font-weight:500;color:#94a3b8;">km</span>';

  pill.append(statusDot, speedEl, divider, distEl);

  // Top-right action buttons
  const actions = document.createElement('div');
  actions.style.cssText = `
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 500;
    display: flex;
    align-items: center;
    gap: 6px;
  `;

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.title = '展開大地圖';
  expandBtn.setAttribute('aria-label', '展開大地圖');
  expandBtn.innerHTML = SVG_ICONS.maximize;
  expandBtn.style.cssText = `
    width: 32px;
    height: 32px;
    border-radius: 10px;
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: rgba(7, 10, 16, 0.82);
    color: #f8fafc;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  `;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.title = '關閉子母地圖';
  closeBtn.setAttribute('aria-label', '關閉子母地圖');
  closeBtn.innerHTML = SVG_ICONS.close;
  closeBtn.style.cssText = `
    width: 32px;
    height: 32px;
    border-radius: 10px;
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: rgba(7, 10, 16, 0.82);
    color: #cbd5e1;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  `;

  actions.append(expandBtn, closeBtn);

  // Bottom-left compact hint button
  const expandHint = document.createElement('button');
  expandHint.type = 'button';
  expandHint.innerHTML = `<span style="color:#60a5fa;display:inline-flex;">${SVG_ICONS.nav}</span><span>點擊展開互動地圖</span>`;
  expandHint.style.cssText = `
    position: absolute;
    left: 10px;
    bottom: 8px;
    z-index: 500;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 8px;
    border: 1px solid rgba(148, 163, 184, 0.2);
    background: rgba(7, 10, 16, 0.72);
    color: #94a3b8;
    font-size: 10px;
    font-weight: 500;
    cursor: pointer;
    backdrop-filter: blur(8px);
  `;

  card.append(mapHost, pill, actions, expandHint);
  container.appendChild(card);

  const liveMap = createLiveMap(mapHost, {
    route: [],
    currentPoint: null,
    height: 150,
    interactive: false,
    showStartEndMarkers: true,
  });

  function toggleExpanded(force) {
    expanded = typeof force === 'boolean' ? force : !expanded;
    expandBtn.innerHTML = expanded ? SVG_ICONS.minimize : SVG_ICONS.maximize;
    expandBtn.title = expanded ? '收合小地圖' : '展開大地圖';
    expandBtn.setAttribute('aria-label', expanded ? '收合小地圖' : '展開大地圖');
    expandBtn.style.background = expanded
      ? 'rgba(43, 127, 255, 0.86)'
      : 'rgba(7, 10, 16, 0.82)';
    expandHint.style.display = expanded ? 'none' : 'inline-flex';
    liveMap.update({
      height: expanded ? 300 : 150,
      interactive: expanded,
    });
  }

  expandBtn.addEventListener('click', () => toggleExpanded());
  expandHint.addEventListener('click', () => toggleExpanded(true));
  closeBtn.addEventListener('click', () => {
    if (typeof onClose === 'function') onClose();
  });

  return {
    update({ route = [], currentSpeedKmh = 0, distanceM = 0, isRunning = false } = {}) {
      if (destroyed) return;
      const safeRoute = Array.isArray(route) ? route : [];
      const latestPoint = safeRoute.length > 0 ? safeRoute[safeRoute.length - 1] : null;
      const activeCurrentPoint = isRunning
        ? latestPoint
        : safeRoute.length === 1
          ? latestPoint
          : null;

      // Update border glow & live dot
      card.style.borderColor = isRunning
        ? 'rgba(59, 130, 246, 0.45)'
        : 'rgba(148, 163, 184, 0.18)';
      card.style.boxShadow = isRunning
        ? '0 0 22px rgba(43, 127, 255, 0.2), 0 8px 24px rgba(0, 0, 0, 0.5)'
        : '0 8px 24px rgba(0, 0, 0, 0.45)';

      statusDot.style.background = isRunning ? '#10b981' : '#64748b';
      statusDot.style.boxShadow = isRunning ? '0 0 8px #10b981' : 'none';
      statusDot.style.animation = isRunning ? 'pulse-dot 1.5s infinite' : 'none';

      const speedInt = Math.max(0, Math.round(currentSpeedKmh || 0));
      const distKm = (Math.max(0, distanceM || 0) / 1000).toFixed(2);
      speedEl.innerHTML = `${speedInt} <span style="font-size:10px;font-weight:500;color:#94a3b8;">km/h</span>`;
      distEl.innerHTML = `${distKm} <span style="font-size:10px;font-weight:500;color:#94a3b8;">km</span>`;

      liveMap.update({
        route: safeRoute,
        currentPoint: activeCurrentPoint,
      });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      liveMap.destroy();
      if (card.parentNode) {
        card.parentNode.removeChild(card);
      }
    },
  };
}
