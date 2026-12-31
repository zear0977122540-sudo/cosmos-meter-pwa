import { escapeHtml } from '../storage.js';

const ICONS = {
  plus:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  check:
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  copy:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  edit:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
  layers:
    '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  tag:
    '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>',
  x:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
};

function formatMeters(m) {
  if (m >= 1000) {
    const km = m / 1000;
    return `${Number.isInteger(km) ? km : km.toFixed(2).replace(/0$/, '')} 公里`;
  }
  return `${m} 公尺`;
}

function getCategoryLabel(cat) {
  if (cat === 'designated_driver') return '代駕';
  if (cat === 'custom') return '自訂錶';
  return '計程車';
}

function getBillingModeLabel(mode) {
  if (mode === 'distance') return '純里程計費';
  if (mode === 'time') return '純計時計費';
  return '混合計費 (里程+延滯)';
}

function createEmptyCustomTariff() {
  return {
    id: `custom-${Date.now()}`,
    name: '',
    region: '自訂區域',
    category: 'custom',
    billingMode: 'hybrid',
    baseFare: 85,
    baseDistanceM: 1250,
    stepDistanceM: 200,
    stepDistanceFare: 5,
    delaySpeedKmh: 5,
    delayIntervalSec: 60,
    delayFare: 5,
    nightSurcharge: 20,
    nightStartHour: 23,
    nightEndHour: 6,
    peakMultiplier: 1.0,
    springFestivalSurcharge: 30,
    stagedTiers: [],
    baiHui: {
      enabled: false,
      fixedRebate: 50,
      roundToHundred: false,
      minFareForRebate: 300,
    },
    isBuiltIn: false,
  };
}

/**
 * Creates the Tariffs & Custom Presets view.
 */
