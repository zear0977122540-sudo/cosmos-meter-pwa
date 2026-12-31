import { DEFAULT_GPS_CONFIG } from '../storage.js';

const ICONS = {
  shield:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>',
  nav:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
  reset:
    '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  minus:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
  plus:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  car:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
  volume:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  sun:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  map:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>',
  download:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
  upload:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>',
  phone:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>',
  share:
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>',
};

function updateSwitchVisual(btn, checked) {
  btn.setAttribute('aria-checked', String(checked));
  const track = btn.querySelector('[data-switch-track]');
  if (!track) return;
  track.style.background = checked ? '#2B7FFF' : '#1E293B';
  track.style.justifyContent = checked ? 'flex-end' : 'flex-start';
  track.style.boxShadow = checked ? '0 0 12px rgba(43,127,255,0.45)' : 'none';
}

/**
 * Creates the Cosmos Meter (藍錶) Settings view.
 * Faithfully reproduces the dark GPS 系統設定 readout & stepper card.
 */
export function createSettingsView(container, callbacks = {}) {
  let currentSettings = null;

  container.innerHTML = `
    <div class="animate-fade-in" style="display:flex;flex-direction:column;gap:14px;padding:14px 14px 28px;color:#F1F5F9;">
      <!-- Header -->
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <h1 style="margin:0;font-size:24px;font-weight:800;color:#FFFFFF;">設定</h1>
        <span style="display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:rgba(43,127,255,0.16);border:1px solid rgba(59,130,246,0.42);color:#60A5FA;font-size:12px;font-weight:700;">
          ${ICONS.shield}
          <span>無廣告自用版 v1.0</span>
        </span>
      </div>

      <!-- Card 1: GPS 系統設定 (Exact Cosmos Meter Recreation) -->
      <section style="background:#0F1420;border-radius:20px;padding:16px;border:1px solid rgba(148,163,184,0.15);box-shadow:0 8px 24px rgba(0,0,0,0.3);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <div style="width:34px;height:34px;border-radius:10px;background:rgba(43,127,255,0.14);border:1px solid rgba(59,130,246,0.28);display:inline-flex;align-items:center;justify-content:center;color:#3B82F6;flex-shrink:0;">
              ${ICONS.nav}
            </div>
            <div>
              <h2 style="margin:0;font-size:16px;font-weight:800;color:#FFFFFF;">GPS 系統設定</h2>
              <div style="font-size:11px;color:#64748B;margin-top:1px;">停車防飄移演算法與衛星訊號過濾</div>
            </div>
          </div>

          <button type="button" data-ref="resetGpsBtn" style="display:inline-flex;align-items:center;gap:4px;padding:5px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);background:#161D2D;color:#94A3B8;font-size:11px;font-weight:600;cursor:pointer;">
            ${ICONS.reset}
            <span>預設值</span>
          </button>
        </div>

        <div style="font-size:14px;font-weight:700;color:#E2E8F0;margin-bottom:10px;">低速移動驗證閾值</div>

        <!-- Dark Inset Readout Box -->
        <div style="background:#070A10;border-radius:16px;padding:16px 14px;border:1px solid rgba(59,130,246,0.24);text-align:center;margin-bottom:14px;box-shadow:inset 0 2px 12px rgba(0,0,0,0.55);">
          <div class="tabular-nums" style="font-size:34px;font-weight:800;color:#3B82F6;letter-spacing:-0.02em;line-height:1.1;text-shadow:0 0 22px rgba(43,127,255,0.35);">
            <span data-ref="thresholdKmh">12.6</span>
            <span style="font-size:18px;font-weight:700;color:#60A5FA;"> km/h</span>
          </div>
          <div data-ref="thresholdSub" class="tabular-nums" style="font-size:13px;color:#94A3B8;margin-top:6px;font-weight:500;">(7 公尺/2 秒)</div>
        </div>

        <!-- Exact Stepper Row: Blue [-] | 7m + 移動閾值 | Blue [+] -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
          <button type="button" data-ref="decDistBtn" aria-label="減少移動閾值" style="width:50px;height:50px;border-radius:14px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(43,127,255,0.35);">
            ${ICONS.minus}
          </button>

          <div style="text-align:center;flex:1;">
            <div data-ref="distValue" class="tabular-nums" style="font-size:26px;font-weight:800;color:#FFFFFF;line-height:1.1;">7m</div>
            <div style="font-size:12px;color:#94A3B8;margin-top:2px;">移動閾值</div>
          </div>

          <button type="button" data-ref="incDistBtn" aria-label="增加移動閾值" style="width:50px;height:50px;border-radius:14px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(43,127,255,0.35);">
            ${ICONS.plus}
          </button>
        </div>

        <!-- Range Slider 4m ~ 8m -->
        <div style="margin-bottom:16px;">
          <input type="range" data-ref="distSlider" min="4" max="8" step="1" value="7" aria-label="低速移動驗證閾值滑桿" style="width:100%;accent-color:#2B7FFF;cursor:pointer;" />
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#64748B;margin-top:2px;font-weight:600;">
            <span>最小 4m</span>
            <span>建議 7m</span>
            <span>最大 8m</span>
          </div>
        </div>

        <!-- Additional Anti-Drift Controls -->
        <div style="border-top:1px solid rgba(148,163,184,0.14);padding-top:14px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px;">
              <span style="font-size:13px;font-weight:700;color:#E2E8F0;">最大精度過濾</span>
              <span data-ref="accBadge" class="tabular-nums" style="font-size:13px;font-weight:800;color:#60A5FA;padding:2px 8px;border-radius:999px;background:rgba(43,127,255,0.14);">±35m</span>
            </div>
            <div style="font-size:11px;color:#64748B;margin-bottom:6px;">忽略衛星誤差大於此數值的定位點</div>
            <input type="range" data-ref="accSlider" min="15" max="60" step="5" value="35" style="width:100%;accent-color:#2B7FFF;cursor:pointer;" />
            <div style="display:flex;justify-content:space-between;font-size:10px;color:#64748B;"><span>15m (嚴格)</span><span>60m (寬鬆)</span></div>
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px;">
              <span style="font-size:13px;font-weight:700;color:#E2E8F0;">停車漂移驗證秒數</span>
              <span data-ref="statBadge" class="tabular-nums" style="font-size:13px;font-weight:800;color:#60A5FA;padding:2px 8px;border-radius:999px;background:rgba(43,127,255,0.14);">6 秒</span>
            </div>
            <div style="font-size:11px;color:#64748B;margin-bottom:6px;">連續靜止達指定秒數後鎖定里程不飄移</div>
            <input type="range" data-ref="statSlider" min="4" max="10" step="1" value="6" style="width:100%;accent-color:#2B7FFF;cursor:pointer;" />
            <div style="display:flex;justify-content:space-between;font-size:10px;color:#64748B;"><span>4 秒</span><span>10 秒</span></div>
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px;">
              <span style="font-size:13px;font-weight:700;color:#E2E8F0;">瞬移防呆速度上限</span>
              <span data-ref="jumpBadge" class="tabular-nums" style="font-size:13px;font-weight:800;color:#60A5FA;padding:2px 8px;border-radius:999px;background:rgba(43,127,255,0.14);">180 km/h</span>
            </div>
            <div style="font-size:11px;color:#64748B;margin-bottom:6px;">過濾隧道出口或訊號跳躍造成之異常里程</div>
            <input type="range" data-ref="jumpSlider" min="120" max="240" step="10" value="180" style="width:100%;accent-color:#2B7FFF;cursor:pointer;" />
            <div style="display:flex;justify-content:space-between;font-size:10px;color:#64748B;"><span>120 km/h</span><span>240 km/h</span></div>
          </div>
        </div>
      </section>

      <!-- Card 2: 駕駛與錶具偏好 -->
      <section style="background:#0F1420;border-radius:20px;padding:16px;border:1px solid rgba(148,163,184,0.15);box-shadow:0 8px 24px rgba(0,0,0,0.3);">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
          <div style="width:34px;height:34px;border-radius:10px;background:rgba(43,127,255,0.14);border:1px solid rgba(59,130,246,0.28);display:inline-flex;align-items:center;justify-content:center;color:#3B82F6;flex-shrink:0;">
            ${ICONS.car}
          </div>
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:#FFFFFF;">駕駛與錶具偏好</h2>
            <div style="font-size:11px;color:#64748B;margin-top:1px;">套用於收據明細、時間相機浮水印與跳錶體驗</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:#94A3B8;margin-bottom:5px;">車牌號碼</label>
              <input type="text" data-ref="plateInput" placeholder="例：TDL-8888" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.2);color:#F8FAFC;font-size:14px;font-weight:600;outline:none;" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:#94A3B8;margin-bottom:5px;">司機稱呼</label>
              <input type="text" data-ref="driverInput" placeholder="例：王師傅" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.2);color:#F8FAFC;font-size:14px;font-weight:600;outline:none;" />
            </div>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:#94A3B8;margin-bottom:5px;">時間相機預設浮水印文字</label>
            <input type="text" data-ref="watermarkInput" placeholder="例：藍錶專業接送 · 安心準時" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#070A10;border:1px solid rgba(148,163,184,0.2);color:#F8FAFC;font-size:14px;font-weight:600;outline:none;" />
          </div>
        </div>

        <div style="border-top:1px solid rgba(148,163,184,0.14);padding-top:10px;display:flex;flex-direction:column;gap:6px;">
          <button type="button" role="switch" aria-checked="true" data-ref="soundSwitch" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 4px;background:transparent;border:none;text-align:left;cursor:pointer;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:34px;height:34px;border-radius:10px;background:#161D2D;color:#60A5FA;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${ICONS.volume}</div>
              <div>
                <div style="font-size:14px;font-weight:700;color:#F1F5F9;">跳錶音效提示</div>
                <div style="font-size:11px;color:#64748B;margin-top:2px;">金額跳動時播放清脆提示音</div>
              </div>
            </div>
            <div data-switch-track style="width:46px;height:26px;border-radius:999px;padding:3px;background:#2B7FFF;transition:background 0.2s ease;display:flex;align-items:center;justify-content:flex-end;flex-shrink:0;">
              <div style="width:20px;height:20px;border-radius:999px;background:#FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>
            </div>
          </button>

          <button type="button" role="switch" aria-checked="true" data-ref="wakeSwitch" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 4px;background:transparent;border:none;text-align:left;cursor:pointer;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:34px;height:34px;border-radius:10px;background:#161D2D;color:#FBBF24;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${ICONS.sun}</div>
              <div>
                <div style="font-size:14px;font-weight:700;color:#F1F5F9;">計費螢幕恆亮 (Wake Lock)</div>
                <div style="font-size:11px;color:#64748B;margin-top:2px;">跳錶運行期間防止手機自動休眠鎖屏</div>
              </div>
            </div>
            <div data-switch-track style="width:46px;height:26px;border-radius:999px;padding:3px;background:#2B7FFF;transition:background 0.2s ease;display:flex;align-items:center;justify-content:flex-end;flex-shrink:0;">
              <div style="width:20px;height:20px;border-radius:999px;background:#FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>
            </div>
          </button>

          <button type="button" role="switch" aria-checked="true" data-ref="pipSwitch" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 4px;background:transparent;border:none;text-align:left;cursor:pointer;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:34px;height:34px;border-radius:10px;background:#161D2D;color:#34D399;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${ICONS.map}</div>
              <div>
                <div style="font-size:14px;font-weight:700;color:#F1F5F9;">跳錶頁顯示子母小地圖</div>
                <div style="font-size:11px;color:#64748B;margin-top:2px;">於主畫面同步檢視行車路線與 GPS 軌跡</div>
              </div>
            </div>
            <div data-switch-track style="width:46px;height:26px;border-radius:999px;padding:3px;background:#2B7FFF;transition:background 0.2s ease;display:flex;align-items:center;justify-content:flex-end;flex-shrink:0;">
              <div style="width:20px;height:20px;border-radius:999px;background:#FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>
            </div>
          </button>
        </div>
      </section>

      <!-- Card 3: 資料備份與還原 -->
      <section style="background:#0F1420;border-radius:20px;padding:16px;border:1px solid rgba(148,163,184,0.15);box-shadow:0 8px 24px rgba(0,0,0,0.3);">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
          <div style="width:34px;height:34px;border-radius:10px;background:rgba(43,127,255,0.14);border:1px solid rgba(59,130,246,0.28);display:inline-flex;align-items:center;justify-content:center;color:#3B82F6;flex-shrink:0;">
            ${ICONS.download}
          </div>
          <div>
            <h2 style="margin:0;font-size:16px;font-weight:800;color:#FFFFFF;">資料備份與還原</h2>
            <div style="font-size:11px;color:#64748B;margin-top:1px;">換機或清除瀏覽器前，可隨時匯出完整 JSON 備份</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" data-ref="exportBtn" style="min-height:46px;border-radius:12px;border:1px solid rgba(59,130,246,0.42);background:rgba(43,127,255,0.16);color:#93C5FD;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;">
            ${ICONS.download}
            <span>匯出 JSON 備份</span>
          </button>

          <button type="button" data-ref="importBtn" style="min-height:46px;border-radius:12px;border:1px solid rgba(148,163,184,0.24);background:#161D2D;color:#E2E8F0;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;">
            ${ICONS.upload}
            <span>匯入還原備份</span>
          </button>
          <input type="file" data-ref="importFile" accept=".json,application/json" style="display:none;" />
        </div>

        <div data-ref="importFeedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600;"></div>
      </section>

      <!-- Card 4: iPhone 加入主畫面 (PWA 教學) -->
      <section style="background:linear-gradient(180deg, rgba(43,127,255,0.12) 0%, rgba(15,20,32,0.98) 100%);border-radius:20px;padding:16px;border:1px solid rgba(59,130,246,0.28);box-shadow:0 8px 24px rgba(0,0,0,0.3);">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
          <div style="width:34px;height:34px;border-radius:10px;background:rgba(43,127,255,0.14);border:1px solid rgba(59,130,246,0.28);display:inline-flex;align-items:center;justify-content:center;color:#60A5FA;flex-shrink:0;">
            ${ICONS.phone}
          </div>
          <div>
            <h2 style="margin:0;font-size:15px;font-weight:800;color:#FFFFFF;">iPhone 加入主畫面 (PWA 教學)</h2>
            <div style="font-size:11px;color:#93C5FD;margin-top:1px;">像原生 App 一樣全螢幕開啟、離線也能跳錶</div>
          </div>
        </div>

        <ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:7px;font-size:13px;color:#CBD5E1;line-height:1.5;">
          <li>使用 iPhone 的 <strong style="color:#FFFFFF;">Safari 瀏覽器</strong> 開啟藍錶網頁。</li>
          <li>
            點擊畫面正下方的
            <span style="display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:6px;background:rgba(59,130,246,0.2);color:#93C5FD;font-weight:700;">
              ${ICONS.share} 分享
            </span>
            按鈕。
          </li>
          <li>向下滑動選單，點選 <strong style="color:#FFFFFF;">「加入主畫面」</strong> 並按「新增」。</li>
          <li>回到桌面點擊「藍錶」圖示，即可享有全螢幕無網址列的專屬計費錶！</li>
        </ol>

        <div style="margin-top:14px;padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.26);display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#34D399;">
          ${ICONS.shield}
          <span>100% 本機儲存、完全無廣告、不上傳個人行程軌跡</span>
        </div>
      </section>
    </div>
  `;

  const refs = {};
  container.querySelectorAll('[data-ref]').forEach((el) => {
    refs[el.getAttribute('data-ref')] = el;
  });

  function emitGpsPatch(patch) {
    if (!currentSettings) return;
    callbacks.onUpdateSettings?.({
      ...currentSettings,
      gps: {
        ...currentSettings.gps,
        ...patch,
      },
    });
  }

  function emitRootPatch(patch) {
    if (!currentSettings) return;
    callbacks.onUpdateSettings?.({
      ...currentSettings,
      ...patch,
    });
  }

  // Event listeners
  refs.resetGpsBtn.addEventListener('click', () => {
    emitGpsPatch({ ...DEFAULT_GPS_CONFIG });
  });

  refs.decDistBtn.addEventListener('click', () => {
    if (!currentSettings) return;
    const next = Math.max(4, Math.round(currentSettings.gps.lowSpeedDistanceM) - 1);
    emitGpsPatch({ lowSpeedDistanceM: next });
  });

  refs.incDistBtn.addEventListener('click', () => {
    if (!currentSettings) return;
    const next = Math.min(8, Math.round(currentSettings.gps.lowSpeedDistanceM) + 1);
    emitGpsPatch({ lowSpeedDistanceM: next });
  });

  refs.distSlider.addEventListener('input', (e) => {
    const next = Math.min(8, Math.max(4, Math.round(Number(e.target.value))));
    emitGpsPatch({ lowSpeedDistanceM: next });
  });

  refs.accSlider.addEventListener('input', (e) => {
    emitGpsPatch({ maxAccuracyM: Number(e.target.value) });
  });

  refs.statSlider.addEventListener('input', (e) => {
    emitGpsPatch({ stationaryTimeoutSec: Number(e.target.value) });
  });

  refs.jumpSlider.addEventListener('input', (e) => {
    emitGpsPatch({ maxJumpSpeedKmh: Number(e.target.value) });
  });

  refs.plateInput.addEventListener('input', (e) => {
    emitRootPatch({ plateNumber: e.target.value });
  });
  refs.driverInput.addEventListener('input', (e) => {
    emitRootPatch({ driverName: e.target.value });
  });
  refs.watermarkInput.addEventListener('input', (e) => {
    emitRootPatch({ defaultWatermarkNote: e.target.value });
  });

  refs.soundSwitch.addEventListener('click', () => {
    if (!currentSettings) return;
    emitRootPatch({ soundEnabled: !currentSettings.soundEnabled });
  });
  refs.wakeSwitch.addEventListener('click', () => {
    if (!currentSettings) return;
    emitRootPatch({ wakeLockEnabled: !currentSettings.wakeLockEnabled });
  });
  refs.pipSwitch.addEventListener('click', () => {
    if (!currentSettings) return;
    emitRootPatch({ showPipMap: !currentSettings.showPipMap });
  });

  refs.exportBtn.addEventListener('click', () => callbacks.onExportBackup?.());
  refs.importBtn.addEventListener('click', () => refs.importFile.click());

  refs.importFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const ok = Boolean(callbacks.onImportBackup?.(content));
      refs.importFeedback.style.display = 'block';
      if (ok) {
        refs.importFeedback.style.background = 'rgba(16,185,129,0.14)';
        refs.importFeedback.style.border = '1px solid rgba(16,185,129,0.35)';
        refs.importFeedback.style.color = '#34D399';
        refs.importFeedback.textContent = '✓ 備份資料還原成功！行程、自訂費率與設定已更新。';
      } else {
        refs.importFeedback.style.background = 'rgba(239,68,68,0.14)';
        refs.importFeedback.style.border = '1px solid rgba(239,68,68,0.35)';
        refs.importFeedback.style.color = '#FCA5A5';
        refs.importFeedback.textContent = '✕ 還原失敗：JSON 格式不正確或檔案已損毀。';
      }
      refs.importFile.value = '';
    };
    reader.readAsText(file, 'utf-8');
  });

  function render({ settings }) {
    if (!settings) return;
    currentSettings = settings;
    const gps = settings.gps || DEFAULT_GPS_CONFIG;
    const windowSec = gps.lowSpeedWindowSec || 2;
    const distM = Math.min(8, Math.max(4, Math.round(gps.lowSpeedDistanceM)));
    const kmh = ((distM / windowSec) * 3.6).toFixed(1);

    refs.thresholdKmh.textContent = kmh;
    refs.thresholdSub.textContent = `(${distM} 公尺/${windowSec} 秒)`;
    refs.distValue.textContent = `${distM}m`;
    refs.distSlider.value = String(distM);

    const decDisabled = distM <= 4;
    refs.decDistBtn.disabled = decDisabled;
    refs.decDistBtn.style.background = decDisabled
      ? 'rgba(43,127,255,0.18)'
      : 'linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%)';
    refs.decDistBtn.style.color = decDisabled ? '#64748B' : '#FFFFFF';
    refs.decDistBtn.style.cursor = decDisabled ? 'not-allowed' : 'pointer';
    refs.decDistBtn.style.boxShadow = decDisabled ? 'none' : '0 4px 14px rgba(43,127,255,0.35)';

    const incDisabled = distM >= 8;
    refs.incDistBtn.disabled = incDisabled;
    refs.incDistBtn.style.background = incDisabled
      ? 'rgba(43,127,255,0.18)'
      : 'linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%)';
    refs.incDistBtn.style.color = incDisabled ? '#64748B' : '#FFFFFF';
    refs.incDistBtn.style.cursor = incDisabled ? 'not-allowed' : 'pointer';
    refs.incDistBtn.style.boxShadow = incDisabled ? 'none' : '0 4px 14px rgba(43,127,255,0.35)';

    refs.accBadge.textContent = `±${gps.maxAccuracyM}m`;
    refs.accSlider.value = String(gps.maxAccuracyM);

    refs.statBadge.textContent = `${gps.stationaryTimeoutSec} 秒`;
    refs.statSlider.value = String(gps.stationaryTimeoutSec);

    refs.jumpBadge.textContent = `${gps.maxJumpSpeedKmh} km/h`;
    refs.jumpSlider.value = String(gps.maxJumpSpeedKmh);

    if (document.activeElement !== refs.plateInput) {
      refs.plateInput.value = settings.plateNumber || '';
    }
    if (document.activeElement !== refs.driverInput) {
      refs.driverInput.value = settings.driverName || '';
    }
    if (document.activeElement !== refs.watermarkInput) {
      refs.watermarkInput.value = settings.defaultWatermarkNote || '';
    }

    updateSwitchVisual(refs.soundSwitch, Boolean(settings.soundEnabled));
    updateSwitchVisual(refs.wakeSwitch, Boolean(settings.wakeLockEnabled));
    updateSwitchVisual(refs.pipSwitch, Boolean(settings.showPipMap));
  }

  function destroy() {
    container.innerHTML = '';
  }

  return { render, destroy };
}

export default createSettingsView;
