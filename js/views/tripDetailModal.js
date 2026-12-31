// Pure ES Module — Trip Detail Modal (Route Replay, Full Breakdown, Receipt Copy, Edit & Delete)
import { createLiveMap } from './mapWidget.js';

const ICONS = {
  close: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  mapPin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  nav: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  clock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  save: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatFullDateRange(startedAt, endedAt) {
  const s = new Date(startedAt || Date.now());
  const e = new Date(endedAt || startedAt || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  const datePart = `${s.getFullYear()}/${pad(s.getMonth() + 1)}/${pad(s.getDate())}`;
  return `${datePart} ${pad(s.getHours())}:${pad(s.getMinutes())} - ${pad(e.getHours())}:${pad(e.getMinutes())}`;
}

function formatClockDuration(sec) {
  const total = Math.max(0, Math.round(sec || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatNT(val) {
  return `NT$ ${Math.round(val || 0).toLocaleString('zh-TW')}`;
}

function buildReceiptText(trip, startAddress, endAddress, note) {
  const f = trip.fare || {};
  const lines = [
    '【藍錶 Pro 乘車收據明細】',
    `時間：${formatFullDateRange(trip.startedAt, trip.endedAt)}`,
    `錶種：${trip.tariffName || '標準費率'}（${trip.source === 'meter' ? '跳錶計費' : '手動記單'}）`,
  ];

  if (trip.plateNumber && trip.plateNumber.trim()) {
    lines.push(`車號：${trip.plateNumber.trim()}`);
  }
  if (startAddress.trim()) {
    lines.push(`上車：${startAddress.trim()}`);
  }
  if (endAddress.trim()) {
    lines.push(`下車：${endAddress.trim()}`);
  }

  lines.push(
    `里程：${((trip.distanceM || 0) / 1000).toFixed(2)} km｜時長：${formatClockDuration(trip.elapsedSec)}（延滯 ${formatClockDuration(trip.waitingSec)}）`,
    '--------------------',
    `起跳價：${formatNT(f.baseFare)}`,
    `里程費：${formatNT(f.distanceFare)}`,
    `延滯費：${formatNT(f.delayFare)}`
  );

  if ((f.stagedFare || 0) > 0) lines.push(`階段加成：+${formatNT(f.stagedFare)}`);
  if ((f.nightFare || 0) > 0) lines.push(`夜間加成：+${formatNT(f.nightFare)}`);
  if ((f.peakExtra || 0) > 0) lines.push(`尖峰加成：+${formatNT(f.peakExtra)}`);
  if ((f.springFestivalFare || 0) > 0) {
    lines.push(`春節加成：+${formatNT(f.springFestivalFare)}`);
  }
  if ((f.extraFee || 0) > 0) {
    const extraLabel = trip.surcharges?.extraFeeNote?.trim()
      ? `額外費用（${trip.surcharges.extraFeeNote.trim()}）`
      : '額外費用';
    lines.push(`${extraLabel}：+${formatNT(f.extraFee)}`);
  }
  if ((f.baiHuiRebate || 0) > 0) lines.push(`百回折抵：-${formatNT(f.baiHuiRebate)}`);

  lines.push('--------------------', `實收總額：${formatNT(f.finalFare)}`);

  if (note.trim()) {
    lines.push(`備註：${note.trim()}`);
  }
  return lines.join('\n');
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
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

export function createTripDetailModal(container, { onClose, onDelete, onUpdate } = {}) {
  let currentTrip = null;
  let liveMap = null;
  let toastTimer = 0;
  let confirmDelete = false;
  let destroyed = false;

  const host = document.createElement('div');
  container.appendChild(host);

  function cleanupMap() {
    if (liveMap) {
      liveMap.destroy();
      liveMap = null;
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && currentTrip) {
      closeModal(true);
    }
  }

  function showModalToast(msg) {
    const toastEl = host.querySelector('[data-modal-toast]');
    if (!toastEl) return;
    toastEl.innerHTML = `${ICONS.check}<span>${esc(msg)}</span>`;
    toastEl.style.display = 'inline-flex';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      if (toastEl) toastEl.style.display = 'none';
    }, 2200);
  }

  function closeModal(notify = true) {
    cleanupMap();
    window.clearTimeout(toastTimer);
    window.removeEventListener('keydown', onKeyDown);
    currentTrip = null;
    confirmDelete = false;
    host.innerHTML = '';
    if (notify && typeof onClose === 'function') {
      onClose();
    }
  }

  function open(trip) {
    if (destroyed) return;
    if (!trip) {
      closeModal(false);
      return;
    }

    cleanupMap();
    window.clearTimeout(toastTimer);
    currentTrip = trip;
    confirmDelete = false;
    window.addEventListener('keydown', onKeyDown);

    const f = trip.fare || {};
    const extraNote = trip.surcharges?.extraFeeNote?.trim();
    const breakdownRows = [
      { label: '起跳價', value: f.baseFare || 0, accent: 'normal' },
      { label: '里程費', value: f.distanceFare || 0, accent: 'normal' },
      { label: '延滯費', value: f.delayFare || 0, accent: 'normal' },
      {
        label: '夜間加成',
        value: f.nightFare || 0,
        prefix: '+',
        accent: (f.nightFare || 0) > 0 ? 'blue' : 'normal',
      },
      {
        label: '尖峰加成',
        value: f.peakExtra || 0,
        prefix: '+',
        accent: (f.peakExtra || 0) > 0 ? 'amber' : 'normal',
      },
      {
        label: '春節加成',
        value: f.springFestivalFare || 0,
        prefix: '+',
        accent: (f.springFestivalFare || 0) > 0 ? 'amber' : 'normal',
      },
      {
        label: '階段加成',
        value: f.stagedFare || 0,
        prefix: '+',
        accent: (f.stagedFare || 0) > 0 ? 'blue' : 'normal',
      },
      {
        label: extraNote ? `額外費用（${extraNote}）` : '額外費用',
        value: f.extraFee || 0,
        prefix: '+',
        accent: (f.extraFee || 0) > 0 ? 'amber' : 'normal',
      },
      {
        label: '百回折抵',
        value: f.baiHuiRebate || 0,
        prefix: '-',
        accent: (f.baiHuiRebate || 0) > 0 ? 'emerald' : 'normal',
      },
    ];

    const breakdownHtml = breakdownRows
      .map((row) => {
        const isZero = Math.round(row.value) === 0;
        const color = isZero
          ? '#475569'
          : row.accent === 'emerald'
            ? '#34d399'
            : row.accent === 'amber'
              ? '#fbbf24'
              : row.accent === 'blue'
                ? '#60a5fa'
                : '#e2e8f0';
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:13px;">
            <span style="color:${isZero ? '#64748b' : '#cbd5e1'};">${esc(row.label)}</span>
            <span class="tabular-nums" style="font-weight:${isZero ? 500 : 600};color:${color};">
              ${!isZero && row.prefix ? `${row.prefix} ` : ''}${formatNT(row.value)}
            </span>
          </div>
        `;
      })
      .join('');

    const hasRoute = Array.isArray(trip.route) && trip.route.length >= 1;

    host.innerHTML = `
      <div data-modal-backdrop role="dialog" aria-modal="true" aria-label="行程明細" style="
        position:fixed;inset:0;z-index:1000;
        background:rgba(4,7,13,0.78);
        backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
        display:flex;align-items:flex-end;justify-content:center;
      ">
        <div class="animate-fade-in" style="
          width:100%;max-width:480px;max-height:92dvh;
          background:var(--bg-obsidian,#070a10);
          border-top-left-radius:24px;border-top-right-radius:24px;
          border-top:1px solid rgba(59,130,246,0.28);
          box-shadow:0 -12px 40px rgba(0,0,0,0.75);
          display:flex;flex-direction:column;overflow:hidden;position:relative;
        ">
          <!-- Header -->
          <div style="
            padding:14px 16px;border-bottom:1px solid rgba(148,163,184,0.12);
            display:flex;align-items:center;justify-content:space-between;gap:10px;
            background:rgba(15,20,32,0.94);flex-shrink:0;
          ">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h2 style="margin:0;font-size:17px;font-weight:800;color:#f8fafc;">行程明細</h2>
                <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(43,127,255,0.16);color:#93c5fd;border:1px solid rgba(43,127,255,0.3);">
                  ${esc(trip.tariffName || '標準費率')}
                </span>
              </div>
              <div class="tabular-nums" style="font-size:11px;color:#94a3b8;margin-top:3px;">
                ${esc(formatFullDateRange(trip.startedAt, trip.endedAt))}${trip.plateNumber ? ` · ${esc(trip.plateNumber)}` : ''}
              </div>
            </div>

            <button type="button" data-close-btn aria-label="關閉視窗" style="
              width:34px;height:34px;border-radius:10px;
              border:1px solid rgba(148,163,184,0.2);
              background:var(--bg-surface-elevated,#161d2d);color:#cbd5e1;
              display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;
            ">${ICONS.close}</button>
          </div>

          <!-- Body -->
          <div style="
            flex:1;overflow-y:auto;
            padding:14px 16px calc(24px + env(safe-area-inset-bottom, 0px));
            display:flex;flex-direction:column;gap:14px;
          ">
            ${
              hasRoute
                ? `<div data-replay-map style="flex-shrink:0;min-height:220px;height:220px;border-radius:16px;overflow:hidden;border:1px solid rgba(59,130,246,0.28);box-shadow:0 6px 20px rgba(0,0,0,0.45);"></div>`
                : `<div style="flex-shrink:0;padding:12px 14px;border-radius:14px;background:var(--bg-surface,#0f1420);border:1px dashed rgba(148,163,184,0.22);display:flex;align-items:center;gap:8px;font-size:12px;color:#64748b;">
                    ${ICONS.mapPin}
                    <span>此筆為手動補單或未記錄 GPS 軌跡點</span>
                  </div>`
            }

            <!-- Quick Telemetry Strip -->
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <div class="card" style="padding:10px;text-align:center;">
                <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">行駛距離</div>
                <div class="tabular-nums" style="font-size:15px;font-weight:700;color:#60a5fa;display:inline-flex;align-items:center;gap:3px;">
                  ${ICONS.nav}${((trip.distanceM || 0) / 1000).toFixed(2)} km
                </div>
              </div>
              <div class="card" style="padding:10px;text-align:center;">
                <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">總計時長</div>
                <div class="tabular-nums" style="font-size:15px;font-weight:700;color:#f8fafc;display:inline-flex;align-items:center;gap:3px;">
                  ${ICONS.clock}${formatClockDuration(trip.elapsedSec)}
                </div>
              </div>
              <div class="card" style="padding:10px;text-align:center;">
                <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">延滯等待</div>
                <div class="tabular-nums" style="font-size:15px;font-weight:700;color:#fbbf24;">
                  ${formatClockDuration(trip.waitingSec)}
                </div>
              </div>
            </div>

            <!-- Itemized Fare Breakdown -->
            <div class="card" style="padding:14px 15px;">
              <div style="font-size:13px;font-weight:700;color:#f8fafc;margin-bottom:10px;">車資收據明細</div>
              <div style="display:flex;flex-direction:column;gap:7px;">
                ${breakdownHtml}
                <div style="margin:6px 0 2px;border-top:1px solid rgba(148,163,184,0.18);padding-top:10px;display:flex;align-items:baseline;justify-content:space-between;">
                  <span style="font-size:14px;font-weight:700;color:#f8fafc;">實收總額</span>
                  <span class="tabular-nums" style="font-size:24px;font-weight:800;color:#60a5fa;text-shadow:0 0 18px rgba(43,127,255,0.45);">
                    ${formatNT(f.finalFare)}
                  </span>
                </div>
              </div>
            </div>

            <!-- Editable Start/End Address & Note -->
            <div class="card" style="padding:14px 15px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:13px;font-weight:700;color:#f8fafc;">地點與備註</span>
                <button type="button" data-save-btn class="btn btn-primary" style="padding:5px 11px;font-size:12px;border-radius:9px;">
                  ${ICONS.save}<span>儲存修改</span>
                </button>
              </div>
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:11px;color:#94a3b8;">上車地點</span>
                <input type="text" data-input-start value="${esc(trip.startAddress || '')}" placeholder="輸入上車地址或地標（例：台北車站東三門）" style="padding:9px 11px;font-size:13px;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:11px;color:#94a3b8;">下車地點</span>
                <input type="text" data-input-end value="${esc(trip.endAddress || '')}" placeholder="輸入下車地址或地標（例：桃園機場第一航廈）" style="padding:9px 11px;font-size:13px;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;">
                <span style="font-size:11px;color:#94a3b8;">備註</span>
                <textarea rows="2" data-input-note placeholder="乘客資訊、付款方式、過路費說明等..." style="padding:9px 11px;font-size:13px;resize:vertical;">${esc(trip.note || '')}</textarea>
              </label>
            </div>

            <!-- Copy Receipt & Delete -->
            <div style="display:flex;flex-direction:column;gap:10px;">
              <button type="button" data-copy-btn class="btn btn-primary" style="width:100%;padding:13px 16px;font-size:14px;border-radius:14px;">
                ${ICONS.copy}<span>複製收據明細</span>
              </button>

              <div data-delete-slot>
                <button type="button" data-delete-init class="btn btn-ghost" style="
                  width:100%;padding:11px 16px;font-size:13px;border-radius:14px;
                  color:#f87171;border-color:rgba(239,68,68,0.28);background:rgba(239,68,68,0.08);
                ">
                  ${ICONS.trash}<span>刪除此筆行程</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Top Toast -->
          <div data-modal-toast class="animate-fade-in" style="
            position:absolute;left:50%;top:64px;transform:translateX(-50%);z-index:1100;
            display:none;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;
            background:rgba(16,185,129,0.95);color:#052e16;font-size:12px;font-weight:700;
            box-shadow:0 8px 24px rgba(0,0,0,0.5);white-space:nowrap;
          "></div>
        </div>
      </div>
    `;

    // Mount route replay LiveMap
    if (hasRoute) {
      const mapSlot = host.querySelector('[data-replay-map]');
      if (mapSlot) {
        liveMap = createLiveMap(mapSlot, {
          route: trip.route,
          currentPoint: null,
          height: 220,
          interactive: true,
          showStartEndMarkers: true,
        });
      }
    }

    // Bind events
    const backdrop = host.querySelector('[data-modal-backdrop]');
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(true);
    });
    host.querySelector('[data-close-btn]')?.addEventListener('click', () => closeModal(true));

    const startInput = host.querySelector('[data-input-start]');
    const endInput = host.querySelector('[data-input-end]');
    const noteInput = host.querySelector('[data-input-note]');

    host.querySelector('[data-save-btn]')?.addEventListener('click', () => {
      if (!currentTrip) return;
      const updated = {
        ...currentTrip,
        startAddress: (startInput?.value || '').trim(),
        endAddress: (endInput?.value || '').trim(),
        note: (noteInput?.value || '').trim(),
      };
      currentTrip = updated;
      if (typeof onUpdate === 'function') onUpdate(updated);
      showModalToast('已儲存地點與備註');
    });

    host.querySelector('[data-copy-btn]')?.addEventListener('click', async () => {
      if (!currentTrip) return;
      const text = buildReceiptText(
        currentTrip,
        startInput?.value || '',
        endInput?.value || '',
        noteInput?.value || ''
      );
      const ok = await copyToClipboard(text);
      showModalToast(ok ? '已複製收據明細到剪貼簿' : '複製失敗，請手動選取');
    });

    function renderDeleteSlot() {
      const slot = host.querySelector('[data-delete-slot]');
      if (!slot) return;
      if (!confirmDelete) {
        slot.innerHTML = `
          <button type="button" data-delete-init class="btn btn-ghost" style="
            width:100%;padding:11px 16px;font-size:13px;border-radius:14px;
            color:#f87171;border-color:rgba(239,68,68,0.28);background:rgba(239,68,68,0.08);
          ">${ICONS.trash}<span>刪除此筆行程</span></button>
        `;
        slot.querySelector('[data-delete-init]')?.addEventListener('click', () => {
          confirmDelete = true;
          renderDeleteSlot();
        });
      } else {
        slot.innerHTML = `
          <div style="padding:11px 12px;border-radius:14px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.42);display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span style="font-size:13px;font-weight:600;color:#fecaca;">確定永久刪除此行程？</span>
            <div style="display:flex;gap:6px;">
              <button type="button" data-delete-cancel class="btn btn-ghost" style="padding:6px 12px;font-size:12px;border-radius:9px;">取消</button>
              <button type="button" data-delete-confirm class="btn btn-rose" style="padding:6px 12px;font-size:12px;border-radius:9px;">確認刪除</button>
            </div>
          </div>
        `;
        slot.querySelector('[data-delete-cancel]')?.addEventListener('click', () => {
          confirmDelete = false;
          renderDeleteSlot();
        });
        slot.querySelector('[data-delete-confirm]')?.addEventListener('click', () => {
          const delId = currentTrip?.id;
          closeModal(true);
          if (delId && typeof onDelete === 'function') onDelete(delId);
        });
      }
    }
    renderDeleteSlot();
  }

  return {
    open,
    close() {
      closeModal(false);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      closeModal(false);
      if (host.parentNode) {
        host.parentNode.removeChild(host);
      }
    },
  };
}
