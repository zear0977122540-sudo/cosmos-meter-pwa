import { icon } from './icons.js';
import {
  addTrip,
  deleteTrip,
  exportAllDataJson,
  importAllDataJson,
  loadCustomTariffs,
  loadSettings,
  loadTrips,
  saveCustomTariffs,
  saveSettings,
  showToast,
  updateTrip,
} from './storage.js';
import { BUILT_IN_TARIFFS } from './data/taiwanTariffs.js';
import { MeterController } from './engine/meterController.js';
import { createMeterView } from './views/meterView.js';
import { createTripsView } from './views/tripsView.js';
import { createTariffView } from './views/tariffView.js';
import { createDispatchView, exportTripsToCsv } from './views/dispatchView.js';
import { createTimeCameraView } from './views/timeCameraView.js';
import { createSettingsView } from './views/settingsView.js';

const TABS = [
  { id: 'meter', label: '跳錶', iconName: 'gauge' },
  { id: 'trips', label: '行程', iconName: 'history' },
  { id: 'tariffs', label: '費率', iconName: 'list-checks' },
  { id: 'tools', label: '工具', iconName: 'wrench' },
  { id: 'settings', label: '設定', iconName: 'settings' },
];

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // SW registration optional in restricted contexts
      });
    });
  }
}

