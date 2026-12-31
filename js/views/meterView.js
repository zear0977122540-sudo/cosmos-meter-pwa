import { escapeHtml, formatDuration } from '../storage.js';
import { createPipMiniMap } from './mapWidget.js';

const SVG_ICONS = {
  chevronDown:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  radio:
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
  sun:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  map:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>',
  route:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>',
  gauge:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>',
  clock:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  moon:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  zap:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  sparkles:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
  tag:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>',
  plus:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  play:
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
  pause:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg>',
  square:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/></svg>',
  save:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  copy:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  check:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  reset:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  x:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
};

const QUICK_EXTRA_PRESETS = [
  { amount: 10, label: '+10 開後車廂', note: '開後車廂' },
  { amount: 20, label: '+20 寵物/大件', note: '寵物/大件' },
  { amount: 50, label: '+50 過路費', note: '過路費' },
  { amount: 100, label: '+100 待機/包車', note: '待機/包車' },
];

function getCategoryLabel(category) {
  if (category === 'designated_driver') return '代駕';
  if (category === 'custom') return '自訂錶';
  return '計程車';
}

function getBillingModeLabel(mode) {
  if (mode === 'distance') return '純里程';
  if (mode === 'time') return '純計時';
  return '里程+延滯';
}

function styleChip(el, active, activeColor) {
  el.style.background = active ? `${activeColor}24` : 'rgba(22, 29, 45, 0.9)';
  el.style.borderColor = active ? `${activeColor}88` : 'rgba(148, 163, 184, 0.18)';
  el.style.color = active ? activeColor : '#94A3B8';
}

/**
 * Creates the main Cosmos Meter (藍錶) view.
 * Builds DOM once and patches incrementally on every render() tick so PIP map,
 * modals, inputs, and buttons never flicker or lose focus.
 */
