// Pure ES Module — Trips History & Revenue View
import { createStatsPanel } from './statsPanel.js';
import { createTripDetailModal } from './tripDetailModal.js';

const FILTER_CHIPS = [
  { key: 'all', label: '全部' },
  { key: 'meter', label: '跳錶' },
  { key: 'manual', label: '手動記單' },
  { key: 'designated_driver', label: '代駕' },
];

const ICONS = {
  download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  close: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  filter: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
  receipt: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M16 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>`,
  mapPin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  nav: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  clock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTripDateTime(ts) {
  const d = new Date(ts || Date.now());
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (isSameDay) return `今天 ${hh}:${mm}`;

  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  if (d.getFullYear() !== now.getFullYear()) {
    return `${d.getFullYear()}/${month}/${day} ${hh}:${mm}`;
  }
  return `${month}/${day} ${hh}:${mm}`;
}

function formatDuration(sec) {
  const total = Math.max(0, Math.round(sec || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}時${mins}分`;
  if (mins > 0) return secs > 0 ? `${mins}分${secs}秒` : `${mins}分鐘`;
  return `${secs}秒`;
}

function getCategoryStyle(category) {
  if (category === 'designated_driver') {
    return {
      bg: 'rgba(139, 92, 246, 0.16)',
      color: '#c4b5fd',
      border: '1px solid rgba(139, 92, 246, 0.35)',
    };
  }
  if (category === 'custom') {
    return {
      bg: 'rgba(20, 184, 166, 0.15)',
      color: '#5eead4',
      border: '1px solid rgba(20, 184, 166, 0.32)',
    };
  }
  return {
    bg: 'rgba(43, 127, 255, 0.15)',
    color: '#93c5fd',
    border: '1px solid rgba(43, 127, 255, 0.32)',
  };
}

