/**
 * LocalStorage persistence & shared formatting/UI helpers for Cosmos Meter (藍錶) Pro PWA.
 */

const STORAGE_KEYS = {
  SETTINGS: 'cosmos_meter_settings_v1',
  CUSTOM_TARIFFS: 'cosmos_meter_custom_tariffs_v1',
  TRIPS: 'cosmos_meter_trips_v1',
};

export const DEFAULT_GPS_CONFIG = {
  lowSpeedDistanceM: 7,
  lowSpeedWindowSec: 2,
  maxAccuracyM: 35,
  medianWindowSize: 5,
  maxJumpSpeedKmh: 180,
  stationaryTimeoutSec: 6,
};

export const DEFAULT_SETTINGS = {
  activeTariffId: 'taipei-taxi',
  gps: { ...DEFAULT_GPS_CONFIG },
  soundEnabled: true,
  wakeLockEnabled: true,
  showPipMap: true,
  plateNumber: '',
  driverName: '',
  defaultWatermarkNote: '藍錶 Pro 行車紀錄',
};

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

function safeParseJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadSettings() {
  const storage = getStorage();
  const parsed = safeParseJson(storage ? storage.getItem(STORAGE_KEYS.SETTINGS) : null);
  if (!parsed || typeof parsed !== 'object') {
    return {
      ...DEFAULT_SETTINGS,
      gps: { ...DEFAULT_GPS_CONFIG },
    };
  }
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    gps: {
      ...DEFAULT_GPS_CONFIG,
      ...(parsed.gps || {}),
    },
  };
}

export function saveSettings(s) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  } catch {
    // Ignore quota errors
  }
}

export function loadCustomTariffs() {
  const storage = getStorage();
  const parsed = safeParseJson(storage ? storage.getItem(STORAGE_KEYS.CUSTOM_TARIFFS) : null);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string');
}

export function saveCustomTariffs(list) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.CUSTOM_TARIFFS, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function loadTrips() {
  const storage = getStorage();
  const parsed = safeParseJson(storage ? storage.getItem(STORAGE_KEYS.TRIPS) : null);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((item) => item && typeof item.id === 'string')
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
}

export function saveTrips(trips) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(trips));
  } catch {
    // Ignore quota errors
  }
}

export function addTrip(trip) {
  const existing = loadTrips();
  const next = [trip, ...existing.filter((t) => t.id !== trip.id)].sort(
    (a, b) => (b.startedAt || 0) - (a.startedAt || 0)
  );
  saveTrips(next);
  return next;
}

export function updateTrip(trip) {
  const existing = loadTrips();
  const next = existing
    .map((t) => (t.id === trip.id ? trip : t))
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  saveTrips(next);
  return next;
}

export function deleteTrip(id) {
  const existing = loadTrips();
  const next = existing.filter((t) => t.id !== id);
  saveTrips(next);
  return next;
}

export function exportAllDataJson() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'cosmos-meter-pwa',
    settings: loadSettings(),
    customTariffs: loadCustomTariffs(),
    trips: loadTrips(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllDataJson(json) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return false;

    const hasValidSection =
      Boolean(parsed.settings) ||
      Array.isArray(parsed.customTariffs) ||
      Array.isArray(parsed.trips);
    if (!hasValidSection) return false;

    if (parsed.settings && typeof parsed.settings === 'object') {
      const merged = {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        gps: {
          ...DEFAULT_GPS_CONFIG,
          ...(parsed.settings.gps || {}),
        },
      };
      saveSettings(merged);
    }

    if (Array.isArray(parsed.customTariffs)) {
      const validTariffs = parsed.customTariffs.filter(
        (t) => t && typeof t.id === 'string' && typeof t.name === 'string'
      );
      saveCustomTariffs(validTariffs);
    }

    if (Array.isArray(parsed.trips)) {
      const validTrips = parsed.trips.filter((t) => t && typeof t.id === 'string');
      saveTrips(validTrips);
    }

    return true;
  } catch {
    return false;
  }
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDuration(totalSec) {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${h}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

export function formatDateTime(ts) {
  if (!ts) return '--';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '--';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

let toastTimer = null;

export function showToast(message, type = 'info') {
  if (typeof document === 'undefined') return;
  let root = document.getElementById('app-toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'app-toast-root';
    document.body.appendChild(root);
  }
  root.innerHTML = `<div class="app-toast app-toast--${escapeHtml(type)} animate-fade-in" role="status">${escapeHtml(
    message
  )}</div>`;
  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    if (root) root.innerHTML = '';
    toastTimer = null;
  }, 2600);
}