function bootstrap() {
  registerServiceWorker();

  // Application state
  let activeTab = 'meter';
  let toolsSubTab = 'dispatch';
  let settings = loadSettings();
  let customTariffs = loadCustomTariffs();
  let trips = loadTrips();

  function getAllTariffs() {
    return [...BUILT_IN_TARIFFS, ...customTariffs];
  }

  function getActiveTariff() {
    const all = getAllTariffs();
    const found = all.find((t) => t.id === settings.activeTariffId);
    if (found) return found;
    const fallback = all[0];
    if (fallback && settings.activeTariffId !== fallback.id) {
      settings = { ...settings, activeTariffId: fallback.id };
      saveSettings(settings);
    }
    return fallback;
  }

  function getLatestFare() {
    const meterState = controller.getState();
    if (meterState.status !== 'idle') {
      return meterState.fare.finalFare;
    }
    return trips.length > 0 ? trips[0].fare.finalFare : null;
  }

  // Single persistent MeterController instance across all tabs
  const controller = new MeterController({
    tariff: getActiveTariff(),
    gpsConfig: settings.gps,
    soundEnabled: settings.soundEnabled,
    wakeLockEnabled: settings.wakeLockEnabled,
  });

  // DOM slots
  const bannerSlot = document.getElementById('active-meter-banner-slot');
  const tabbarEl = document.getElementById('bottom-tabbar');
  const panels = {
    meter: document.getElementById('panel-meter'),
    trips: document.getElementById('panel-trips'),
    tariffs: document.getElementById('panel-tariffs'),
    tools: document.getElementById('panel-tools'),
    settings: document.getElementById('panel-settings'),
  };

  // Build tools panel structure (segmented switcher + 2 sub-containers)
  panels.tools.innerHTML = `
    <div class="tools-switcher-wrap">
      <div class="tools-segmented" role="tablist" aria-label="司機工具切換">
        <button type="button" class="tools-seg-btn active" data-subtab="dispatch" role="tab" aria-selected="true">
          ${icon('clipboard-list', 16)}
          <span>報分與行程管家</span>
        </button>
        <button type="button" class="tools-seg-btn" data-subtab="camera" role="tab" aria-selected="false">
          ${icon('camera', 16)}
          <span>時間相機</span>
        </button>
      </div>
    </div>
    <div id="tools-dispatch-slot"></div>
    <div id="tools-camera-slot" hidden></div>
  `;

  const dispatchSlot = panels.tools.querySelector('#tools-dispatch-slot');
  const cameraSlot = panels.tools.querySelector('#tools-camera-slot');

  // Mount views
  const meterView = createMeterView(panels.meter, {
    onSelectTariff: handleSelectTariff,
    onStart: () => controller.start(),
    onPause: () => controller.pause(),
    onResume: () => controller.resume(),
    onFinish: () => controller.finish(),
    onReset: () => controller.reset(),
    onStartSim: (speed) => controller.startSimulation(speed),
    onStopSim: () => controller.stopSimulation(),
    onToggleSurcharge: (key) => controller.toggleSurcharge(key),
    onSetExtraFee: (amount, note) => controller.setExtraFee(amount, note),
    onSaveTrip: handleSaveMeterTrip,
    onTogglePipMap: handleTogglePipMap,
  });

  const tripsView = createTripsView(panels.trips, {
    onDeleteTrip: handleDeleteTrip,
    onUpdateTrip: handleUpdateTrip,
    onExportCsv: handleExportCsv,
  });

  const tariffView = createTariffView(panels.tariffs, {
    onSelectTariff: handleSelectTariff,
    onSaveCustomTariff: handleSaveCustomTariff,
    onDeleteCustomTariff: handleDeleteCustomTariff,
  });

  const dispatchView = createDispatchView(dispatchSlot, {
    onAddManualTrip: handleAddManualTrip,
    onExportCsv: handleExportCsv,
  });

  const timeCameraView = createTimeCameraView(cameraSlot);

  const settingsView = createSettingsView(panels.settings, {
    onUpdateSettings: handleUpdateSettings,
    onExportBackup: handleExportBackup,
    onImportBackup: handleImportBackup,
  });

  // Render functions
  function renderTabbar() {
    const meterState = controller.getState();
    const isActive = meterState.status === 'running' || meterState.status === 'paused';
    const isPaused = meterState.status === 'paused';

    tabbarEl.innerHTML = TABS.map(
      (tab) => `
      <button
        type="button"
        class="tab-btn ${activeTab === tab.id ? 'active' : ''}"
        data-tab="${tab.id}"
        aria-current="${activeTab === tab.id ? 'page' : 'false'}"
      >
        ${tab.id === 'meter' && isActive ? `<span class="tab-badge-dot ${isPaused ? 'paused' : ''}"></span>` : ''}
        ${icon(tab.iconName, 21)}
        <span>${tab.label}</span>
      </button>
    `
    ).join('');
  }

  function renderActiveBanner() {
    const meterState = controller.getState();
    const isActive = meterState.status === 'running' || meterState.status === 'paused';
    if (!isActive || activeTab === 'meter') {
      bannerSlot.innerHTML = '';
      return;
    }
    const isPaused = meterState.status === 'paused';
    bannerSlot.innerHTML = `
      <div class="active-meter-pill animate-fade-in ${isPaused ? 'paused' : ''}" id="return-to-meter-pill" role="button" tabindex="0">
        <div class="row">
          <span class="status-dot ${isPaused ? 'status-dot--amber' : 'status-dot--emerald'}"></span>
          <span class="font-bold text-sm">${isPaused ? '跳錶暫停中' : '計費進行中'}</span>
          <span class="text-sm text-secondary tabular-nums">${(meterState.distanceM / 1000).toFixed(2)} km</span>
        </div>
        <div class="row">
          <span class="tabular-nums font-extrabold text-blue" style="font-size:16px">NT$ ${meterState.fare.finalFare}</span>
          <span class="text-xs text-secondary">返回跳錶 →</span>
        </div>
      </div>
    `;
  }

  function renderMeter() {
    meterView.render({
      state: controller.getState(),
      activeTariff: getActiveTariff(),
      allTariffs: getAllTariffs(),
      settings,
    });
  }

  function renderTrips() {
    tripsView.render({ trips });
  }

  function renderTariffs() {
    tariffView.render({
      allTariffs: getAllTariffs(),
      activeTariffId: getActiveTariff().id,
    });
  }

  function renderTools() {
    const btns = panels.tools.querySelectorAll('.tools-seg-btn');
    btns.forEach((btn) => {
      const isSelected = btn.dataset.subtab === toolsSubTab;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    dispatchSlot.hidden = toolsSubTab !== 'dispatch';
    cameraSlot.hidden = toolsSubTab !== 'camera';

    if (toolsSubTab === 'dispatch') {
      dispatchView.render({
        allTariffs: getAllTariffs(),
        activeTariffId: getActiveTariff().id,
        trips,
        settings,
      });
    } else {
      timeCameraView.render({
        settings,
        latestFare: getLatestFare(),
      });
    }
  }

  function renderSettings() {
    settingsView.render({ settings });
  }

  function switchTab(nextTab) {
    if (!panels[nextTab]) return;
    activeTab = nextTab;
    Object.entries(panels).forEach(([key, el]) => {
      const show = key === activeTab;
      el.hidden = !show;
      el.classList.toggle('active', show);
    });
    renderTabbar();
    renderActiveBanner();

    if (activeTab === 'meter') renderMeter();
    if (activeTab === 'trips') renderTrips();
    if (activeTab === 'tariffs') renderTariffs();
    if (activeTab === 'tools') renderTools();
    if (activeTab === 'settings') renderSettings();

    const contentEl = document.getElementById('app-content');
    if (contentEl) contentEl.scrollTop = 0;
  }

  // Action handlers
  function handleSelectTariff(id) {
    const all = getAllTariffs();
    const chosen = all.find((t) => t.id === id);
    if (!chosen) return;
    settings = { ...settings, activeTariffId: chosen.id };
    saveSettings(settings);
    controller.setTariff(chosen);
    renderMeter();
    if (activeTab === 'tariffs') renderTariffs();
    if (activeTab === 'tools') renderTools();
    showToast(`已切換費率：${chosen.name}`, 'success');
  }

  function handleTogglePipMap() {
    settings = { ...settings, showPipMap: !settings.showPipMap };
    saveSettings(settings);
    renderMeter();
    if (activeTab === 'settings') renderSettings();
  }

  function handleUpdateSettings(nextSettings) {
    settings = {
      ...nextSettings,
      gps: { ...nextSettings.gps },
    };
    saveSettings(settings);
    controller.updateGpsConfig(settings.gps);
    controller.updateOptions({
      soundEnabled: settings.soundEnabled,
      wakeLockEnabled: settings.wakeLockEnabled,
    });
    controller.setTariff(getActiveTariff());
    renderSettings();
    renderMeter();
  }

  function handleSaveMeterTrip(note = '') {
    const record = controller.buildTripRecord({
      note,
      plateNumber: settings.plateNumber || undefined,
    });
    trips = addTrip(record);
    controller.reset();
    renderMeter();
    renderTrips();
    showToast(`已儲存行程 · NT$ ${record.fare.finalFare}`, 'success');
  }

  function handleAddManualTrip(trip) {
    trips = addTrip(trip);
    renderTrips();
    if (activeTab === 'tools') renderTools();
    showToast(`已新增手動行程 · NT$ ${trip.fare.finalFare}`, 'success');
  }

  function handleUpdateTrip(trip) {
    trips = updateTrip(trip);
    renderTrips();
    showToast('行程已更新', 'success');
  }

  function handleDeleteTrip(id) {
    trips = deleteTrip(id);
    renderTrips();
    showToast('已刪除行程');
  }

  function handleSaveCustomTariff(tariff) {
    const normalized = { ...tariff, isBuiltIn: false };
    const exists = customTariffs.some((t) => t.id === normalized.id);
    customTariffs = exists
      ? customTariffs.map((t) => (t.id === normalized.id ? normalized : t))
      : [...customTariffs, normalized];
    saveCustomTariffs(customTariffs);
    if (settings.activeTariffId === normalized.id) {
      controller.setTariff(normalized);
    }
    renderTariffs();
    renderMeter();
    showToast(`已儲存自訂費率：${normalized.name}`, 'success');
  }

  function handleDeleteCustomTariff(id) {
    customTariffs = customTariffs.filter((t) => t.id !== id);
    saveCustomTariffs(customTariffs);
    if (settings.activeTariffId === id && BUILT_IN_TARIFFS[0]) {
      settings = { ...settings, activeTariffId: BUILT_IN_TARIFFS[0].id };
      saveSettings(settings);
      controller.setTariff(BUILT_IN_TARIFFS[0]);
    }
    renderTariffs();
    renderMeter();
    showToast('已刪除自訂費率');
  }

  function handleExportCsv() {
    exportTripsToCsv(trips);
    showToast(`已匯出 ${trips.length} 筆行程 CSV`, 'success');
  }

  function handleExportBackup() {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cosmos-meter-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('已匯出本機備份檔 (.json)', 'success');
  }

  function handleImportBackup(json) {
    const ok = importAllDataJson(json);
    if (ok) {
      settings = loadSettings();
      customTariffs = loadCustomTariffs();
      trips = loadTrips();
      const active = getActiveTariff();
      controller.setTariff(active);
      controller.updateGpsConfig(settings.gps);
      controller.updateOptions({
        soundEnabled: settings.soundEnabled,
        wakeLockEnabled: settings.wakeLockEnabled,
      });
      renderMeter();
      renderTrips();
      renderTariffs();
      renderSettings();
      showToast('備份還原成功', 'success');
    } else {
      showToast('備份格式錯誤，還原失敗', 'error');
    }
    return ok;
  }

  // Event listeners
  tabbarEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn || !btn.dataset.tab) return;
    switchTab(btn.dataset.tab);
  });

  bannerSlot.addEventListener('click', (e) => {
    if (e.target.closest('#return-to-meter-pill')) {
      switchTab('meter');
    }
  });

  panels.tools.addEventListener('click', (e) => {
    const btn = e.target.closest('.tools-seg-btn');
    if (!btn || !btn.dataset.subtab) return;
    toolsSubTab = btn.dataset.subtab;
    renderTools();
  });

  // Subscribe to MeterController updates
  let lastStatus = controller.getState().status;
  controller.subscribe((nextState) => {
    renderMeter();
    renderActiveBanner();
    if (nextState.status !== lastStatus) {
      lastStatus = nextState.status;
      renderTabbar();
    }
  });

  // Initial render
  renderTabbar();
  renderMeter();
  renderTrips();
  renderTariffs();
  renderSettings();

  // Expose debug handle on window for easy inspection
  window.__COSMOS_METER__ = {
    controller,
    switchTab,
    getSettings: () => settings,
    getTrips: () => trips,
    getAllTariffs,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