export function createTariffView(container, callbacks = {}) {
  let stateData = { allTariffs: [], activeTariffId: '' };
  let activeFilter = 'all';
  let confirmDeleteId = null;
  let editingDraft = null;
  let isNewModal = true;
  let formError = '';

  container.innerHTML = `
    <div class="animate-fade-in" style="display:flex;flex-direction:column;gap:14px;padding:14px 14px 24px;color:#F1F5F9;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#FFFFFF;">費率設定</h1>
          <p style="margin:3px 0 0;font-size:12px;color:#94A3B8;">2024–2026 台灣縣市計程車、代駕與自訂錶</p>
        </div>
        <button type="button" data-action="new-tariff" style="display:inline-flex;align-items:center;gap:5px;padding:9px 13px;border-radius:12px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(43,127,255,0.32);flex-shrink:0;">
          ${ICONS.plus}
          <span>新增自訂錶</span>
        </button>
      </div>

      <div data-ref="filterRow" style="display:flex;gap:7px;overflow-x:auto;padding-bottom:2px;"></div>
      <div data-ref="tariffList" style="display:flex;flex-direction:column;gap:11px;"></div>
      <div data-ref="modalHost"></div>
    </div>
  `;

  const filterRow = container.querySelector('[data-ref="filterRow"]');
  const tariffList = container.querySelector('[data-ref="tariffList"]');
  const modalHost = container.querySelector('[data-ref="modalHost"]');

  function renderFiltersAndList() {
    const { allTariffs, activeTariffId } = stateData;
    const counts = {
      all: allTariffs.length,
      taxi: allTariffs.filter((t) => t.category === 'taxi').length,
      designated_driver: allTariffs.filter((t) => t.category === 'designated_driver').length,
      custom: allTariffs.filter((t) => t.category === 'custom' || !t.isBuiltIn).length,
    };

    const tabs = [
      { key: 'all', label: `全部 (${counts.all})` },
      { key: 'taxi', label: `計程車 (${counts.taxi})` },
      { key: 'designated_driver', label: `代駕 (${counts.designated_driver})` },
      { key: 'custom', label: `自訂 (${counts.custom})` },
    ];

    filterRow.innerHTML = tabs
      .map((tab) => {
        const active = activeFilter === tab.key;
        return `
          <button type="button" data-filter="${tab.key}" style="padding:7px 13px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;cursor:pointer;border:1px solid ${
            active ? 'rgba(59,130,246,0.6)' : 'rgba(148,163,184,0.18)'
          };background:${active ? 'rgba(43,127,255,0.22)' : '#0F1420'};color:${
            active ? '#93C5FD' : '#94A3B8'
          };">
            ${escapeHtml(tab.label)}
          </button>
        `;
      })
      .join('');

    const filtered = allTariffs.filter((t) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'custom') return t.category === 'custom' || !t.isBuiltIn;
      return t.category === activeFilter;
    });

    tariffList.innerHTML = filtered
      .map((tariff) => {
        const isActive = tariff.id === activeTariffId;
        const isDeleting = confirmDeleteId === tariff.id;
        const catBg =
          tariff.category === 'designated_driver'
            ? 'rgba(167,139,250,0.18)'
            : tariff.category === 'custom'
              ? 'rgba(16,185,129,0.16)'
              : 'rgba(59,130,246,0.16)';
        const catColor =
          tariff.category === 'designated_driver'
            ? '#C4B5FD'
            : tariff.category === 'custom'
              ? '#34D399'
              : '#60A5FA';

        const specialBadges = [
          ...(tariff.stagedTiers || []).map(
            (tier) => `
            <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:rgba(139,92,246,0.14);border:1px solid rgba(139,92,246,0.28);color:#C4B5FD;font-size:11px;font-weight:600;">
              ${ICONS.layers} 滿 ${tier.afterKm}km 每公里 +$${tier.extraPerKm}
            </span>`
          ),
          tariff.baiHui && tariff.baiHui.enabled
            ? `
            <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.3);color:#34D399;font-size:11px;font-weight:600;">
              ${ICONS.tag} 百回：滿$${tariff.baiHui.minFareForRebate}折$${tariff.baiHui.fixedRebate}${
                tariff.baiHui.roundToHundred ? ' (去零頭)' : ''
              }
            </span>`
            : '',
        ]
          .filter(Boolean)
          .join('');

        return `
          <article style="background:${
            isActive
              ? 'linear-gradient(180deg, rgba(43,127,255,0.14) 0%, #0F1420 100%)'
              : '#0F1420'
          };border-radius:18px;padding:14px;border:1px solid ${
            isActive ? 'rgba(59,130,246,0.55)' : 'rgba(148,163,184,0.15)'
          };box-shadow:${isActive ? '0 6px 20px rgba(43,127,255,0.16)' : 'none'};">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <h2 style="margin:0;font-size:16px;font-weight:800;color:#FFFFFF;">${escapeHtml(tariff.name)}</h2>
                  <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:${catBg};color:${catColor};">${getCategoryLabel(tariff.category)}</span>
                  ${
                    !tariff.isBuiltIn
                      ? '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(245,158,11,0.15);color:#FBBF24;">自建</span>'
                      : ''
                  }
                </div>
                <div style="font-size:12px;color:#94A3B8;margin-top:3px;">${escapeHtml(tariff.region)} · ${getBillingModeLabel(tariff.billingMode)}</div>
              </div>
              ${
                isActive
                  ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(16,185,129,0.4);color:#34D399;font-size:11px;font-weight:700;flex-shrink:0;">${ICONS.check}使用中</span>`
                  : ''
              }
            </div>

            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin-bottom:10px;">
              <div style="padding:8px 10px;border-radius:10px;background:#070A10;border:1px solid rgba(148,163,184,0.1);">
                <div style="font-size:10px;color:#64748B;margin-bottom:2px;">起跳費率</div>
                <div class="tabular-nums" style="font-size:12px;font-weight:700;color:#E2E8F0;">NT$ ${tariff.baseFare} / ${formatMeters(tariff.baseDistanceM)}</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#070A10;border:1px solid rgba(148,163,184,0.1);">
                <div style="font-size:10px;color:#64748B;margin-bottom:2px;">續程跳錶</div>
                <div class="tabular-nums" style="font-size:12px;font-weight:700;color:#E2E8F0;">+NT$ ${tariff.stepDistanceFare} / ${formatMeters(tariff.stepDistanceM)}</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#070A10;border:1px solid rgba(148,163,184,0.1);">
                <div style="font-size:10px;color:#64748B;margin-bottom:2px;">延滯計時</div>
                <div class="tabular-nums" style="font-size:12px;font-weight:700;color:#E2E8F0;">≤${tariff.delaySpeedKmh}km/h 每${tariff.delayIntervalSec}秒 +$${tariff.delayFare}</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#070A10;border:1px solid rgba(148,163,184,0.1);">
                <div style="font-size:10px;color:#64748B;margin-bottom:2px;">夜間 / 春節</div>
                <div class="tabular-nums" style="font-size:12px;font-weight:700;color:#E2E8F0;">夜間 +$${tariff.nightSurcharge} · 春節 +$${tariff.springFestivalSurcharge}</div>
              </div>
            </div>

            ${
              specialBadges
                ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">${specialBadges}</div>`
                : ''
            }

            <div style="display:flex;gap:8px;align-items:center;">
              <button type="button" data-action="select" data-id="${escapeHtml(tariff.id)}" ${
                isActive ? 'disabled' : ''
              } style="flex:1.2;min-height:38px;border-radius:10px;border:${
                isActive ? '1px solid rgba(16,185,129,0.35)' : 'none'
              };background:${
                isActive
                  ? 'rgba(16,185,129,0.12)'
                  : 'linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%)'
              };color:${isActive ? '#34D399' : '#FFFFFF'};font-size:13px;font-weight:700;cursor:${
                isActive ? 'default' : 'pointer'
              };">
                ${isActive ? '目前套用中' : '套用此錶'}
              </button>

              <button type="button" data-action="duplicate" data-id="${escapeHtml(tariff.id)}" style="flex:1;min-height:38px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:#161D2D;color:#CBD5E1;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;">
                ${ICONS.copy}
                <span>複製並自訂</span>
              </button>

              ${
                !tariff.isBuiltIn
                  ? `
                  <button type="button" data-action="edit" data-id="${escapeHtml(tariff.id)}" aria-label="編輯自訂錶" style="width:38px;height:38px;border-radius:10px;border:1px solid rgba(59,130,246,0.3);background:rgba(43,127,255,0.12);color:#93C5FD;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">
                    ${ICONS.edit}
                  </button>
                  ${
                    !isDeleting
                      ? `<button type="button" data-action="ask-delete" data-id="${escapeHtml(tariff.id)}" aria-label="刪除自訂錶" style="width:38px;height:38px;border-radius:10px;border:1px solid rgba(239,68,68,0.3);background:rgba(239,68,68,0.12);color:#FCA5A5;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">${ICONS.trash}</button>`
                      : `<button type="button" data-action="confirm-delete" data-id="${escapeHtml(tariff.id)}" style="height:38px;padding:0 10px;border-radius:10px;border:none;background:#EF4444;color:#FFFFFF;font-size:12px;font-weight:700;cursor:pointer;">確認刪除</button>`
                  }
                `
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  function readDraftFromModal() {
    if (!editingDraft) return null;
    const form = modalHost.querySelector('[data-ref="tariffForm"]');
    if (!form) return editingDraft;

    const getVal = (name) => form.querySelector(`[name="${name}"]`)?.value ?? '';
    const getNum = (name) => Number(getVal(name));
    const getChk = (name) => Boolean(form.querySelector(`[name="${name}"]`)?.checked);

    const tierRows = Array.from(form.querySelectorAll('[data-tier-row]')).map((row) => ({
      afterKm: Number(row.querySelector('[data-tier="afterKm"]')?.value ?? 0),
      extraPerKm: Number(row.querySelector('[data-tier="extraPerKm"]')?.value ?? 0),
    }));

    return {
      ...editingDraft,
      name: getVal('name'),
      region: getVal('region'),
      category: getVal('category') || 'custom',
      billingMode: getVal('billingMode') || 'hybrid',
      baseFare: getNum('baseFare'),
      baseDistanceM: getNum('baseDistanceM'),
      stepDistanceM: getNum('stepDistanceM'),
      stepDistanceFare: getNum('stepDistanceFare'),
      delaySpeedKmh: getNum('delaySpeedKmh'),
      delayIntervalSec: getNum('delayIntervalSec'),
      delayFare: getNum('delayFare'),
      nightSurcharge: getNum('nightSurcharge'),
      nightStartHour: getNum('nightStartHour'),
      nightEndHour: getNum('nightEndHour'),
      peakMultiplier: getNum('peakMultiplier'),
      springFestivalSurcharge: getNum('springFestivalSurcharge'),
      stagedTiers: tierRows,
      baiHui: {
        enabled: getChk('baiHuiEnabled'),
        minFareForRebate: form.querySelector('[name="minFareForRebate"]')
          ? getNum('minFareForRebate')
          : editingDraft.baiHui.minFareForRebate,
        fixedRebate: form.querySelector('[name="fixedRebate"]')
          ? getNum('fixedRebate')
          : editingDraft.baiHui.fixedRebate,
        roundToHundred: form.querySelector('[name="roundToHundred"]')
          ? getChk('roundToHundred')
          : editingDraft.baiHui.roundToHundred,
      },
      isBuiltIn: false,
    };
  }

  function renderModal() {
    if (!editingDraft) {
      modalHost.innerHTML = '';
      return;
    }
    const d = editingDraft;
    const inp =
      'width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;background:#070A10;border:1px solid rgba(148,163,184,0.22);color:#F8FAFC;font-size:14px;font-weight:600;outline:none;';
    const lbl = 'display:block;font-size:11px;color:#94A3B8;margin-bottom:4px;';

    modalHost.innerHTML = `
      <div data-action="backdrop-close" style="position:fixed;inset:0;z-index:1000;background:rgba(4,7,13,0.82);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;padding:10px;">
        <div style="width:100%;max-width:460px;max-height:88dvh;display:flex;flex-direction:column;background:#0F1420;border-radius:22px;border:1px solid rgba(59,130,246,0.32);box-shadow:0 20px 50px rgba(0,0,0,0.7);overflow:hidden;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:15px 18px;border-bottom:1px solid rgba(148,163,184,0.14);">
            <h3 style="margin:0;font-size:16px;font-weight:800;color:#FFFFFF;">${
              isNewModal ? '新增自訂費率錶' : '編輯自訂費率錶'
            }</h3>
            <button type="button" data-action="close-modal" aria-label="關閉視窗" style="width:30px;height:30px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);background:#161D2D;color:#94A3B8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">${ICONS.x}</button>
          </div>

          <form data-ref="tariffForm" style="padding:16px 18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
            ${
              formError
                ? `<div style="padding:10px 12px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.35);color:#FCA5A5;font-size:13px;font-weight:600;">${escapeHtml(formError)}</div>`
                : ''
            }

            <div style="font-size:12px;font-weight:700;color:#60A5FA;">基本資料</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div style="grid-column:1 / -1;">
                <label style="${lbl}">費率名稱 *</label>
                <input type="text" name="name" value="${escapeHtml(d.name)}" placeholder="例：桃園機場專車錶" style="${inp}" />
              </div>
              <div>
                <label style="${lbl}">適用地區</label>
                <input type="text" name="region" value="${escapeHtml(d.region)}" placeholder="台北 / 全台" style="${inp}" />
              </div>
              <div>
                <label style="${lbl}">錶具分類</label>
                <select name="category" style="${inp}">
                  <option value="taxi" ${d.category === 'taxi' ? 'selected' : ''}>計程車</option>
                  <option value="designated_driver" ${d.category === 'designated_driver' ? 'selected' : ''}>代駕</option>
                  <option value="custom" ${d.category === 'custom' ? 'selected' : ''}>自訂 / 包車</option>
                </select>
              </div>
              <div style="grid-column:1 / -1;">
                <label style="${lbl}">計費模式</label>
                <select name="billingMode" style="${inp}">
                  <option value="hybrid" ${d.billingMode === 'hybrid' ? 'selected' : ''}>混合計費（里程 + 低速延滯）</option>
                  <option value="distance" ${d.billingMode === 'distance' ? 'selected' : ''}>純里程計費</option>
                  <option value="time" ${d.billingMode === 'time' ? 'selected' : ''}>純計時計費</option>
                </select>
              </div>
            </div>

            <div style="font-size:12px;font-weight:700;color:#60A5FA;">起跳與續程費率</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div><label style="${lbl}">起跳金額 (NT$)</label><input type="number" name="baseFare" value="${d.baseFare}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">起跳距離 (公尺)</label><input type="number" name="baseDistanceM" value="${d.baseDistanceM}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">續程距離 (公尺)</label><input type="number" name="stepDistanceM" value="${d.stepDistanceM}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">每跳金額 (NT$)</label><input type="number" name="stepDistanceFare" value="${d.stepDistanceFare}" class="tabular-nums" style="${inp}" /></div>
            </div>

            <div style="font-size:12px;font-weight:700;color:#60A5FA;">延滯計時規則</div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
              <div><label style="${lbl}">低速門檻 (km/h)</label><input type="number" name="delaySpeedKmh" value="${d.delaySpeedKmh}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">計時秒數 (秒)</label><input type="number" name="delayIntervalSec" value="${d.delayIntervalSec}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">延滯加價 ($)</label><input type="number" name="delayFare" value="${d.delayFare}" class="tabular-nums" style="${inp}" /></div>
            </div>

            <div style="font-size:12px;font-weight:700;color:#60A5FA;">夜間 / 尖峰 / 春節加成</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div><label style="${lbl}">夜間加成 (NT$)</label><input type="number" name="nightSurcharge" value="${d.nightSurcharge}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">春節加成 (NT$)</label><input type="number" name="springFestivalSurcharge" value="${d.springFestivalSurcharge}" class="tabular-nums" style="${inp}" /></div>
              <div><label style="${lbl}">尖峰倍率 (如 1.2)</label><input type="number" step="0.1" name="peakMultiplier" value="${d.peakMultiplier}" class="tabular-nums" style="${inp}" /></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                <div><label style="${lbl}">夜間起(時)</label><input type="number" name="nightStartHour" value="${d.nightStartHour}" class="tabular-nums" style="${inp}" /></div>
                <div><label style="${lbl}">夜間迄(時)</label><input type="number" name="nightEndHour" value="${d.nightEndHour}" class="tabular-nums" style="${inp}" /></div>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div style="font-size:12px;font-weight:700;color:#60A5FA;">長途階段加價 (Staged Tiers)</div>
              <button type="button" data-action="add-tier" style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;border:1px solid rgba(59,130,246,0.35);background:rgba(43,127,255,0.14);color:#93C5FD;font-size:11px;font-weight:700;cursor:pointer;">+ 新增區間</button>
            </div>
            ${
              d.stagedTiers.length === 0
                ? '<div style="font-size:12px;color:#64748B;">未設定長途加價區間（適合一般市區計程車）</div>'
                : `<div style="display:flex;flex-direction:column;gap:8px;">
                    ${d.stagedTiers
                      .map(
                        (tier, idx) => `
                      <div data-tier-row="${idx}" style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;">
                        <div><label style="${lbl}">超過里程 (km)</label><input type="number" data-tier="afterKm" value="${tier.afterKm}" class="tabular-nums" style="${inp}" /></div>
                        <div><label style="${lbl}">每公里加收 ($)</label><input type="number" data-tier="extraPerKm" value="${tier.extraPerKm}" class="tabular-nums" style="${inp}" /></div>
                        <button type="button" data-action="remove-tier" data-index="${idx}" aria-label="移除區間" style="height:40px;width:36px;border-radius:10px;border:1px solid rgba(239,68,68,0.3);background:rgba(239,68,68,0.12);color:#FCA5A5;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">${ICONS.trash}</button>
                      </div>`
                      )
                      .join('')}
                  </div>`
            }

            <div style="padding:12px;border-radius:14px;background:#070A10;border:1px solid rgba(16,185,129,0.24);display:flex;flex-direction:column;gap:10px;">
              <label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                <span style="font-size:13px;font-weight:700;color:#E2E8F0;">啟用百回機制（長途折抵 / 去零頭）</span>
                <input type="checkbox" name="baiHuiEnabled" ${d.baiHui.enabled ? 'checked' : ''} style="width:18px;height:18px;accent-color:#10B981;" />
              </label>
              ${
                d.baiHui.enabled
                  ? `
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div><label style="${lbl}">門檻車資 (滿 NT$)</label><input type="number" name="minFareForRebate" value="${d.baiHui.minFareForRebate}" class="tabular-nums" style="${inp}" /></div>
                    <div><label style="${lbl}">固定折抵 (NT$)</label><input type="number" name="fixedRebate" value="${d.baiHui.fixedRebate}" class="tabular-nums" style="${inp}" /></div>
                  </div>
                  <label style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#CBD5E1;cursor:pointer;">
                    <span>向下取整至百元（去零頭）</span>
                    <input type="checkbox" name="roundToHundred" ${d.baiHui.roundToHundred ? 'checked' : ''} style="width:17px;height:17px;accent-color:#10B981;" />
                  </label>
                `
                  : ''
              }
            </div>
          </form>

          <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:10px;padding:14px 18px;border-top:1px solid rgba(148,163,184,0.14);background:#0B101B;">
            <button type="button" data-action="close-modal" style="min-height:44px;border-radius:12px;border:1px solid rgba(148,163,184,0.24);background:#161D2D;color:#CBD5E1;font-size:14px;font-weight:700;cursor:pointer;">取消</button>
            <button type="button" data-action="save-modal" style="min-height:44px;border-radius:12px;border:none;background:linear-gradient(135deg,#2B7FFF 0%,#1D4ED8 100%);color:#FFFFFF;font-size:14px;font-weight:800;cursor:pointer;">儲存自訂錶</button>
          </div>
        </div>
      </div>
    `;
  }

  function saveDraft() {
    const draft = readDraftFromModal();
    if (!draft) return;
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      editingDraft = draft;
      formError = '請輸入費率錶名稱';
      renderModal();
      return;
    }
    if (draft.stepDistanceM <= 0 || draft.delayIntervalSec <= 0) {
      editingDraft = draft;
      formError = '續程距離與延滯秒數必須大於 0';
      renderModal();
      return;
    }

    const sanitized = {
      ...draft,
      name: trimmedName,
      region: draft.region.trim() || '台灣全區',
      baseFare: Math.max(0, Math.round(draft.baseFare || 0)),
      baseDistanceM: Math.max(0, Math.round(draft.baseDistanceM || 0)),
      stepDistanceM: Math.max(10, Math.round(draft.stepDistanceM || 200)),
      stepDistanceFare: Math.max(0, Math.round(draft.stepDistanceFare || 0)),
      delaySpeedKmh: Math.max(0, Number.isFinite(draft.delaySpeedKmh) ? draft.delaySpeedKmh : 5),
      delayIntervalSec: Math.max(5, Math.round(draft.delayIntervalSec || 60)),
      delayFare: Math.max(0, Math.round(draft.delayFare || 0)),
      nightSurcharge: Math.max(0, Math.round(draft.nightSurcharge || 0)),
      nightStartHour: Math.min(
        23,
        Math.max(0, Math.round(Number.isFinite(draft.nightStartHour) ? draft.nightStartHour : 23))
      ),
      nightEndHour: Math.min(
        23,
        Math.max(0, Math.round(Number.isFinite(draft.nightEndHour) ? draft.nightEndHour : 6))
      ),
      peakMultiplier: Math.max(1, Number(draft.peakMultiplier) || 1),
      springFestivalSurcharge: Math.max(0, Math.round(draft.springFestivalSurcharge || 0)),
      stagedTiers: (draft.stagedTiers || [])
        .filter((r) => r.afterKm > 0 && r.extraPerKm > 0)
        .sort((a, b) => a.afterKm - b.afterKm),
      baiHui: {
        enabled: Boolean(draft.baiHui.enabled),
        fixedRebate: Math.max(0, Math.round(draft.baiHui.fixedRebate || 0)),
        roundToHundred: Boolean(draft.baiHui.roundToHundred),
        minFareForRebate: Math.max(0, Math.round(draft.baiHui.minFareForRebate || 0)),
      },
      isBuiltIn: false,
    };

    editingDraft = null;
    formError = '';
    renderModal();
    callbacks.onSaveCustomTariff?.(sanitized);
  }

  // Event delegation
  container.addEventListener('click', (e) => {
    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn) {
      activeFilter = filterBtn.getAttribute('data-filter');
      confirmDeleteId = null;
      renderFiltersAndList();
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');
    const id = actionEl.getAttribute('data-id');

    if (action === 'backdrop-close' && e.target !== actionEl) return;

    if (action === 'new-tariff') {
      formError = '';
      isNewModal = true;
      editingDraft = createEmptyCustomTariff();
      renderModal();
    } else if (action === 'select' && id) {
      callbacks.onSelectTariff?.(id);
    } else if (action === 'duplicate' && id) {
      const src = stateData.allTariffs.find((t) => t.id === id);
      if (!src) return;
      formError = '';
      isNewModal = true;
      editingDraft = {
        ...src,
        id: `custom-${Date.now()}`,
        name: `${src.name} (自訂)`,
        stagedTiers: (src.stagedTiers || []).map((r) => ({ ...r })),
        baiHui: { ...src.baiHui },
        isBuiltIn: false,
      };
      renderModal();
    } else if (action === 'edit' && id) {
      const tgt = stateData.allTariffs.find((t) => t.id === id);
      if (!tgt) return;
      formError = '';
      isNewModal = false;
      editingDraft = {
        ...tgt,
        stagedTiers: (tgt.stagedTiers || []).map((r) => ({ ...r })),
        baiHui: { ...tgt.baiHui },
        isBuiltIn: false,
      };
      renderModal();
    } else if (action === 'ask-delete' && id) {
      confirmDeleteId = id;
      renderFiltersAndList();
    } else if (action === 'confirm-delete' && id) {
      confirmDeleteId = null;
      callbacks.onDeleteCustomTariff?.(id);
    } else if (action === 'close-modal' || action === 'backdrop-close') {
      editingDraft = null;
      formError = '';
      renderModal();
    } else if (action === 'add-tier') {
      editingDraft = readDraftFromModal();
      const lastKm =
        editingDraft.stagedTiers[editingDraft.stagedTiers.length - 1]?.afterKm ?? 20;
      editingDraft.stagedTiers.push({ afterKm: lastKm + 10, extraPerKm: 10 });
      renderModal();
    } else if (action === 'remove-tier') {
      const idx = Number(actionEl.getAttribute('data-index'));
      editingDraft = readDraftFromModal();
      editingDraft.stagedTiers = editingDraft.stagedTiers.filter((_, i) => i !== idx);
      renderModal();
    } else if (action === 'save-modal') {
      saveDraft();
    }
  });

  modalHost.addEventListener('change', (e) => {
    if (e.target && e.target.name === 'baiHuiEnabled') {
      editingDraft = readDraftFromModal();
      renderModal();
    }
  });

  function render({ allTariffs, activeTariffId }) {
    stateData = { allTariffs: allTariffs || [], activeTariffId: activeTariffId || '' };
    renderFiltersAndList();
  }

  function destroy() {
    container.innerHTML = '';
  }

  return { render, destroy };
}

export default createTariffView;