export function createMeterView(container, callbacks = {}) {
  let latestCtx = null;
  let simSpeed = 3;
  let prevStatus = null;
  let tripSaved = false;
  let copyTimer = null;
  let pipInstance = null;

  container.innerHTML = `
    <div class="animate-fade-in" style="display:flex;flex-direction:column;gap:12px;padding:12px 14px 20px;color:#F1F5F9;">
      <!-- Top Bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <button type="button" data-ref="tariffBtn" aria-label="切換費率錶" style="display:inline-flex;align-items:center;gap:6px;max-width:54%;padding:7px 11px;border-radius:999px;background:#111827;border:1px solid rgba(59,130,246,0.35);color:#F8FAFC;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,0.28);">
          <span style="width:7px;height:7px;border-radius:999px;background:#2B7FFF;box-shadow:0 0 8px #2B7FFF;flex-shrink:0;"></span>
          <span data-ref="tariffName" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">北北基計程車</span>
          <span data-ref="tariffChevron" style="display:inline-flex;color:#94A3B8;flex-shrink:0;">${SVG_ICONS.chevronDown}</span>
        </button>

        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <div data-ref="gpsBadge" style="display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid rgba(148,163,184,0.2);background:rgba(148,163,184,0.1);color:#94A3B8;">
            ${SVG_ICONS.radio}
            <span data-ref="gpsLabel" class="tabular-nums">GPS 待命</span>
          </div>

          <div data-ref="wakeLockPill" title="螢幕恆亮" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;background:rgba(148,163,184,0.1);border:1px solid rgba(148,163,184,0.18);color:#64748B;">
            ${SVG_ICONS.sun}
          </div>

          <button type="button" data-ref="pipToggleBtn" aria-label="切換子母小地圖" title="切換子母小地圖" style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:999px;background:rgba(15,20,32,0.9);border:1px solid rgba(148,163,184,0.2);color:#94A3B8;cursor:pointer;">
            ${SVG_ICONS.map}
          </button>
        </div>
      </div>

      <!-- Hero Fare Display Card -->
      <section data-ref="heroCard" style="position:relative;overflow:hidden;border-radius:22px;padding:18px 18px 16px;background:radial-gradient(120% 90% at 50% 0%, rgba(43,127,255,0.2) 0%, rgba(15,20,32,0.98) 58%, #0B101B 100%);border:1px solid rgba(59,130,246,0.22);box-shadow:0 8px 26px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.04);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">
          <span data-ref="statusPill" style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(148,163,184,0.12);border:1px solid rgba(148,163,184,0.22);color:#94A3B8;font-size:12px;font-weight:700;letter-spacing:0.02em;">
            <span data-ref="statusDot" style="width:7px;height:7px;border-radius:999px;background:#64748B;"></span>
            <span data-ref="statusText">待機中</span>
          </span>
          <span data-ref="heroMeta" style="font-size:11px;color:#94A3B8;font-weight:500;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">計程車 · 里程+延滯</span>
        </div>

        <div style="display:flex;align-items:baseline;justify-content:center;gap:8px;padding:10px 0 14px;">
          <span style="font-size:20px;font-weight:700;color:#60A5FA;letter-spacing:0.04em;">NT$</span>
          <span data-ref="fareAmount" class="tabular-nums" style="font-size:68px;line-height:1;font-weight:800;letter-spacing:-0.03em;color:#FFFFFF;text-shadow:0 0 28px rgba(43,127,255,0.5), 0 2px 10px rgba(0,0,0,0.6);">85</span>
        </div>

        <div data-ref="breakdownGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.14);">
          <div style="text-align:center;">
            <div style="font-size:10px;color:#64748B;margin-bottom:2px;">起跳</div>
            <div data-ref="bdBase" class="tabular-nums" style="font-size:13px;font-weight:700;color:#CBD5E1;">$85</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:10px;color:#64748B;margin-bottom:2px;">里程</div>
            <div data-ref="bdDistance" class="tabular-nums" style="font-size:13px;font-weight:700;color:#64748B;">+$0</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:10px;color:#64748B;margin-bottom:2px;">延滯</div>
            <div data-ref="bdDelay" class="tabular-nums" style="font-size:13px;font-weight:700;color:#64748B;">+$0</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:10px;color:#64748B;margin-bottom:2px;">加成</div>
            <div data-ref="bdSurcharge" class="tabular-nums" style="font-size:13px;font-weight:700;color:#64748B;">+$0</div>
          </div>
          <div data-ref="bdBaiHuiWrap" style="text-align:center;display:none;">
            <div style="font-size:10px;color:#64748B;margin-bottom:2px;">百回</div>
            <div data-ref="bdBaiHui" class="tabular-nums" style="font-size:13px;font-weight:700;color:#34D399;">-$0</div>
          </div>
        </div>
      </section>

      <!-- 3-Column Live Telemetry Cards -->
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <div style="background:#0F1420;border-radius:16px;padding:11px 10px;border:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          <div style="display:flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#94A3B8;margin-bottom:6px;">
            <span style="color:#60A5FA;display:inline-flex;">${SVG_ICONS.route}</span>
            <span>行駛里程</span>
          </div>
          <div data-ref="distVal" class="tabular-nums" style="font-size:21px;font-weight:800;color:#F8FAFC;line-height:1.1;">0.00</div>
          <div style="font-size:10px;color:#64748B;margin-top:4px;font-weight:500;">公里 (km)</div>
        </div>

        <div data-ref="speedCard" style="background:#0F1420;border-radius:16px;padding:11px 10px;border:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          <div style="display:flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#94A3B8;margin-bottom:6px;">
            <span data-ref="speedIcon" style="color:#34D399;display:inline-flex;">${SVG_ICONS.gauge}</span>
            <span>即時車速</span>
          </div>
          <div data-ref="speedVal" class="tabular-nums" style="font-size:21px;font-weight:800;color:#F8FAFC;line-height:1.1;">0</div>
          <div data-ref="speedSub" style="font-size:10px;color:#64748B;margin-top:4px;font-weight:500;">km/h</div>
        </div>

        <div style="background:#0F1420;border-radius:16px;padding:11px 10px;border:1px solid rgba(148,163,184,0.14);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          <div style="display:flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#94A3B8;margin-bottom:6px;">
            <span style="color:#A78BFA;display:inline-flex;">${SVG_ICONS.clock}</span>
            <span>計時 / 延滯</span>
          </div>
          <div data-ref="elapsedVal" class="tabular-nums" style="font-size:21px;font-weight:800;color:#F8FAFC;line-height:1.1;">00:00</div>
          <div data-ref="waitingVal" class="tabular-nums" style="font-size:10px;color:#64748B;margin-top:4px;font-weight:500;">延滯 00:00</div>
        </div>
      </div>

      <!-- PIP Mini-Map Slot (Persistent mount — never wiped on timer ticks) -->
      <div data-ref="pipSlot" style="width:100%;display:none;"></div>

      <!-- Quick Surcharge Toggle Chips -->
      <div style="background:#0F1420;border-radius:16px;padding:11px 12px;border:1px solid rgba(148,163,184,0.14);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:6px;">
          <span style="font-size:12px;font-weight:600;color:#94A3B8;">快速加成與費用</span>
          <span data-ref="extraSummary" style="font-size:11px;color:#60A5FA;font-weight:600;display:none;"></span>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:7px;">
          <button type="button" data-ref="chipNight" style="display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid rgba(148,163,184,0.18);background:rgba(22,29,45,0.9);color:#94A3B8;">
            ${SVG_ICONS.moon}
            <span data-ref="chipNightLabel">夜間 +$20</span>
          </button>

          <button type="button" data-ref="chipPeak" style="display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid rgba(148,163,184,0.18);background:rgba(22,29,45,0.9);color:#94A3B8;">
            ${SVG_ICONS.zap}
            <span data-ref="chipPeakLabel">尖峰 ×1.0</span>
          </button>

          <button type="button" data-ref="chipSpring" style="display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid rgba(148,163,184,0.18);background:rgba(22,29,45,0.9);color:#94A3B8;">
            ${SVG_ICONS.sparkles}
            <span data-ref="chipSpringLabel">春節 +$30</span>
          </button>

          <button type="button" data-ref="chipBaiHui" style="display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid rgba(148,163,184,0.18);background:rgba(22,29,45,0.9);color:#94A3B8;">
            ${SVG_ICONS.tag}
            <span data-ref="chipBaiHuiLabel">百回機制</span>
          </button>

          <button type="button" data-ref="chipExtra" style="display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid rgba(148,163,184,0.2);background:rgba(22,29,45,0.9);color:#CBD5E1;">
            ${SVG_ICONS.plus}
            <span data-ref="chipExtraLabel">加收費用</span>
          </button>
        </div>
      </div>

      <!-- Primary Action Panels (toggled via display, never destroyed) -->
      <div style="display:flex;flex-direction:column;gap:10px;">
        <!-- IDLE -->
        <div data-ref="panelIdle" style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" data-ref="startBtn" style="width:100%;min-height:56px;border-radius:18px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;font-size:18px;font-weight:800;letter-spacing:0.04em;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;box-shadow:0 8px 24px rgba(43,127,255,0.38);">
            ${SVG_ICONS.play}
            <span>開始跳錶</span>
          </button>

          <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:16px;background:#0F1420;border:1px solid rgba(59,130,246,0.2);">
            <button type="button" data-ref="startSimBtn" style="flex:1;min-height:40px;border-radius:12px;border:1px solid rgba(59,130,246,0.38);background:rgba(43,127,255,0.14);color:#93C5FD;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;">
              ${SVG_ICONS.radio}
              <span data-ref="simBtnLabel">模擬試跑 (3x)</span>
            </button>
            <div style="display:inline-flex;background:#070A10;padding:3px;border-radius:10px;border:1px solid rgba(148,163,184,0.14);">
              <button type="button" data-sim-speed="1" class="tabular-nums" style="padding:6px 10px;border-radius:8px;border:none;font-size:12px;font-weight:700;cursor:pointer;background:transparent;color:#94A3B8;">1x</button>
              <button type="button" data-sim-speed="3" class="tabular-nums" style="padding:6px 10px;border-radius:8px;border:none;font-size:12px;font-weight:700;cursor:pointer;background:#2B7FFF;color:#FFFFFF;">3x</button>
              <button type="button" data-sim-speed="5" class="tabular-nums" style="padding:6px 10px;border-radius:8px;border:none;font-size:12px;font-weight:700;cursor:pointer;background:transparent;color:#94A3B8;">5x</button>
            </div>
          </div>
        </div>

        <!-- RUNNING -->
        <div data-ref="panelRunning" style="display:none;flex-direction:column;gap:10px;">
          <div data-ref="simBanner" style="display:none;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:12px;background:rgba(43,127,255,0.12);border:1px solid rgba(59,130,246,0.3);font-size:12px;color:#93C5FD;">
            <span>台北模擬路線行駛中（含紅燈停等防飄移測試）</span>
            <button type="button" data-ref="stopSimBtn" style="padding:4px 10px;border-radius:8px;border:1px solid rgba(59,130,246,0.4);background:rgba(15,20,32,0.85);color:#E2E8F0;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;">停止模擬</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" data-ref="pauseBtn" style="min-height:56px;border-radius:18px;border:1px solid rgba(245,158,11,0.45);background:rgba(245,158,11,0.16);color:#FCD34D;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;">
              ${SVG_ICONS.pause}
              <span>暫停</span>
            </button>
            <button type="button" data-ref="finishBtnRunning" style="min-height:56px;border-radius:18px;border:none;background:linear-gradient(135deg,#EF4444 0%,#B91C1C 100%);color:#FFFFFF;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 8px 20px rgba(239,68,68,0.3);">
              ${SVG_ICONS.square}
              <span>結束結算</span>
            </button>
          </div>
        </div>

        <!-- PAUSED -->
        <div data-ref="panelPaused" style="display:none;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" data-ref="resumeBtn" style="min-height:56px;border-radius:18px;border:none;background:linear-gradient(135deg,#10B981 0%,#059669 100%);color:#FFFFFF;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 8px 20px rgba(16,185,129,0.28);">
            ${SVG_ICONS.play}
            <span>繼續跳錶</span>
          </button>
          <button type="button" data-ref="finishBtnPaused" style="min-height:56px;border-radius:18px;border:none;background:linear-gradient(135deg,#EF4444 0%,#B91C1C 100%);color:#FFFFFF;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 8px 20px rgba(239,68,68,0.3);">
            ${SVG_ICONS.square}
            <span>結束結算</span>
          </button>
        </div>

        <!-- FINISHED -->
        <div data-ref="panelFinished" style="display:none;flex-direction:column;gap:10px;background:#0F1420;border-radius:18px;padding:12px;border:1px solid rgba(16,185,129,0.3);">
          <input type="text" data-ref="tripNoteInput" placeholder="行程備註（選填，例如：台北車站 → 101 / 現金收款）" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.2);color:#F8FAFC;font-size:14px;outline:none;" />

          <button type="button" data-ref="saveTripBtn" style="width:100%;min-height:52px;border-radius:14px;border:none;background:linear-gradient(135deg,#10B981 0%,#059669 100%);color:#FFFFFF;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 6px 18px rgba(16,185,129,0.3);">
            ${SVG_ICONS.save}
            <span data-ref="saveTripLabel">儲存行程紀錄</span>
          </button>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" data-ref="copyReceiptBtn" style="min-height:44px;border-radius:12px;border:1px solid rgba(59,130,246,0.35);background:rgba(43,127,255,0.14);color:#93C5FD;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;">
              ${SVG_ICONS.copy}
              <span data-ref="copyReceiptLabel">複製收據明細</span>
            </button>
            <button type="button" data-ref="resetBtn" style="min-height:44px;border-radius:12px;border:1px solid rgba(148,163,184,0.24);background:#161D2D;color:#E2E8F0;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;">
              ${SVG_ICONS.reset}
              <span>重新計費</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Quick Tariff Selector Modal -->
      <div data-ref="tariffModal" style="display:none;position:fixed;inset:0;z-index:1000;background:rgba(4,7,13,0.78);backdrop-filter:blur(6px);align-items:flex-end;justify-content:center;padding:12px;">
        <div data-ref="tariffSheet" style="width:100%;max-width:456px;background:#0F1420;border-radius:22px;padding:18px;border:1px solid rgba(59,130,246,0.3);box-shadow:0 18px 48px rgba(0,0,0,0.65);margin-bottom:env(safe-area-inset-bottom, 8px);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <h3 style="margin:0;font-size:16px;font-weight:700;color:#F8FAFC;">快速切換費率錶</h3>
            <button type="button" data-ref="closeTariffModalBtn" aria-label="關閉" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);background:rgba(15,20,32,0.9);color:#94A3B8;cursor:pointer;">${SVG_ICONS.x}</button>
          </div>
          <div data-ref="tariffList" style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto;"></div>
        </div>
      </div>

      <!-- Extra Fee Modal -->
      <div data-ref="extraModal" style="display:none;position:fixed;inset:0;z-index:1000;background:rgba(4,7,13,0.78);backdrop-filter:blur(6px);align-items:flex-end;justify-content:center;padding:12px;">
        <div data-ref="extraSheet" style="width:100%;max-width:456px;background:#0F1420;border-radius:22px;padding:18px;border:1px solid rgba(59,130,246,0.3);box-shadow:0 18px 48px rgba(0,0,0,0.65);margin-bottom:env(safe-area-inset-bottom, 8px);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <h3 style="margin:0;font-size:16px;font-weight:700;color:#F8FAFC;">加收費用 (NT$)</h3>
            <button type="button" data-ref="closeExtraModalBtn" aria-label="關閉" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);background:rgba(15,20,32,0.9);color:#94A3B8;cursor:pointer;">${SVG_ICONS.x}</button>
          </div>

          <div data-ref="extraPresetsGrid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px;">
            ${QUICK_EXTRA_PRESETS.map(
              (item) => `
              <button type="button" data-extra-add="${item.amount}" data-extra-note="${escapeHtml(item.note)}" style="padding:10px;border-radius:12px;border:1px solid rgba(59,130,246,0.3);background:rgba(43,127,255,0.12);color:#93C5FD;font-size:13px;font-weight:700;cursor:pointer;">
                ${escapeHtml(item.label)}
              </button>`
            ).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="display:block;font-size:12px;color:#94A3B8;margin-bottom:4px;">加收總金額 (NT$)</label>
              <input type="number" data-ref="extraAmountInput" min="0" step="5" inputmode="numeric" placeholder="0" class="tabular-nums" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.22);color:#FFFFFF;font-size:18px;font-weight:700;outline:none;" />
            </div>
            <div>
              <label style="display:block;font-size:12px;color:#94A3B8;margin-bottom:4px;">項目說明（選填）</label>
              <input type="text" data-ref="extraNoteInput" placeholder="例：過路費、開後車廂、夜間叫車費" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.22);color:#F8FAFC;font-size:14px;outline:none;" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px;margin-top:4px;">
              <button type="button" data-ref="clearExtraBtn" style="min-height:46px;border-radius:12px;border:1px solid rgba(239,68,68,0.35);background:rgba(239,68,68,0.12);color:#FCA5A5;font-size:14px;font-weight:700;cursor:pointer;">清除歸零</button>
              <button type="button" data-ref="applyExtraBtn" style="min-height:46px;border-radius:12px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;font-size:15px;font-weight:700;cursor:pointer;">套用加收費用</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Cache all DOM refs once
  const refs = {};
  container.querySelectorAll('[data-ref]').forEach((el) => {
    refs[el.getAttribute('data-ref')] = el;
  });
  const simSpeedBtns = Array.from(container.querySelectorAll('[data-sim-speed]'));

  function updateSimSpeedUI() {
    refs.simBtnLabel.textContent = `模擬試跑 (${simSpeed}x)`;
    simSpeedBtns.forEach((btn) => {
      const spd = Number(btn.getAttribute('data-sim-speed'));
      const active = spd === simSpeed;
      btn.style.background = active ? '#2B7FFF' : 'transparent';
      btn.style.color = active ? '#FFFFFF' : '#94A3B8';
    });
  }

  function openTariffModal() {
    if (!latestCtx || latestCtx.state.status !== 'idle') return;
    const { allTariffs, activeTariff } = latestCtx;
    refs.tariffList.innerHTML = allTariffs
      .map((t) => {
        const selected = t.id === activeTariff.id;
        return `
          <button type="button" data-select-tariff="${escapeHtml(t.id)}" style="display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;padding:12px 14px;border-radius:14px;background:${
            selected ? 'rgba(43,127,255,0.16)' : '#161D2D'
          };border:1px solid ${
            selected ? 'rgba(59,130,246,0.55)' : 'rgba(148,163,184,0.14)'
          };color:#F8FAFC;cursor:pointer;">
            <div>
              <div style="font-size:14px;font-weight:700;">${escapeHtml(t.name)}</div>
              <div style="font-size:12px;color:#94A3B8;margin-top:2px;">起跳 NT$${t.baseFare} · ${escapeHtml(t.region)}</div>
            </div>
            ${
              selected
                ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:#60A5FA;">${SVG_ICONS.check}使用中</span>`
                : ''
            }
          </button>
        `;
      })
      .join('');
    refs.tariffModal.style.display = 'flex';
  }

  function closeTariffModal() {
    refs.tariffModal.style.display = 'none';
  }

  function openExtraModal() {
    if (!latestCtx) return;
    const { extraFee, extraFeeNote } = latestCtx.state.surcharges;
    refs.extraAmountInput.value = extraFee > 0 ? String(extraFee) : '';
    refs.extraNoteInput.value = extraFeeNote || '';
    refs.extraModal.style.display = 'flex';
  }

  function closeExtraModal() {
    refs.extraModal.style.display = 'none';
  }

  async function copyReceiptToClipboard() {
    if (!latestCtx) return;
    const { state, activeTariff, settings } = latestCtx;
    const nowStr = new Date(state.endedAt ?? Date.now()).toLocaleString('zh-TW', {
      hour12: false,
    });
    const distFare = state.fare.distanceFare + state.fare.stagedFare;
    const noteText = refs.tripNoteInput.value.trim();
    const lines = [
      '【藍錶 Pro · 行程收據明細】',
      `時間：${nowStr}`,
      settings.plateNumber ? `車號：${settings.plateNumber}` : null,
      settings.driverName ? `駕駛：${settings.driverName}` : null,
      `費率：${activeTariff.name}`,
      `里程：${(state.distanceM / 1000).toFixed(2)} km`,
      `時間：${formatDuration(state.elapsedSec)}（延滯 ${formatDuration(state.waitingSec)}）`,
      '--------------------',
      `起跳車資：NT$ ${state.fare.baseFare}`,
      distFare > 0 ? `續程里程：NT$ ${distFare}` : null,
      state.fare.delayFare > 0 ? `延滯計時：NT$ ${state.fare.delayFare}` : null,
      state.fare.nightFare > 0 ? `夜間加成：NT$ ${state.fare.nightFare}` : null,
      state.fare.peakExtra > 0 ? `尖峰加成：NT$ ${state.fare.peakExtra}` : null,
      state.fare.springFestivalFare > 0 ? `春節加成：NT$ ${state.fare.springFestivalFare}` : null,
      state.fare.extraFee > 0
        ? `加收費用：NT$ ${state.fare.extraFee}${state.surcharges.extraFeeNote ? ` (${state.surcharges.extraFeeNote})` : ''}`
        : null,
      state.fare.baiHuiRebate > 0 ? `百回折抵：-NT$ ${state.fare.baiHuiRebate}` : null,
      '--------------------',
      `應收總計：NT$ ${state.fare.finalFare}`,
      noteText ? `備註：${noteText}` : null,
    ].filter(Boolean);

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    refs.copyReceiptLabel.textContent = '已複製收據';
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      refs.copyReceiptLabel.textContent = '複製收據明細';
    }, 2200);
  }

  // Wire persistent event listeners ONCE
  refs.tariffBtn.addEventListener('click', openTariffModal);
  refs.closeTariffModalBtn.addEventListener('click', closeTariffModal);
  refs.tariffModal.addEventListener('click', (e) => {
    if (e.target === refs.tariffModal) closeTariffModal();
  });
  refs.tariffList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-tariff]');
    if (!btn) return;
    const id = btn.getAttribute('data-select-tariff');
    callbacks.onSelectTariff?.(id);
    closeTariffModal();
  });

  refs.pipToggleBtn.addEventListener('click', () => callbacks.onTogglePipMap?.());

  refs.chipNight.addEventListener('click', () => callbacks.onToggleSurcharge?.('night'));
  refs.chipPeak.addEventListener('click', () => callbacks.onToggleSurcharge?.('peak'));
  refs.chipSpring.addEventListener('click', () => callbacks.onToggleSurcharge?.('springFestival'));
  refs.chipBaiHui.addEventListener('click', () => callbacks.onToggleSurcharge?.('baiHui'));
  refs.chipExtra.addEventListener('click', openExtraModal);

  refs.closeExtraModalBtn.addEventListener('click', closeExtraModal);
  refs.extraModal.addEventListener('click', (e) => {
    if (e.target === refs.extraModal) closeExtraModal();
  });
  refs.extraPresetsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-extra-add]');
    if (!btn) return;
    const delta = Number(btn.getAttribute('data-extra-add')) || 0;
    const note = btn.getAttribute('data-extra-note') || '';
    const curr = Math.max(0, Math.round(Number(refs.extraAmountInput.value) || 0));
    refs.extraAmountInput.value = String(curr + delta);
    if (!refs.extraNoteInput.value.trim()) {
      refs.extraNoteInput.value = note;
    }
  });
  refs.clearExtraBtn.addEventListener('click', () => {
    refs.extraAmountInput.value = '0';
    refs.extraNoteInput.value = '';
    callbacks.onSetExtraFee?.(0, '');
    closeExtraModal();
  });
  refs.applyExtraBtn.addEventListener('click', () => {
    const parsed = Math.max(0, Math.round(Number(refs.extraAmountInput.value) || 0));
    callbacks.onSetExtraFee?.(parsed, refs.extraNoteInput.value.trim());
    closeExtraModal();
  });

  refs.startBtn.addEventListener('click', () => callbacks.onStart?.());
  refs.startSimBtn.addEventListener('click', () => callbacks.onStartSim?.(simSpeed));
  simSpeedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      simSpeed = Number(btn.getAttribute('data-sim-speed')) || 3;
      updateSimSpeedUI();
    });
  });

  refs.stopSimBtn.addEventListener('click', () => callbacks.onStopSim?.());
  refs.pauseBtn.addEventListener('click', () => callbacks.onPause?.());
  refs.resumeBtn.addEventListener('click', () => callbacks.onResume?.());
  refs.finishBtnRunning.addEventListener('click', () => callbacks.onFinish?.());
  refs.finishBtnPaused.addEventListener('click', () => callbacks.onFinish?.());

  refs.saveTripBtn.addEventListener('click', () => {
    if (tripSaved) return;
    tripSaved = true;
    refs.saveTripBtn.disabled = true;
    refs.saveTripBtn.style.background = 'rgba(16,185,129,0.2)';
    refs.saveTripBtn.style.color = '#34D399';
    refs.saveTripBtn.style.boxShadow = 'none';
    refs.saveTripLabel.textContent = '已儲存至行程紀錄';
    refs.tripNoteInput.disabled = true;
    callbacks.onSaveTrip?.(refs.tripNoteInput.value.trim());
  });
  refs.copyReceiptBtn.addEventListener('click', copyReceiptToClipboard);
  refs.resetBtn.addEventListener('click', () => callbacks.onReset?.());

  updateSimSpeedUI();

  function render(ctx) {
    if (!ctx) return;
    latestCtx = ctx;
    const { state, activeTariff, settings } = ctx;

    const isIdle = state.status === 'idle';
    const isRunning = state.status === 'running';
    const isPaused = state.status === 'paused';
    const isFinished = state.status === 'finished';

    // Reset finished-panel state when returning to idle
    if (isIdle && prevStatus !== 'idle') {
      tripSaved = false;
      refs.tripNoteInput.value = '';
      refs.tripNoteInput.disabled = false;
      refs.saveTripBtn.disabled = false;
      refs.saveTripBtn.style.background = 'linear-gradient(135deg,#10B981 0%,#059669 100%)';
      refs.saveTripBtn.style.color = '#FFFFFF';
      refs.saveTripBtn.style.boxShadow = '0 6px 18px rgba(16,185,129,0.3)';
      refs.saveTripLabel.textContent = '儲存行程紀錄';
      refs.copyReceiptLabel.textContent = '複製收據明細';
    }
    prevStatus = state.status;

    // 1. Top bar
    refs.tariffName.textContent = activeTariff.name;
    refs.tariffBtn.disabled = !isIdle;
    refs.tariffBtn.style.cursor = isIdle ? 'pointer' : 'default';
    refs.tariffBtn.style.opacity = isIdle ? '1' : '0.88';
    refs.tariffChevron.style.display = isIdle ? 'inline-flex' : 'none';

    // GPS badge
    if (state.gpsSignal === 'simulating' || state.isSimulating) {
      refs.gpsLabel.textContent = '模擬中';
      refs.gpsBadge.style.color = '#60A5FA';
      refs.gpsBadge.style.background = 'rgba(43,127,255,0.16)';
      refs.gpsBadge.style.borderColor = 'rgba(59,130,246,0.35)';
    } else if (state.gpsSignal === 'good') {
      refs.gpsLabel.textContent =
        state.gpsAccuracyM !== null ? `GPS ±${Math.round(state.gpsAccuracyM)}m` : 'GPS 良好';
      refs.gpsBadge.style.color = '#34D399';
      refs.gpsBadge.style.background = 'rgba(16,185,129,0.14)';
      refs.gpsBadge.style.borderColor = 'rgba(16,185,129,0.32)';
    } else if (state.gpsSignal === 'weak') {
      refs.gpsLabel.textContent =
        state.gpsAccuracyM !== null ? `弱訊號 ±${Math.round(state.gpsAccuracyM)}m` : 'GPS 訊號弱';
      refs.gpsBadge.style.color = '#FBBF24';
      refs.gpsBadge.style.background = 'rgba(245,158,11,0.14)';
      refs.gpsBadge.style.borderColor = 'rgba(245,158,11,0.32)';
    } else {
      refs.gpsLabel.textContent = isIdle ? 'GPS 待命' : '定位搜尋中';
      refs.gpsBadge.style.color = '#94A3B8';
      refs.gpsBadge.style.background = 'rgba(148,163,184,0.1)';
      refs.gpsBadge.style.borderColor = 'rgba(148,163,184,0.2)';
    }

    // Wake Lock indicator
    refs.wakeLockPill.style.display = settings.wakeLockEnabled ? 'inline-flex' : 'none';
    refs.wakeLockPill.style.background = isRunning
      ? 'rgba(245,158,11,0.16)'
      : 'rgba(148,163,184,0.1)';
    refs.wakeLockPill.style.borderColor = isRunning
      ? 'rgba(245,158,11,0.38)'
      : 'rgba(148,163,184,0.18)';
    refs.wakeLockPill.style.color = isRunning ? '#FBBF24' : '#64748B';

    // PIP button state
    refs.pipToggleBtn.style.background = settings.showPipMap
      ? 'rgba(43,127,255,0.22)'
      : 'rgba(15,20,32,0.9)';
    refs.pipToggleBtn.style.borderColor = settings.showPipMap
      ? 'rgba(59,130,246,0.55)'
      : 'rgba(148,163,184,0.2)';
    refs.pipToggleBtn.style.color = settings.showPipMap ? '#60A5FA' : '#94A3B8';

    // 2. Hero Card
    refs.heroCard.style.borderColor = isRunning
      ? 'rgba(59,130,246,0.48)'
      : isPaused
        ? 'rgba(245,158,11,0.42)'
        : isFinished
          ? 'rgba(16,185,129,0.42)'
          : 'rgba(59,130,246,0.22)';
    refs.heroCard.style.boxShadow = isRunning
      ? '0 10px 34px rgba(43,127,255,0.22), inset 0 1px 0 rgba(255,255,255,0.06)'
      : '0 8px 26px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.04)';

    if (isRunning) {
      refs.statusText.textContent = '計費中';
      refs.statusPill.style.color = '#34D399';
      refs.statusPill.style.background = 'rgba(16,185,129,0.16)';
      refs.statusPill.style.borderColor = 'rgba(16,185,129,0.38)';
      refs.statusDot.style.background = '#10B981';
      refs.statusDot.style.boxShadow = '0 0 8px #10B981';
    } else if (isPaused) {
      refs.statusText.textContent = '暫停中';
      refs.statusPill.style.color = '#FBBF24';
      refs.statusPill.style.background = 'rgba(245,158,11,0.16)';
      refs.statusPill.style.borderColor = 'rgba(245,158,11,0.38)';
      refs.statusDot.style.background = '#F59E0B';
      refs.statusDot.style.boxShadow = 'none';
    } else if (isFinished) {
      refs.statusText.textContent = '已結算';
      refs.statusPill.style.color = '#60A5FA';
      refs.statusPill.style.background = 'rgba(43,127,255,0.18)';
      refs.statusPill.style.borderColor = 'rgba(59,130,246,0.42)';
      refs.statusDot.style.background = '#3B82F6';
      refs.statusDot.style.boxShadow = 'none';
    } else {
      refs.statusText.textContent = '待機中';
      refs.statusPill.style.color = '#94A3B8';
      refs.statusPill.style.background = 'rgba(148,163,184,0.12)';
      refs.statusPill.style.borderColor = 'rgba(148,163,184,0.22)';
      refs.statusDot.style.background = '#64748B';
      refs.statusDot.style.boxShadow = 'none';
    }

    const plateSuffix = settings.plateNumber ? ` · ${settings.plateNumber}` : '';
    refs.heroMeta.textContent = `${getCategoryLabel(activeTariff.category)} · ${getBillingModeLabel(activeTariff.billingMode)}${plateSuffix}`;

    const displayFare =
      isIdle && state.fare.finalFare === 0 ? activeTariff.baseFare : state.fare.finalFare;
    refs.fareAmount.textContent = displayFare.toLocaleString('en-US');

    const distanceTotalFare = state.fare.distanceFare + state.fare.stagedFare;
    const surchargeTotal =
      state.fare.nightFare +
      state.fare.peakExtra +
      state.fare.springFestivalFare +
      state.fare.extraFee;
    const showBaiHuiCol = state.fare.baiHuiRebate > 0 || activeTariff.baiHui.enabled;

    refs.breakdownGrid.style.gridTemplateColumns = showBaiHuiCol
      ? 'repeat(5, 1fr)'
      : 'repeat(4, 1fr)';
    refs.bdBase.textContent = `$${isIdle ? activeTariff.baseFare : state.fare.baseFare}`;
    refs.bdDistance.textContent = `+$${distanceTotalFare}`;
    refs.bdDistance.style.color = distanceTotalFare > 0 ? '#60A5FA' : '#64748B';
    refs.bdDelay.textContent = `+$${state.fare.delayFare}`;
    refs.bdDelay.style.color = state.fare.delayFare > 0 ? '#FBBF24' : '#64748B';
    refs.bdSurcharge.textContent = `+$${surchargeTotal}`;
    refs.bdSurcharge.style.color = surchargeTotal > 0 ? '#A78BFA' : '#64748B';
    refs.bdBaiHuiWrap.style.display = showBaiHuiCol ? 'block' : 'none';
    refs.bdBaiHui.textContent = `-$${state.fare.baiHuiRebate}`;
    refs.bdBaiHui.style.color = state.fare.baiHuiRebate > 0 ? '#34D399' : '#64748B';

    // 3. Telemetry Cards
    refs.distVal.textContent = (state.distanceM / 1000).toFixed(2);
    const isDelayActive =
      isRunning &&
      activeTariff.billingMode !== 'distance' &&
      state.currentSpeedKmh < activeTariff.delaySpeedKmh;
    refs.speedCard.style.borderColor = isDelayActive
      ? 'rgba(245,158,11,0.45)'
      : 'rgba(148,163,184,0.14)';
    refs.speedIcon.style.color = isDelayActive ? '#FBBF24' : '#34D399';
    refs.speedVal.textContent = String(Math.round(state.currentSpeedKmh));
    refs.speedVal.style.color = isDelayActive ? '#FBBF24' : '#F8FAFC';
    refs.speedSub.textContent = isDelayActive ? '低速延滯中' : 'km/h';
    refs.speedSub.style.color = isDelayActive ? '#FBBF24' : '#64748B';

    refs.elapsedVal.textContent = formatDuration(state.elapsedSec);
    refs.waitingVal.textContent = `延滯 ${formatDuration(state.waitingSec)}`;

    // 4. Persistent PIP Mini-Map Mount & Incremental Update
    if (settings.showPipMap) {
      refs.pipSlot.style.display = 'block';
      if (!pipInstance) {
        pipInstance = createPipMiniMap(refs.pipSlot, {
          onClose: () => callbacks.onTogglePipMap?.(),
        });
      }
      pipInstance.update({
        route: state.route,
        currentSpeedKmh: state.currentSpeedKmh,
        distanceM: state.distanceM,
        isRunning,
      });
    } else {
      if (pipInstance) {
        pipInstance.destroy();
        pipInstance = null;
      }
      refs.pipSlot.style.display = 'none';
    }

    // 5. Surcharge Chips
    refs.chipNightLabel.textContent = `夜間 +$${activeTariff.nightSurcharge}`;
    styleChip(refs.chipNight, state.surcharges.night, '#60A5FA');

    refs.chipPeakLabel.textContent = `尖峰 ×${activeTariff.peakMultiplier.toFixed(1)}`;
    styleChip(refs.chipPeak, state.surcharges.peak, '#FBBF24');

    refs.chipSpringLabel.textContent = `春節 +$${activeTariff.springFestivalSurcharge}`;
    styleChip(refs.chipSpring, state.surcharges.springFestival, '#FB7185');

    refs.chipBaiHuiLabel.textContent = activeTariff.baiHui.enabled
      ? `百回${activeTariff.baiHui.fixedRebate > 0 ? ` -$${activeTariff.baiHui.fixedRebate}` : ''}`
      : '百回機制';
    styleChip(refs.chipBaiHui, state.surcharges.baiHui, '#34D399');

    const hasExtra = state.surcharges.extraFee > 0;
    refs.chipExtraLabel.textContent = hasExtra
      ? `加收 +$${state.surcharges.extraFee}`
      : '加收費用';
    refs.chipExtra.style.background = hasExtra
      ? 'rgba(139,92,246,0.2)'
      : 'rgba(22,29,45,0.9)';
    refs.chipExtra.style.borderColor = hasExtra
      ? 'rgba(167,139,250,0.55)'
      : 'rgba(148,163,184,0.2)';
    refs.chipExtra.style.color = hasExtra ? '#C4B5FD' : '#CBD5E1';

    if (hasExtra) {
      refs.extraSummary.style.display = 'inline';
      refs.extraSummary.textContent = `已加收 NT$ ${state.surcharges.extraFee}${
        state.surcharges.extraFeeNote ? ` (${state.surcharges.extraFeeNote})` : ''
      }`;
    } else {
      refs.extraSummary.style.display = 'none';
    }

    // 6. Action Panels Visibility
    refs.panelIdle.style.display = isIdle ? 'flex' : 'none';
    refs.panelRunning.style.display = isRunning ? 'flex' : 'none';
    refs.simBanner.style.display = isRunning && state.isSimulating ? 'flex' : 'none';
    refs.panelPaused.style.display = isPaused ? 'grid' : 'none';
    refs.panelFinished.style.display = isFinished ? 'flex' : 'none';
  }

  function destroy() {
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
    if (pipInstance) {
      pipInstance.destroy();
      pipInstance = null;
    }
    container.innerHTML = '';
  }

  return { render, destroy };
}

export default createMeterView;
