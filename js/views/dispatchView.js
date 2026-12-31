// Cosmos Meter (藍錶) — Dispatch Quote, Manual Trip Manager & CSV/Daily Report Export
// Pure ES Module (zero build step). Imports estimateRouteFare from ../engine/fareCalculator.js.

import { estimateRouteFare } from '../engine/fareCalculator.js';

const ETA_QUICK_CHIPS = [3, 5, 8, 10, 15, 20];

const SVG_ICONS = {
  calculator:
    '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
  sheet:
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  wand: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',
  trash:
    '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  sparkles:
    '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
  swap: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
  mapPin:
    '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  plusCircle: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
  copy: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  externalLink:
    '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  calendar:
    '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  route:
    '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  wallet:
    '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  fileText:
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
};

function svgIcon(name, size = 16, color = 'currentColor') {
  const path = SVG_ICONS[name] || '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${path}</svg>`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateTimeZh(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

function formatTimeOnly(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function toDateTimeLocalValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function getCategoryLabel(cat) {
  if (cat === 'taxi') return '計程車';
  if (cat === 'designated_driver') return '代駕';
  return '自訂費率';
}

/**
 * Exports all trip records to a UTF-8 with BOM CSV file so Microsoft Excel
 * opens Traditional Chinese cleanly without garbled characters.
 */
export function exportTripsToCsv(trips = []) {
  const headers = [
    '行程編號',
    '來源',
    '開始時間',
    '結束時間',
    '費率名稱',
    '類別',
    '里程(km)',
    '行車時間(分)',
    '延滯時間(分)',
    '起跳價',
    '里程費',
    '延滯費',
    '長途加成',
    '夜間加成',
    '尖峰加成',
    '春節加成',
    '額外費用',
    '百回折抵',
    '應收總額(NT$)',
    '上車地點',
    '下車地點',
    '車牌號碼',
    '備註',
  ];

  const rows = trips.map((t) => {
    const fare = t.fare || {};
    return [
      t.id,
      t.source === 'meter' ? 'GPS跳錶' : '手動補單',
      formatDateTimeZh(t.startedAt),
      formatDateTimeZh(t.endedAt),
      t.tariffName,
      getCategoryLabel(t.category),
      ((t.distanceM || 0) / 1000).toFixed(2),
      ((t.elapsedSec || 0) / 60).toFixed(1),
      ((t.waitingSec || 0) / 60).toFixed(1),
      fare.baseFare ?? 0,
      fare.distanceFare ?? 0,
      fare.delayFare ?? 0,
      fare.stagedFare ?? 0,
      fare.nightFare ?? 0,
      fare.peakExtra ?? 0,
      fare.springFestivalFare ?? 0,
      fare.extraFee ?? 0,
      fare.baiHuiRebate ?? 0,
      fare.finalFare ?? 0,
      t.startAddress || '',
      t.endAddress || '',
      t.plateNumber || '',
      t.note || '',
    ];
  });

  const csvBody = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date();
  const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  a.href = url;
  a.download = `藍錶行程明細_${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function cleanAddressToken(raw) {
  return String(raw || '')
    .replace(/(?:預計|約|大概)?\s*\d+(?:\.\d+)?\s*(?:公里|km|KM|分鐘|分|min)/gi, '')
    .replace(/^[\s:：\-–—•·]+|[\s,，;；。!！?？\-–—]+$/g, '')
    .trim();
}

function parseDispatchText(raw) {
  const text = String(raw || '').trim();
  if (!text) return {};
  const result = {};

  const kmMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:km|公里)/i);
  if (kmMatch) {
    const val = parseFloat(kmMatch[1]);
    if (Number.isFinite(val) && val > 0) result.distanceKm = val;
  }

  const etaMatch = text.match(/(?:預計|約|報)?\s*(\d+)\s*分鐘?(?:抵達|到|內到)/);
  if (etaMatch) {
    const val = parseInt(etaMatch[1], 10);
    if (Number.isFinite(val) && val > 0) result.etaMin = val;
  }

  const minMatches = Array.from(text.matchAll(/(\d+)\s*(?:分鐘|分|min)/gi));
  if (minMatches.length > 0) {
    const firstMin = parseInt(minMatches[0][1], 10);
    if (Number.isFinite(firstMin) && firstMin > 0) {
      if (result.etaMin === undefined && firstMin <= 20 && !kmMatch) {
        result.etaMin = firstMin;
        result.durationMin = firstMin;
      } else {
        result.durationMin = firstMin;
      }
    }
  }

  if (/夜間|深夜|凌晨/.test(text)) result.night = true;
  if (/尖峰|塞車/.test(text)) result.peak = true;
  if (/春節|過年|農曆年/.test(text)) result.springFestival = true;
  if (/百回/.test(text)) result.baiHui = true;

  const pickupLabel = text.match(/(?:上車|起點|出發地?|接客|接送點)\s*[:：]?\s*([^\n\r,，;；→>-]+)/);
  const dropoffLabel = text.match(/(?:下車|終點|目的地?|送達|前往)\s*[:：]?\s*([^\n\r,，;；]+)/);
  if (pickupLabel) {
    const cleaned = cleanAddressToken(pickupLabel[1]);
    if (cleaned) result.pickup = cleaned;
  }
  if (dropoffLabel) {
    const cleaned = cleanAddressToken(dropoffLabel[1]);
    if (cleaned) result.dropoff = cleaned;
  }

  if (!result.pickup || !result.dropoff) {
    const firstLine = text.split(/\r?\n/)[0] || text;
    const arrowMatch = firstLine.match(/^(.+?)\s*(?:->|=>|→|➜|➔|至|到)\s*(.+)$/);
    if (arrowMatch) {
      const fromPart = cleanAddressToken(arrowMatch[1].replace(/^(?:從|由)/, ''));
      const toPart = cleanAddressToken(arrowMatch[2]);
      if (fromPart && !result.pickup) result.pickup = fromPart;
      if (toPart && !result.dropoff) result.dropoff = toPart;
    }
  }

  if (!result.pickup && !result.dropoff) {
    const lines = text
      .split(/\r?\n/)
      .map((l) => cleanAddressToken(l))
      .filter(Boolean);
    if (lines.length >= 2) {
      result.pickup = lines[0];
      result.dropoff = lines[1];
    } else if (lines.length === 1) {
      result.pickup = lines[0];
    }
  }

  return result;
}

export function createDispatchView(container, callbacks = {}) {
  const { onAddManualTrip, onExportCsv } = callbacks;
  let destroyed = false;
  let initialized = false;
  let lastTariffSig = '';
  const timers = new Set();

  const state = {
    allTariffs: [],
    activeTariffId: '',
    trips: [],
    settings: { plateNumber: '', driverName: '' },
    subTab: 'quote', // 'quote' | 'manager'

    // Quote tab state
    pasteText: '',
    pickup: '',
    dropoff: '',
    distanceKmStr: '8.5',
    durationMinStr: '20',
    etaMin: 5,
    quoteTariffId: '',
    surcharges: {
      night: false,
      peak: false,
      springFestival: false,
      baiHui: false,
      extraFee: 0,
      extraFeeNote: '',
    },

    // Manual trip tab state
    manualTariffId: '',
    manualComputedBreakdown: null,
    dailyReportText: '',
  };

  const refs = {};

  function setSafeTimeout(fn, ms) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function getSelectedQuoteTariff() {
    return (
      state.allTariffs.find((t) => t.id === state.quoteTariffId) || state.allTariffs[0] || null
    );
  }

  function getSelectedManualTariff() {
    return (
      state.allTariffs.find((t) => t.id === state.manualTariffId) || state.allTariffs[0] || null
    );
  }

  function syncSubTabsUI() {
    const isQuote = state.subTab === 'quote';
    refs.tabQuote.setAttribute('aria-selected', String(isQuote));
    refs.tabManager.setAttribute('aria-selected', String(!isQuote));

    refs.tabQuote.style.background = isQuote
      ? 'var(--accent-blue-subtle, rgba(43,127,255,0.14))'
      : 'transparent';
    refs.tabQuote.style.color = isQuote
      ? 'var(--accent-blue-soft, #60a5fa)'
      : 'var(--text-secondary, #94a3b8)';
    refs.tabQuote.style.border = isQuote
      ? '1px solid var(--border-blue, rgba(43,127,255,0.42))'
      : '1px solid transparent';

    refs.tabManager.style.background = !isQuote
      ? 'var(--accent-blue-subtle, rgba(43,127,255,0.14))'
      : 'transparent';
    refs.tabManager.style.color = !isQuote
      ? 'var(--accent-blue-soft, #60a5fa)'
      : 'var(--text-secondary, #94a3b8)';
    refs.tabManager.style.border = !isQuote
      ? '1px solid var(--border-blue, rgba(43,127,255,0.42))'
      : '1px solid transparent';

    refs.quotePanel.style.display = isQuote ? 'flex' : 'none';
    refs.managerPanel.style.display = !isQuote ? 'flex' : 'none';
  }

  function syncTariffSelects() {
    const sig = state.allTariffs
      .map((t) => `${t.id}:${t.name}:${t.baseFare}:${t.baseDistanceM}`)
      .join('|');
    if (sig === lastTariffSig) return;
    lastTariffSig = sig;

    if (!state.allTariffs.some((t) => t.id === state.quoteTariffId)) {
      state.quoteTariffId = state.activeTariffId || (state.allTariffs[0] && state.allTariffs[0].id) || '';
    }
    if (!state.allTariffs.some((t) => t.id === state.manualTariffId)) {
      state.manualTariffId = state.activeTariffId || (state.allTariffs[0] && state.allTariffs[0].id) || '';
    }

    refs.quoteTariffSelect.innerHTML = state.allTariffs
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}（起跳 NT$${
            t.baseFare
          } / ${(t.baseDistanceM / 1000).toFixed(2)}km）</option>`
      )
      .join('');
    refs.quoteTariffSelect.value = state.quoteTariffId;

    refs.manualTariffSelect.innerHTML = state.allTariffs
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
      .join('');
    refs.manualTariffSelect.value = state.manualTariffId;
  }

  function syncEtaChipsUI() {
    refs.etaLabel.textContent = `${state.etaMin} 分鐘`;
    refs.etaChips.forEach((btn) => {
      const m = parseInt(btn.dataset.eta, 10);
      btn.className = `btn tabular-nums ${state.etaMin === m ? 'btn-primary' : 'btn-ghost'}`;
    });
  }

  function syncSurchargeButtonsUI(tariff) {
    const s = state.surcharges;
    const baiHuiEnabled = Boolean(tariff && tariff.baiHui && tariff.baiHui.enabled);

    refs.nightBadge.textContent = `+$${tariff ? tariff.nightSurcharge : 0}`;
    refs.btnNight.style.background = s.night
      ? 'var(--accent-blue-subtle, rgba(43,127,255,0.14))'
      : 'var(--bg-surface-elevated, #161d2d)';
    refs.btnNight.style.border = s.night
      ? '1px solid var(--border-blue, rgba(43,127,255,0.42))'
      : '1px solid var(--border-subtle, rgba(148,163,184,0.12))';
    refs.btnNight.style.color = s.night
      ? 'var(--accent-blue-soft, #60a5fa)'
      : 'var(--text-secondary, #94a3b8)';

    refs.peakBadge.textContent = `×${(tariff ? tariff.peakMultiplier : 1).toFixed(2)}`;
    refs.btnPeak.style.background = s.peak
      ? 'var(--color-amber-subtle, rgba(245,158,11,0.15))'
      : 'var(--bg-surface-elevated, #161d2d)';
    refs.btnPeak.style.border = s.peak
      ? '1px solid rgba(245, 158, 11, 0.5)'
      : '1px solid var(--border-subtle, rgba(148,163,184,0.12))';
    refs.btnPeak.style.color = s.peak
      ? 'var(--color-amber, #f59e0b)'
      : 'var(--text-secondary, #94a3b8)';

    refs.springBadge.textContent = `+$${tariff ? tariff.springFestivalSurcharge : 0}`;
    refs.btnSpring.style.background = s.springFestival
      ? 'var(--color-rose-subtle, rgba(239,68,68,0.15))'
      : 'var(--bg-surface-elevated, #161d2d)';
    refs.btnSpring.style.border = s.springFestival
      ? '1px solid rgba(239, 68, 68, 0.5)'
      : '1px solid var(--border-subtle, rgba(148,163,184,0.12))';
    refs.btnSpring.style.color = s.springFestival
      ? '#FCA5A5'
      : 'var(--text-secondary, #94a3b8)';

    refs.btnBaiHui.disabled = !baiHuiEnabled;
    refs.baiHuiBadge.textContent = baiHuiEnabled ? '可啟用' : '此錶未開';
    const bhActive = s.baiHui && baiHuiEnabled;
    refs.btnBaiHui.style.background = bhActive
      ? 'var(--color-emerald-subtle, rgba(16,185,129,0.14))'
      : 'var(--bg-surface-elevated, #161d2d)';
    refs.btnBaiHui.style.border = bhActive
      ? '1px solid rgba(16, 185, 129, 0.5)'
      : '1px solid var(--border-subtle, rgba(148,163,184,0.12))';
    refs.btnBaiHui.style.color = bhActive
      ? 'var(--color-emerald, #10b981)'
      : 'var(--text-secondary, #94a3b8)';
  }

  function updateQuoteCalculations() {
    const tariff = getSelectedQuoteTariff();
    syncSurchargeButtonsUI(tariff);

    const kmNum = parseFloat(state.distanceKmStr);
    const km = Number.isFinite(kmNum) && kmNum >= 0 ? kmNum : 0;
    const minNum = parseFloat(state.durationMinStr);
    const min = Number.isFinite(minNum) && minNum >= 0 ? minNum : 0;

    const estimated = tariff ? estimateRouteFare(tariff, km, min, state.surcharges) : null;

    if (estimated) {
      refs.estimateCard.style.display = 'block';
      refs.estimateMeta.textContent = `${tariff.name} · ${km.toFixed(1)} km / ${min} 分`;
      refs.estimateFinal.textContent = `NT$ ${estimated.finalFare.toLocaleString('zh-TW')}`;

      const rows = [
        `<div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary,#94a3b8);">起跳價</span><span class="tabular-nums">NT$ ${estimated.baseFare}</span></div>`,
        `<div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary,#94a3b8);">續程里程費</span><span class="tabular-nums">NT$ ${estimated.distanceFare}</span></div>`,
        `<div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary,#94a3b8);">延滯估計</span><span class="tabular-nums">NT$ ${estimated.delayFare}</span></div>`,
      ];
      if (estimated.stagedFare > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary,#94a3b8);">長途分段加成</span><span class="tabular-nums">+NT$ ${estimated.stagedFare}</span></div>`
        );
      }
      if (estimated.nightFare > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:var(--accent-blue-soft,#60a5fa);">夜間加成</span><span class="tabular-nums">+NT$ ${estimated.nightFare}</span></div>`
        );
      }
      if (estimated.peakExtra > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:var(--color-amber,#f59e0b);">尖峰加成</span><span class="tabular-nums">+NT$ ${estimated.peakExtra}</span></div>`
        );
      }
      if (estimated.springFestivalFare > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:#FCA5A5;">春節加成</span><span class="tabular-nums">+NT$ ${estimated.springFestivalFare}</span></div>`
        );
      }
      if (estimated.extraFee > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary,#94a3b8);">額外費用</span><span class="tabular-nums">+NT$ ${estimated.extraFee}</span></div>`
        );
      }
      if (estimated.baiHuiRebate > 0) {
        rows.push(
          `<div style="display:flex;justify-content:space-between;"><span style="color:var(--color-emerald,#10b981);">百回折抵</span><span class="tabular-nums" style="color:var(--color-emerald,#10b981);">-NT$ ${estimated.baiHuiRebate}</span></div>`
        );
      }
      refs.estimateBreakdown.innerHTML = rows.join('');
    } else {
      refs.estimateCard.style.display = 'none';
    }

    // Formatted 報分 reply text
    const parts = [`【報分】預計 ${state.etaMin} 分鐘抵達`];
    const plate = ((state.settings && state.settings.plateNumber) || '').trim();
    if (plate) parts.push(`車號 ${plate.toUpperCase()}`);
    if (state.pickup.trim()) parts.push(`上車：${state.pickup.trim()}`);
    if (state.dropoff.trim()) parts.push(`下車：${state.dropoff.trim()}`);
    if (estimated) {
      const tLabel = tariff ? `（${tariff.name}）` : '';
      parts.push(`預估車資約 NT$ ${estimated.finalFare.toLocaleString('zh-TW')}${tLabel}`);
    }
    const quoteText = parts.join('｜');
    refs.quotePreview.textContent = quoteText;

    // Navigation deep links
    const origin = state.pickup.trim();
    const dest = state.dropoff.trim();
    let modeLabel = '請先輸入上車或下車地點';
    let googleUrl = 'https://www.google.com/maps';
    let appleUrl = 'https://maps.apple.com/';
    let hasTarget = false;

    if (origin && dest) {
      modeLabel = '起點 → 終點路線導航';
      googleUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
        origin
      )}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
      appleUrl = `https://maps.apple.com/?saddr=${encodeURIComponent(
        origin
      )}&daddr=${encodeURIComponent(dest)}&dirflg=d`;
      hasTarget = true;
    } else if (origin || dest) {
      const target = origin || dest;
      modeLabel = origin ? '導航前往上車地點' : '導航前往下車地點';
      googleUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        target
      )}&travelmode=driving`;
      appleUrl = `https://maps.apple.com/?daddr=${encodeURIComponent(target)}&dirflg=d`;
      hasTarget = true;
    }

    refs.navModeLabel.textContent = modeLabel;
    refs.linkGoogleMaps.href = googleUrl;
    refs.linkAppleMaps.href = appleUrl;
    refs.linkGoogleMaps.style.opacity = hasTarget ? '1' : '0.65';
    refs.linkAppleMaps.style.opacity = hasTarget ? '1' : '0.65';
  }

  function updateDailyStatsUI() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();

    const todayTrips = state.trips.filter((t) => {
      const td = new Date(t.startedAt);
      return td.getFullYear() === y && td.getMonth() === m && td.getDate() === d;
    });

    const totalRevenue = todayTrips.reduce((sum, t) => sum + ((t.fare && t.fare.finalFare) || 0), 0);
    const totalDistanceKm = todayTrips.reduce((sum, t) => sum + (t.distanceM || 0) / 1000, 0);
    const meterCount = todayTrips.filter((t) => t.source === 'meter').length;
    const manualCount = todayTrips.length - meterCount;
    const avgFare = todayTrips.length > 0 ? Math.round(totalRevenue / todayTrips.length) : 0;

    const dateLabel = `${y}/${String(m + 1).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
    const plate = ((state.settings && state.settings.plateNumber) || '').trim();
    const driver = ((state.settings && state.settings.driverName) || '').trim();
    const headerMeta = [
      plate ? `車號：${plate.toUpperCase()}` : '',
      driver ? `駕駛：${driver}` : '',
    ]
      .filter(Boolean)
      .join('｜');

    const lines = [
      `📊 【藍錶】今日營業日報 (${dateLabel})`,
      '━━━━━━━━━━━━━━',
      ...(headerMeta ? [`🚗 ${headerMeta}`] : []),
      `🧾 總趟次：${todayTrips.length} 趟（跳錶 ${meterCount} / 補單 ${manualCount}）`,
      `💰 今日營收：NT$ ${totalRevenue.toLocaleString('zh-TW')}`,
      `🛣️ 總里程：${totalDistanceKm.toFixed(1)} km｜均單 NT$ ${avgFare.toLocaleString('zh-TW')}`,
    ];

    if (todayTrips.length > 0) {
      lines.push('━━━━━━━━━━━━━━');
      todayTrips
        .slice()
        .sort((a, b) => a.startedAt - b.startedAt)
        .forEach((t, idx) => {
          const routeLabel =
            t.startAddress || t.endAddress
              ? `${t.startAddress || '起點'} → ${t.endAddress || '終點'}`
              : t.tariffName;
          const fareVal = (t.fare && t.fare.finalFare) || 0;
          lines.push(
            `${idx + 1}. ${formatTimeOnly(t.startedAt)} ${routeLabel}｜NT$ ${fareVal.toLocaleString(
              'zh-TW'
            )} (${((t.distanceM || 0) / 1000).toFixed(1)}km)`
          );
        });
    } else {
      lines.push('（今日尚無已儲存的行程紀錄）');
    }

    state.dailyReportText = lines.join('\n');

    refs.totalTripsBadge.textContent = `累計 ${state.trips.length} 筆`;
    refs.kpiRevenue.textContent = `$${totalRevenue.toLocaleString('zh-TW')}`;
    refs.kpiCount.textContent = `${todayTrips.length} 趟`;
    refs.kpiDistance.textContent = `${totalDistanceKm.toFixed(1)} km`;
    refs.btnExportCsvLabel.textContent = `匯出全部行程 CSV（${state.trips.length} 筆 · Excel 無亂碼）`;
    refs.dailyReportPre.textContent = state.dailyReportText;
  }

  function handleSmartParse() {
    const parsed = parseDispatchText(state.pasteText);
    const hits = [];

    if (parsed.pickup) {
      state.pickup = parsed.pickup;
      refs.pickupInput.value = parsed.pickup;
      hits.push(`上車「${parsed.pickup}」`);
    }
    if (parsed.dropoff) {
      state.dropoff = parsed.dropoff;
      refs.dropoffInput.value = parsed.dropoff;
      hits.push(`下車「${parsed.dropoff}」`);
    }
    if (parsed.distanceKm !== undefined) {
      state.distanceKmStr = String(parsed.distanceKm);
      refs.distanceInput.value = state.distanceKmStr;
      hits.push(`${parsed.distanceKm} km`);
    }
    if (parsed.durationMin !== undefined) {
      state.durationMinStr = String(parsed.durationMin);
      refs.durationInput.value = state.durationMinStr;
      hits.push(`行車 ${parsed.durationMin} 分`);
    }
    if (parsed.etaMin !== undefined) {
      state.etaMin = parsed.etaMin;
      syncEtaChipsUI();
      hits.push(`抵達 ${parsed.etaMin} 分`);
    }
    if (parsed.night || parsed.peak || parsed.springFestival || parsed.baiHui) {
      if (parsed.night) state.surcharges.night = true;
      if (parsed.peak) state.surcharges.peak = true;
      if (parsed.springFestival) state.surcharges.springFestival = true;
      if (parsed.baiHui) state.surcharges.baiHui = true;
      hits.push('已套用加成');
    }

    refs.parseSummaryBox.style.display = 'block';
    refs.parseSummaryBox.textContent =
      hits.length > 0
        ? `已解析：${hits.join(' · ')}`
        : '未偵測到起訖點格式，可使用「起點 -> 終點 15分鐘」格式';

    updateQuoteCalculations();
  }

  function mount() {
    const etaButtonsHtml = ETA_QUICK_CHIPS.map(
      (m) =>
        `<button type="button" class="btn tabular-nums ${
          m === state.etaMin ? 'btn-primary' : 'btn-ghost'
        }" data-eta="${m}" style="padding:7px 4px;font-size:12px;">${m}分</button>`
    ).join('');

    container.innerHTML = `
      <div style="padding:6px 14px 24px;display:flex;flex-direction:column;gap:14px;">
        <!-- Sub-Tab Switcher -->
        <div role="tablist" aria-label="報分與行程管家子分頁" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;background:var(--bg-surface,#0f1420);border:1px solid var(--border-subtle,rgba(148,163,184,0.12));border-radius:var(--radius-md,14px);">
          <button type="button" role="tab" data-ref="tabQuote" class="btn" style="padding:9px 10px;font-size:13px;border-radius:var(--radius-sm,10px);">
            ${svgIcon('calculator', 15)}
            <span>報分 &amp; 車資試算</span>
          </button>
          <button type="button" role="tab" data-ref="tabManager" class="btn" style="padding:9px 10px;font-size:13px;border-radius:var(--radius-sm,10px);">
            ${svgIcon('sheet', 15)}
            <span>手動補單 &amp; 匯出</span>
          </button>
        </div>

        <!-- ==================== SUB-TAB 1: 報分 & 車資試算 ==================== -->
        <div data-ref="quotePanel" class="animate-fade-in" style="display:flex;flex-direction:column;gap:14px;">
          <!-- Smart Paste Card -->
          <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:7px;">
                ${svgIcon('wand', 16, 'var(--accent-blue-soft,#60a5fa)')}
                <span style="font-size:14px;font-weight:700;">派單文字快速解析</span>
              </div>
              <button type="button" class="btn btn-ghost" data-ref="btnClearPaste" style="display:none;padding:4px 8px;font-size:11px;">
                ${svgIcon('trash', 12)}
                <span>清空</span>
              </button>
            </div>

            <textarea data-ref="pasteTextarea" rows="2" placeholder="貼上群組派單文字，例：板橋車站 -> 桃園機場 35km 40分鐘 夜間" style="width:100%;padding:9px 11px;font-size:13px;resize:vertical;"></textarea>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <button type="button" class="btn btn-primary" data-ref="btnSmartParse" disabled style="padding:8px 14px;font-size:12px;">
                ${svgIcon('sparkles', 14)}
                <span>智慧解析地點與時間</span>
              </button>
              <button type="button" class="btn btn-ghost" data-ref="btnDemoPaste" style="padding:8px 10px;font-size:11px;">
                填入範例
              </button>
            </div>

            <div data-ref="parseSummaryBox" style="display:none;font-size:12px;color:var(--color-emerald,#10b981);background:var(--color-emerald-subtle,rgba(16,185,129,0.14));border-radius:var(--radius-sm,10px);padding:6px 10px;"></div>
          </div>

          <!-- Route, ETA, Tariff & Surcharges Card -->
          <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:13px;font-weight:700;">起訖地點與行程參數</span>
                <button type="button" class="btn btn-ghost" data-ref="btnSwapAddr" style="padding:4px 9px;font-size:11px;">
                  ${svgIcon('swap', 12)}
                  <span>起訖對調</span>
                </button>
              </div>

              <div style="position:relative;">
                <span style="position:absolute;left:10px;top:11px;pointer-events:none;display:inline-flex;">
                  ${svgIcon('mapPin', 15, 'var(--color-emerald,#10b981)')}
                </span>
                <input type="text" data-ref="pickupInput" placeholder="上車地點（例：板橋車站北二門）" style="width:100%;padding:9px 11px 9px 32px;font-size:13px;" />
              </div>

              <div style="position:relative;">
                <span style="position:absolute;left:10px;top:11px;pointer-events:none;display:inline-flex;">
                  ${svgIcon('mapPin', 15, 'var(--color-rose,#ef4444)')}
                </span>
                <input type="text" data-ref="dropoffInput" placeholder="下車地點（例：桃園機場第二航廈）" style="width:100%;padding:9px 11px 9px 32px;font-size:13px;" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">預估距離 (km)</span>
                <input type="number" data-ref="distanceInput" inputmode="decimal" min="0" step="0.1" class="tabular-nums" value="8.5" style="width:100%;padding:9px 11px;font-size:14px;font-weight:600;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">預估行車時間 (分)</span>
                <input type="number" data-ref="durationInput" inputmode="numeric" min="0" step="1" class="tabular-nums" value="20" style="width:100%;padding:9px 11px;font-size:14px;font-weight:600;" />
              </label>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">預計抵達上車點（報分分鐘）</span>
                <span data-ref="etaLabel" class="tabular-nums" style="font-size:12px;font-weight:700;color:var(--accent-blue-soft,#60a5fa);">5 分鐘</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;">
                ${etaButtonsHtml}
              </div>
            </div>

            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">計費錶種</span>
              <select data-ref="quoteTariffSelect" style="width:100%;padding:10px 11px;font-size:13px;font-weight:600;"></select>
            </label>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">加成與折抵項目</span>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" class="btn" data-ref="btnNight" style="padding:9px 10px;font-size:12px;justify-content:space-between;">
                  <span>夜間加成</span>
                  <span class="tabular-nums" data-ref="nightBadge">+$0</span>
                </button>
                <button type="button" class="btn" data-ref="btnPeak" style="padding:9px 10px;font-size:12px;justify-content:space-between;">
                  <span>尖峰倍率</span>
                  <span class="tabular-nums" data-ref="peakBadge">×1.00</span>
                </button>
                <button type="button" class="btn" data-ref="btnSpring" style="padding:9px 10px;font-size:12px;justify-content:space-between;">
                  <span>春節加成</span>
                  <span class="tabular-nums" data-ref="springBadge">+$0</span>
                </button>
                <button type="button" class="btn" data-ref="btnBaiHui" style="padding:9px 10px;font-size:12px;justify-content:space-between;">
                  <span>百回折抵</span>
                  <span style="font-size:11px;" data-ref="baiHuiBadge">此錶未開</span>
                </button>
              </div>
            </div>

            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">額外加收費用（國道通行費 / 開行李箱 / 等候費）</span>
              <input type="number" data-ref="extraFeeInput" inputmode="numeric" min="0" step="10" class="tabular-nums" placeholder="0" style="width:100%;padding:8px 11px;font-size:13px;" />
            </label>
          </div>

          <!-- Real-Time Fare Estimate Breakdown Card -->
          <div class="card" data-ref="estimateCard" style="padding:16px;background:linear-gradient(160deg,rgba(22,29,45,0.96),rgba(11,16,28,0.98));border-color:var(--border-blue,rgba(43,127,255,0.42));">
            <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:12px;gap:8px;">
              <div>
                <div style="font-size:12px;color:var(--accent-blue-soft,#60a5fa);font-weight:700;">預估應收車資</div>
                <div data-ref="estimateMeta" style="font-size:11px;color:var(--text-secondary,#94a3b8);margin-top:2px;"></div>
              </div>
              <div data-ref="estimateFinal" class="tabular-nums" style="font-size:32px;font-weight:800;color:#FFFFFF;letter-spacing:-0.02em;text-shadow:0 0 22px rgba(43,127,255,0.45);">NT$ 0</div>
            </div>
            <div data-ref="estimateBreakdown" style="display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;padding-top:10px;border-top:1px solid var(--border-subtle,rgba(148,163,184,0.12));font-size:12px;"></div>
          </div>

          <!-- Formatted Dispatch Reply & Nav Links Card -->
          <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:13px;font-weight:700;">報分回覆預覽（LINE 群組專用）</span>
              <button type="button" class="btn btn-ghost" data-ref="btnTransferManual" style="padding:4px 9px;font-size:11px;">
                ${svgIcon('plusCircle', 12)}
                <span>轉手動補單</span>
              </button>
            </div>

            <div data-ref="quotePreview" style="padding:11px 12px;border-radius:var(--radius-sm,10px);background:#070A10;border:1px solid var(--border-default,rgba(148,163,184,0.2));font-size:13px;line-height:1.6;color:var(--text-primary,#f8fafc);word-break:break-word;"></div>

            <button type="button" class="btn btn-primary" data-ref="btnCopyQuote" style="width:100%;padding:12px 14px;font-size:14px;">
              <span data-ref="btnCopyQuoteIcon" style="display:inline-flex;">${svgIcon('copy', 16)}</span>
              <span data-ref="btnCopyQuoteLabel">一鍵複製報分</span>
            </button>

            <div style="padding-top:6px;border-top:1px solid var(--border-subtle,rgba(148,163,184,0.12));">
              <div style="font-size:11px;color:var(--text-secondary,#94a3b8);margin-bottom:8px;display:flex;align-items:center;gap:5px;">
                ${svgIcon('navigation', 12, 'var(--accent-blue-soft,#60a5fa)')}
                <span data-ref="navModeLabel">請先輸入上車或下車地點</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <a data-ref="linkGoogleMaps" href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" style="padding:10px 8px;font-size:12px;text-decoration:none;">
                  ${svgIcon('externalLink', 14, 'var(--color-emerald,#10b981)')}
                  <span>開啟 Google Maps</span>
                </a>
                <a data-ref="linkAppleMaps" href="https://maps.apple.com/" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" style="padding:10px 8px;font-size:12px;text-decoration:none;">
                  ${svgIcon('externalLink', 14, 'var(--accent-blue-soft,#60a5fa)')}
                  <span>開啟 Apple Maps</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== SUB-TAB 2: 行程管家（手動補單 & 匯出） ==================== -->
        <div data-ref="managerPanel" class="animate-fade-in" style="display:none;flex-direction:column;gap:14px;">
          <form class="card" data-ref="manualForm" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;gap:7px;">
              ${svgIcon('plusCircle', 17, 'var(--accent-blue-soft,#60a5fa)')}
              <h3 style="margin:0;font-size:15px;font-weight:700;">手動補登行程</h3>
            </div>

            <div data-ref="manualSuccessBox" class="animate-fade-in" style="display:none;padding:8px 11px;border-radius:var(--radius-sm,10px);background:var(--color-emerald-subtle,rgba(16,185,129,0.14));border:1px solid rgba(16,185,129,0.45);color:var(--color-emerald,#10b981);font-size:12px;font-weight:600;align-items:center;gap:6px;">
              ${svgIcon('check', 14)}
              <span data-ref="manualSuccessText"></span>
            </div>

            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);display:inline-flex;align-items:center;gap:5px;">
                ${svgIcon('calendar', 12)}
                <span>乘車日期與時間</span>
              </span>
              <input type="datetime-local" data-ref="manualDateTimeInput" required style="width:100%;padding:9px 11px;font-size:13px;" />
            </label>

            <label style="display:flex;flex-direction:column;gap:4px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);">計費費率</span>
              <select data-ref="manualTariffSelect" style="width:100%;padding:9px 11px;font-size:13px;font-weight:600;"></select>
            </label>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:12px;color:var(--text-secondary,#94a3b8);display:inline-flex;align-items:center;gap:4px;">
                  ${svgIcon('route', 12)}
                  <span>距離 (km)</span>
                </span>
                <input type="number" data-ref="manualDistanceInput" inputmode="decimal" min="0" step="0.1" class="tabular-nums" value="5.0" style="width:100%;padding:9px 11px;font-size:14px;font-weight:600;" />
              </label>

              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:12px;color:var(--text-secondary,#94a3b8);display:inline-flex;align-items:center;gap:4px;">
                  ${svgIcon('clock', 12)}
                  <span>時間 (分)</span>
                </span>
                <input type="number" data-ref="manualDurationInput" inputmode="numeric" min="0" step="1" class="tabular-nums" value="15" style="width:100%;padding:9px 11px;font-size:14px;font-weight:600;" />
              </label>
            </div>

            <div style="display:flex;flex-direction:column;gap:4px;">
              <span style="font-size:12px;color:var(--text-secondary,#94a3b8);display:inline-flex;align-items:center;gap:4px;">
                ${svgIcon('wallet', 12)}
                <span>實收車資 (NT$)</span>
              </span>
              <div style="display:flex;gap:8px;">
                <input type="number" data-ref="manualFareInput" inputmode="numeric" min="0" step="1" required placeholder="輸入車資或點擊自動試算" class="tabular-nums" style="flex:1;padding:9px 11px;font-size:15px;font-weight:700;color:var(--accent-blue-soft,#60a5fa);" />
                <button type="button" class="btn btn-ghost" data-ref="btnAutoCalcFare" style="padding:0 12px;font-size:12px;white-space:nowrap;">
                  ${svgIcon('calculator', 14, 'var(--accent-blue-soft,#60a5fa)')}
                  <span>自動試算</span>
                </button>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <input type="text" data-ref="manualStartInput" placeholder="上車地點" style="width:100%;padding:9px 11px;font-size:13px;" />
              <input type="text" data-ref="manualEndInput" placeholder="下車地點" style="width:100%;padding:9px 11px;font-size:13px;" />
            </div>

            <input type="text" data-ref="manualNoteInput" placeholder="備註（例：現金 / 刷卡 / LINE Pay / 機場包車）" style="width:100%;padding:9px 11px;font-size:13px;" />

            <button type="submit" class="btn btn-primary" style="width:100%;padding:12px 14px;font-size:14px;">
              ${svgIcon('plusCircle', 16)}
              <span>新增手動行程紀錄</span>
            </button>
          </form>

          <!-- Export & Daily Report Panel -->
          <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:7px;">
                ${svgIcon('fileText', 16, 'var(--color-emerald,#10b981)')}
                <h3 style="margin:0;font-size:15px;font-weight:700;">明細匯出與今日日報</h3>
              </div>
              <span data-ref="totalTripsBadge" class="tabular-nums" style="font-size:12px;color:var(--text-secondary,#94a3b8);">累計 0 筆</span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <div class="card-elevated" style="padding:10px 8px;text-align:center;border-radius:var(--radius-md,14px);">
                <div style="font-size:11px;color:var(--text-secondary,#94a3b8);">今日營收</div>
                <div data-ref="kpiRevenue" class="tabular-nums" style="font-size:16px;font-weight:800;color:var(--color-emerald,#10b981);margin-top:2px;">$0</div>
              </div>
              <div class="card-elevated" style="padding:10px 8px;text-align:center;border-radius:var(--radius-md,14px);">
                <div style="font-size:11px;color:var(--text-secondary,#94a3b8);">今日趟次</div>
                <div data-ref="kpiCount" class="tabular-nums" style="font-size:16px;font-weight:800;color:var(--text-primary,#f8fafc);margin-top:2px;">0 趟</div>
              </div>
              <div class="card-elevated" style="padding:10px 8px;text-align:center;border-radius:var(--radius-md,14px);">
                <div style="font-size:11px;color:var(--text-secondary,#94a3b8);">今日里程</div>
                <div data-ref="kpiDistance" class="tabular-nums" style="font-size:16px;font-weight:800;color:var(--accent-blue-soft,#60a5fa);margin-top:2px;">0.0 km</div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr;gap:9px;">
              <button type="button" class="btn btn-emerald" data-ref="btnExportCsv" style="width:100%;padding:12px 14px;font-size:14px;">
                ${svgIcon('sheet', 16)}
                <span data-ref="btnExportCsvLabel">匯出全部行程 CSV（0 筆 · Excel 無亂碼）</span>
              </button>

              <button type="button" class="btn btn-ghost" data-ref="btnCopyDailyReport" style="width:100%;padding:11px 14px;font-size:13px;">
                <span data-ref="btnCopyDailyIcon" style="display:inline-flex;">${svgIcon('copy', 15)}</span>
                <span data-ref="btnCopyDailyLabel">複製今日收入日報（LINE 格式）</span>
              </button>
            </div>

            <pre data-ref="dailyReportPre" style="margin:0;padding:10px 12px;border-radius:var(--radius-sm,10px);background:#070A10;border:1px solid var(--border-subtle,rgba(148,163,184,0.12));font-size:12px;line-height:1.55;color:var(--text-secondary,#94a3b8);white-space:pre-wrap;word-break:break-word;font-family:inherit;max-height:200px;overflow-y:auto;"></pre>
          </div>
        </div>
      </div>
    `;

    const q = (name) => container.querySelector(`[data-ref="${name}"]`);
    refs.tabQuote = q('tabQuote');
    refs.tabManager = q('tabManager');
    refs.quotePanel = q('quotePanel');
    refs.managerPanel = q('managerPanel');
    refs.btnClearPaste = q('btnClearPaste');
    refs.pasteTextarea = q('pasteTextarea');
    refs.btnSmartParse = q('btnSmartParse');
    refs.btnDemoPaste = q('btnDemoPaste');
    refs.parseSummaryBox = q('parseSummaryBox');
    refs.btnSwapAddr = q('btnSwapAddr');
    refs.pickupInput = q('pickupInput');
    refs.dropoffInput = q('dropoffInput');
    refs.distanceInput = q('distanceInput');
    refs.durationInput = q('durationInput');
    refs.etaLabel = q('etaLabel');
    refs.etaChips = Array.from(container.querySelectorAll('[data-eta]'));
    refs.quoteTariffSelect = q('quoteTariffSelect');
    refs.btnNight = q('btnNight');
    refs.nightBadge = q('nightBadge');
    refs.btnPeak = q('btnPeak');
    refs.peakBadge = q('peakBadge');
    refs.btnSpring = q('btnSpring');
    refs.springBadge = q('springBadge');
    refs.btnBaiHui = q('btnBaiHui');
    refs.baiHuiBadge = q('baiHuiBadge');
    refs.extraFeeInput = q('extraFeeInput');
    refs.estimateCard = q('estimateCard');
    refs.estimateMeta = q('estimateMeta');
    refs.estimateFinal = q('estimateFinal');
    refs.estimateBreakdown = q('estimateBreakdown');
    refs.btnTransferManual = q('btnTransferManual');
    refs.quotePreview = q('quotePreview');
    refs.btnCopyQuote = q('btnCopyQuote');
    refs.btnCopyQuoteIcon = q('btnCopyQuoteIcon');
    refs.btnCopyQuoteLabel = q('btnCopyQuoteLabel');
    refs.navModeLabel = q('navModeLabel');
    refs.linkGoogleMaps = q('linkGoogleMaps');
    refs.linkAppleMaps = q('linkAppleMaps');

    refs.manualForm = q('manualForm');
    refs.manualSuccessBox = q('manualSuccessBox');
    refs.manualSuccessText = q('manualSuccessText');
    refs.manualDateTimeInput = q('manualDateTimeInput');
    refs.manualTariffSelect = q('manualTariffSelect');
    refs.manualDistanceInput = q('manualDistanceInput');
    refs.manualDurationInput = q('manualDurationInput');
    refs.manualFareInput = q('manualFareInput');
    refs.btnAutoCalcFare = q('btnAutoCalcFare');
    refs.manualStartInput = q('manualStartInput');
    refs.manualEndInput = q('manualEndInput');
    refs.manualNoteInput = q('manualNoteInput');
    refs.totalTripsBadge = q('totalTripsBadge');
    refs.kpiRevenue = q('kpiRevenue');
    refs.kpiCount = q('kpiCount');
    refs.kpiDistance = q('kpiDistance');
    refs.btnExportCsv = q('btnExportCsv');
    refs.btnExportCsvLabel = q('btnExportCsvLabel');
    refs.btnCopyDailyReport = q('btnCopyDailyReport');
    refs.btnCopyDailyIcon = q('btnCopyDailyIcon');
    refs.btnCopyDailyLabel = q('btnCopyDailyLabel');
    refs.dailyReportPre = q('dailyReportPre');

    refs.manualDateTimeInput.value = toDateTimeLocalValue(new Date());

    // Event bindings: Sub-tabs
    refs.tabQuote.addEventListener('click', () => {
      state.subTab = 'quote';
      syncSubTabsUI();
    });
    refs.tabManager.addEventListener('click', () => {
      state.subTab = 'manager';
      syncSubTabsUI();
    });

    // Event bindings: Quote tab
    refs.pasteTextarea.addEventListener('input', (e) => {
      state.pasteText = e.target.value;
      const hasVal = Boolean(state.pasteText.trim());
      refs.btnSmartParse.disabled = !hasVal;
      refs.btnClearPaste.style.display = state.pasteText ? 'inline-flex' : 'none';
    });

    refs.btnClearPaste.addEventListener('click', () => {
      state.pasteText = '';
      refs.pasteTextarea.value = '';
      refs.btnSmartParse.disabled = true;
      refs.btnClearPaste.style.display = 'none';
      refs.parseSummaryBox.style.display = 'none';
    });

    refs.btnSmartParse.addEventListener('click', handleSmartParse);

    refs.btnDemoPaste.addEventListener('click', () => {
      const demo = '板橋車站 -> 桃園機場 34km 38分鐘';
      state.pasteText = demo;
      refs.pasteTextarea.value = demo;
      refs.btnSmartParse.disabled = false;
      refs.btnClearPaste.style.display = 'inline-flex';
      handleSmartParse();
    });

    refs.btnSwapAddr.addEventListener('click', () => {
      const prevPickup = state.pickup;
      state.pickup = state.dropoff;
      state.dropoff = prevPickup;
      refs.pickupInput.value = state.pickup;
      refs.dropoffInput.value = state.dropoff;
      updateQuoteCalculations();
    });

    refs.pickupInput.addEventListener('input', (e) => {
      state.pickup = e.target.value;
      updateQuoteCalculations();
    });

    refs.dropoffInput.addEventListener('input', (e) => {
      state.dropoff = e.target.value;
      updateQuoteCalculations();
    });

    refs.distanceInput.addEventListener('input', (e) => {
      state.distanceKmStr = e.target.value;
      updateQuoteCalculations();
    });

    refs.durationInput.addEventListener('input', (e) => {
      state.durationMinStr = e.target.value;
      updateQuoteCalculations();
    });

    refs.etaChips.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.etaMin = parseInt(btn.dataset.eta, 10) || 5;
        syncEtaChipsUI();
        updateQuoteCalculations();
      });
    });

    refs.quoteTariffSelect.addEventListener('change', (e) => {
      state.quoteTariffId = e.target.value;
      updateQuoteCalculations();
    });

    refs.btnNight.addEventListener('click', () => {
      state.surcharges.night = !state.surcharges.night;
      updateQuoteCalculations();
    });
    refs.btnPeak.addEventListener('click', () => {
      state.surcharges.peak = !state.surcharges.peak;
      updateQuoteCalculations();
    });
    refs.btnSpring.addEventListener('click', () => {
      state.surcharges.springFestival = !state.surcharges.springFestival;
      updateQuoteCalculations();
    });
    refs.btnBaiHui.addEventListener('click', () => {
      state.surcharges.baiHui = !state.surcharges.baiHui;
      updateQuoteCalculations();
    });

    refs.extraFeeInput.addEventListener('input', (e) => {
      state.surcharges.extraFee = Math.max(0, parseInt(e.target.value, 10) || 0);
      updateQuoteCalculations();
    });

    refs.btnCopyQuote.addEventListener('click', async () => {
      const ok = await copyTextToClipboard(refs.quotePreview.textContent || '');
      if (ok && !destroyed) {
        refs.btnCopyQuote.className = 'btn btn-emerald';
        refs.btnCopyQuoteIcon.innerHTML = svgIcon('check', 16);
        refs.btnCopyQuoteLabel.textContent = '已複製報分內容！可直接貼上 LINE';
        setSafeTimeout(() => {
          refs.btnCopyQuote.className = 'btn btn-primary';
          refs.btnCopyQuoteIcon.innerHTML = svgIcon('copy', 16);
          refs.btnCopyQuoteLabel.textContent = '一鍵複製報分';
        }, 2000);
      }
    });

    refs.btnTransferManual.addEventListener('click', () => {
      const tariff = getSelectedQuoteTariff();
      const km = Math.max(0, parseFloat(state.distanceKmStr) || 0);
      const min = Math.max(0, parseFloat(state.durationMinStr) || 0);
      state.manualTariffId = state.quoteTariffId;
      refs.manualTariffSelect.value = state.manualTariffId;
      refs.manualDistanceInput.value = state.distanceKmStr;
      refs.manualDurationInput.value = state.durationMinStr;
      refs.manualStartInput.value = state.pickup;
      refs.manualEndInput.value = state.dropoff;
      if (tariff) {
        const est = estimateRouteFare(tariff, km, min, state.surcharges);
        refs.manualFareInput.value = String(est.finalFare);
        state.manualComputedBreakdown = est;
      }
      refs.manualDateTimeInput.value = toDateTimeLocalValue(new Date());
      state.subTab = 'manager';
      syncSubTabsUI();
    });

    // Event bindings: Manual trip tab
    refs.manualTariffSelect.addEventListener('change', (e) => {
      state.manualTariffId = e.target.value;
      state.manualComputedBreakdown = null;
    });
    refs.manualDistanceInput.addEventListener('input', () => {
      state.manualComputedBreakdown = null;
    });
    refs.manualDurationInput.addEventListener('input', () => {
      state.manualComputedBreakdown = null;
    });

    refs.btnAutoCalcFare.addEventListener('click', () => {
      const tariff = getSelectedManualTariff();
      if (!tariff) return;
      const km = Math.max(0, parseFloat(refs.manualDistanceInput.value) || 0);
      const min = Math.max(0, parseFloat(refs.manualDurationInput.value) || 0);
      const breakdown = estimateRouteFare(tariff, km, min);
      refs.manualFareInput.value = String(breakdown.finalFare);
      state.manualComputedBreakdown = breakdown;
    });

    refs.manualForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const tariff = getSelectedManualTariff();
      if (!tariff) return;

      const km = Math.max(0, parseFloat(refs.manualDistanceInput.value) || 0);
      const min = Math.max(0, parseFloat(refs.manualDurationInput.value) || 0);
      const parsedFare = parseFloat(refs.manualFareInput.value);

      let fare;
      if (
        state.manualComputedBreakdown &&
        Number.isFinite(parsedFare) &&
        Math.round(parsedFare) === state.manualComputedBreakdown.finalFare
      ) {
        fare = state.manualComputedBreakdown;
      } else {
        const estimated = estimateRouteFare(tariff, km, min);
        const targetFare =
          Number.isFinite(parsedFare) && parsedFare >= 0
            ? Math.round(parsedFare)
            : estimated.finalFare;
        if (targetFare === estimated.finalFare) {
          fare = estimated;
        } else {
          fare = {
            baseFare: targetFare,
            distanceFare: 0,
            delayFare: 0,
            stagedFare: 0,
            nightFare: 0,
            peakExtra: 0,
            springFestivalFare: 0,
            extraFee: 0,
            baiHuiRebate: 0,
            subtotal: targetFare,
            finalFare: targetFare,
          };
        }
      }

      const startTs = refs.manualDateTimeInput.value
        ? new Date(refs.manualDateTimeInput.value).getTime()
        : Date.now();
      const safeStartTs = Number.isFinite(startTs) ? startTs : Date.now();
      const elapsedSec = Math.round(min * 60);
      const endTs = safeStartTs + elapsedSec * 1000;
      const plate = ((state.settings && state.settings.plateNumber) || '').trim();

      const record = {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        source: 'manual',
        startedAt: safeStartTs,
        endedAt: endTs,
        tariffId: tariff.id,
        tariffName: tariff.name,
        category: tariff.category,
        distanceM: Math.round(km * 1000),
        elapsedSec,
        waitingSec: 0,
        fare,
        surcharges: {
          night: false,
          peak: false,
          springFestival: false,
          baiHui: false,
          extraFee: 0,
          extraFeeNote: '',
        },
        startAddress: refs.manualStartInput.value.trim() || '手動補單起點',
        endAddress: refs.manualEndInput.value.trim() || '手動補單終點',
        route: [],
        note: refs.manualNoteInput.value.trim(),
        plateNumber: plate || undefined,
      };

      if (typeof onAddManualTrip === 'function') {
        onAddManualTrip(record);
      }

      refs.manualStartInput.value = '';
      refs.manualEndInput.value = '';
      refs.manualNoteInput.value = '';
      refs.manualFareInput.value = '';
      refs.manualDateTimeInput.value = toDateTimeLocalValue(new Date());
      state.manualComputedBreakdown = null;

      refs.manualSuccessText.textContent = `已補登行程：NT$ ${record.fare.finalFare.toLocaleString(
        'zh-TW'
      )}`;
      refs.manualSuccessBox.style.display = 'flex';
      setSafeTimeout(() => {
        refs.manualSuccessBox.style.display = 'none';
      }, 2600);
    });

    refs.btnExportCsv.addEventListener('click', () => {
      if (typeof onExportCsv === 'function') {
        onExportCsv();
      } else {
        exportTripsToCsv(state.trips);
      }
    });

    refs.btnCopyDailyReport.addEventListener('click', async () => {
      const ok = await copyTextToClipboard(state.dailyReportText);
      if (ok && !destroyed) {
        refs.btnCopyDailyReport.className = 'btn btn-primary';
        refs.btnCopyDailyIcon.innerHTML = svgIcon('check', 15);
        refs.btnCopyDailyLabel.textContent = '已複製今日收入日報！可直接貼上 LINE';
        setSafeTimeout(() => {
          refs.btnCopyDailyReport.className = 'btn btn-ghost';
          refs.btnCopyDailyIcon.innerHTML = svgIcon('copy', 15);
          refs.btnCopyDailyLabel.textContent = '複製今日收入日報（LINE 格式）';
        }, 2200);
      }
    });

    initialized = true;
    syncSubTabsUI();
    syncEtaChipsUI();
  }

  function render({ allTariffs = [], activeTariffId = '', trips = [], settings = {} } = {}) {
    if (destroyed) return;
    state.allTariffs = Array.isArray(allTariffs) ? allTariffs : [];
    state.activeTariffId = activeTariffId || (state.allTariffs[0] && state.allTariffs[0].id) || '';
    state.trips = Array.isArray(trips) ? trips : [];
    state.settings = settings || {};

    if (!initialized) {
      state.quoteTariffId = state.activeTariffId;
      state.manualTariffId = state.activeTariffId;
      mount();
    }

    syncTariffSelects();
    updateQuoteCalculations();
    updateDailyStatsUI();
  }

  function destroy() {
    destroyed = true;
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    container.innerHTML = '';
  }

  return { render, destroy };
}

export default createDispatchView;