export function createTripsView(container, { onDeleteTrip, onUpdateTrip, onExportCsv } = {}) {
  let trips = [];
  let searchQuery = '';
  let activeFilter = 'all';
  let destroyed = false;

  const root = document.createElement('div');
  root.style.cssText = 'padding:14px 16px 24px;display:flex;flex-direction:column;gap:16px;';

  root.innerHTML = `
    <!-- Header -->
    <header style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <div>
        <h1 style="margin:0;font-size:21px;font-weight:800;color:#f8fafc;letter-spacing:-0.01em;">行程與營收</h1>
        <p data-trip-count style="margin:2px 0 0;font-size:12px;color:#64748b;">共 0 筆本機行程紀錄</p>
      </div>
      <button type="button" data-export-csv class="btn btn-ghost" style="padding:8px 12px;font-size:12px;border-radius:12px;">
        ${ICONS.download}<span>匯出 CSV</span>
      </button>
    </header>

    <!-- Stats Panel Host -->
    <div data-stats-host></div>

    <!-- Search & Filter Bar -->
    <div style="display:flex;flex-direction:column;gap:10px;">
      <div style="position:relative;">
        <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none;display:inline-flex;">
          ${ICONS.search}
        </span>
        <input type="text" data-search-input placeholder="搜尋上下車地點、備註、錶種..." style="
          width:100%;padding:10px 36px 10px 36px;font-size:13px;border-radius:12px;
          background:var(--bg-surface,#0f1420);
          border:1px solid var(--border-subtle,rgba(148,163,184,0.16));
        " />
        <button type="button" data-clear-search aria-label="清除搜尋" style="
          position:absolute;right:8px;top:50%;transform:translateY(-50%);
          width:24px;height:24px;border-radius:999px;border:none;
          background:rgba(148,163,184,0.18);color:#cbd5e1;
          display:none;align-items:center;justify-content:center;cursor:pointer;
        ">${ICONS.close}</button>
      </div>

      <div data-filter-bar style="display:flex;align-items:center;gap:6px;overflow-x:auto;padding-bottom:2px;"></div>
    </div>

    <!-- Chronological Trip List -->
    <div data-trips-list style="display:flex;flex-direction:column;gap:10px;"></div>

    <!-- Detail Modal Host -->
    <div data-modal-host></div>
  `;

  container.appendChild(root);

  const countEl = root.querySelector('[data-trip-count]');
  const exportBtn = root.querySelector('[data-export-csv]');
  const statsHost = root.querySelector('[data-stats-host]');
  const searchInput = root.querySelector('[data-search-input]');
  const clearSearchBtn = root.querySelector('[data-clear-search]');
  const filterBar = root.querySelector('[data-filter-bar]');
  const listEl = root.querySelector('[data-trips-list]');
  const modalHost = root.querySelector('[data-modal-host]');

  const statsPanel = createStatsPanel(statsHost);
  const detailModal = createTripDetailModal(modalHost, {
    onClose: () => {},
    onDelete: (id) => {
      if (typeof onDeleteTrip === 'function') onDeleteTrip(id);
    },
    onUpdate: (updatedTrip) => {
      if (typeof onUpdateTrip === 'function') onUpdateTrip(updatedTrip);
    },
  });

  exportBtn.addEventListener('click', () => {
    if (trips.length > 0 && typeof onExportCsv === 'function') {
      onExportCsv();
    }
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    clearSearchBtn.style.display = searchQuery ? 'flex' : 'none';
    renderList();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    clearSearchBtn.style.display = 'none';
    renderList();
  });

  function renderFilters() {
    filterBar.innerHTML = `
      <span style="display:inline-flex;flex-shrink:0;">${ICONS.filter}</span>
      ${FILTER_CHIPS.map((chip) => {
        const active = activeFilter === chip.key;
        return `
          <button type="button" data-filter="${chip.key}" style="
            appearance:none;
            border:${active ? '1px solid rgba(59,130,246,0.6)' : '1px solid rgba(148,163,184,0.18)'};
            border-radius:999px;padding:5px 12px;font-size:12px;
            font-weight:${active ? 700 : 500};white-space:nowrap;cursor:pointer;
            background:${active ? 'rgba(43,127,255,0.2)' : 'var(--bg-surface,#0f1420)'};
            color:${active ? '#93c5fd' : '#94a3b8'};transition:all 0.15s ease;
          ">${chip.label}</button>
        `;
      }).join('')}
    `;

    filterBar.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        renderFilters();
        renderList();
      });
    });
  }

  function renderList() {
    if (destroyed) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = [...trips]
      .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
      .filter((trip) => {
        if (activeFilter === 'meter' && trip.source !== 'meter') return false;
        if (activeFilter === 'manual' && trip.source !== 'manual') return false;
        if (activeFilter === 'designated_driver' && trip.category !== 'designated_driver') {
          return false;
        }
        if (!q) return true;
        const hay = [
          trip.startAddress,
          trip.endAddress,
          trip.note,
          trip.tariffName,
          trip.plateNumber || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });

    if (filtered.length === 0) {
      const hasActiveFilters = searchQuery.trim().length > 0 || activeFilter !== 'all';
      listEl.innerHTML = `
        <div class="card" style="padding:32px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;">
          <div style="width:48px;height:48px;border-radius:14px;background:rgba(43,127,255,0.12);border:1px solid rgba(43,127,255,0.25);display:flex;align-items:center;justify-content:center;">
            ${ICONS.receipt}
          </div>
          <div style="font-size:14px;font-weight:700;color:#e2e8f0;">
            ${trips.length === 0 ? '尚無行程紀錄' : '找不到符合條件的行程'}
          </div>
          <div style="font-size:12px;color:#64748b;line-height:1.5;max-width:260px;">
            ${
              trips.length === 0
                ? '完成跳錶結算或於「工具 → 行程管家」手動補單後，行程與軌跡會自動保存於此。'
                : '請嘗試調整搜尋關鍵字或切換篩選條件。'
            }
          </div>
          ${
            hasActiveFilters
              ? `<button type="button" data-reset-filters class="btn btn-ghost" style="padding:7px 14px;font-size:12px;margin-top:4px;">清除篩選條件</button>`
              : ''
          }
        </div>
      `;
      listEl.querySelector('[data-reset-filters]')?.addEventListener('click', () => {
        searchQuery = '';
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        activeFilter = 'all';
        renderFilters();
        renderList();
      });
      return;
    }

    listEl.innerHTML = filtered
      .map((trip) => {
        const catStyle = getCategoryStyle(trip.category);
        const hasRoute = Array.isArray(trip.route) && trip.route.length > 0;
        const hasAddr = Boolean(trip.startAddress?.trim() || trip.endAddress?.trim());
        const addrLine = hasAddr
          ? `${trip.startAddress?.trim() || '未填寫起點'} → ${trip.endAddress?.trim() || '未填寫終點'}`
          : trip.note?.trim() || '點擊檢視明細、路線回放或補充地點';
        const isMeter = trip.source === 'meter';

        return `
          <button type="button" data-trip-id="${esc(trip.id)}" class="card" style="
            width:100%;text-align:left;padding:13px 14px;cursor:pointer;
            display:flex;flex-direction:column;gap:9px;
            border-color:rgba(148,163,184,0.14);
          ">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
              <div style="display:flex;flex-direction:column;gap:5px;min-width:0;">
                <span class="tabular-nums" style="font-size:12px;font-weight:600;color:#94a3b8;">
                  ${esc(formatTripDateTime(trip.startedAt))}
                </span>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:${catStyle.bg};color:${catStyle.color};border:${catStyle.border};">
                    ${esc(trip.tariffName || '標準費率')}
                  </span>
                  <span style="
                    padding:2px 7px;border-radius:999px;font-size:10px;font-weight:600;
                    background:${isMeter ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.15)'};
                    color:${isMeter ? '#34d399' : '#fbbf24'};
                    border:${isMeter ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(245,158,11,0.32)'};
                  ">${isMeter ? '跳錶' : '手動記單'}</span>
                </div>
              </div>

              <div class="tabular-nums" style="font-size:20px;font-weight:800;color:#f8fafc;white-space:nowrap;letter-spacing:-0.02em;">
                <span style="font-size:11px;font-weight:600;color:#60a5fa;margin-right:3px;">NT$</span>${Math.round(trip.fare?.finalFare || 0).toLocaleString('zh-TW')}
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:6px;font-size:13px;color:${hasAddr || trip.note ? '#e2e8f0' : '#64748b'};overflow:hidden;">
              <span style="color:${hasAddr ? '#60a5fa' : '#64748b'};display:inline-flex;flex-shrink:0;">${ICONS.mapPin}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(addrLine)}</span>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;padding-top:7px;border-top:1px solid rgba(148,163,184,0.1);font-size:12px;color:#94a3b8;">
              <div style="display:flex;align-items:center;gap:12px;">
                <span class="tabular-nums" style="display:inline-flex;align-items:center;gap:4px;">
                  ${ICONS.nav}${((trip.distanceM || 0) / 1000).toFixed(1)} km
                </span>
                <span class="tabular-nums" style="display:inline-flex;align-items:center;gap:4px;">
                  ${ICONS.clock}${esc(formatDuration(trip.elapsedSec))}
                </span>
              </div>
              ${
                hasRoute
                  ? `<span style="font-size:10px;font-weight:600;color:#60a5fa;background:rgba(43,127,255,0.12);padding:2px 7px;border-radius:6px;">含 GPS 軌跡</span>`
                  : ''
              }
            </div>
          </button>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-trip-id]').forEach((cardBtn) => {
      cardBtn.addEventListener('click', () => {
        const id = cardBtn.getAttribute('data-trip-id');
        const found = trips.find((t) => t.id === id);
        if (found) detailModal.open(found);
      });
    });
  }

  renderFilters();

  return {
    render({ trips: nextTrips = [] } = {}) {
      if (destroyed) return;
      trips = Array.isArray(nextTrips) ? nextTrips : [];
      countEl.textContent = `共 ${trips.length} 筆本機行程紀錄`;

      const empty = trips.length === 0;
      exportBtn.disabled = empty;
      exportBtn.style.color = empty ? '#64748b' : '#93c5fd';
      exportBtn.style.borderColor = empty
        ? 'rgba(148, 163, 184, 0.14)'
        : 'rgba(59, 130, 246, 0.35)';
      exportBtn.style.background = empty
        ? 'rgba(15, 20, 32, 0.6)'
        : 'rgba(43, 127, 255, 0.12)';

      statsPanel.render({ trips });
      renderList();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      statsPanel.destroy();
      detailModal.destroy();
      if (root.parentNode) {
        root.parentNode.removeChild(root);
      }
    },
  };
}
