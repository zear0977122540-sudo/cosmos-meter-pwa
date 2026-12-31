// Pure ES Module — Revenue Statistics & Custom SVG Bar Chart Panel

const PERIOD_OPTIONS = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本週' },
  { key: 'month', label: '本月' },
  { key: 'all', label: '全部' },
];

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

const ICONS = {
  dollar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  route: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>`,
  nav: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  trend: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
  chart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
};

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).getTime();
}

function startOfWeekMonday(date) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff, 0, 0, 0, 0).getTime();
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0).getTime();
}

function formatMoney(amount) {
  return Math.round(amount || 0).toLocaleString('zh-TW');
}

function buildChartData(trips, chartRange) {
  const now = new Date();
  if (chartRange === '7d') {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayStart = d.getTime();
      const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      const dayTrips = trips.filter((t) => t.startedAt >= dayStart && t.startedAt < dayEnd);
      const revenue = dayTrips.reduce((s, t) => s + (t.fare?.finalFare || 0), 0);
      const distanceKm = dayTrips.reduce((s, t) => s + (t.distanceM || 0), 0) / 1000;
      const mm = d.getMonth() + 1;
      const dd = d.getDate();
      days.push({
        key: `${d.getFullYear()}-${mm}-${dd}`,
        label: i === 0 ? '今天' : `${mm}/${dd}`,
        fullLabel: `${mm}/${dd} (週${WEEKDAYS[d.getDay()]})`,
        revenue,
        count: dayTrips.length,
        distanceKm,
      });
    }
    return days;
  }

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const mStartDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mEndDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const mStart = mStartDate.getTime();
    const mEnd = mEndDate.getTime();
    const mTrips = trips.filter((t) => t.startedAt >= mStart && t.startedAt < mEnd);
    const revenue = mTrips.reduce((s, t) => s + (t.fare?.finalFare || 0), 0);
    const distanceKm = mTrips.reduce((s, t) => s + (t.distanceM || 0), 0) / 1000;
    const monthNum = mStartDate.getMonth() + 1;
    months.push({
      key: `${mStartDate.getFullYear()}-${monthNum}`,
      label: `${monthNum}月`,
      fullLabel: `${mStartDate.getFullYear()}年${monthNum}月`,
      revenue,
      count: mTrips.length,
      distanceKm,
    });
  }
  return months;
}

export function createStatsPanel(container) {
  let trips = [];
  let period = 'today';
  let chartRangeOverride = null;
  let activeBarIndex = null;
  let destroyed = false;

  const section = document.createElement('section');
  section.style.cssText = 'display: flex; flex-direction: column; gap: 12px;';
  container.appendChild(section);

  function paint() {
    if (destroyed) return;
    const now = new Date();
    const chartRange = chartRangeOverride ?? (period === 'all' ? '6m' : '7d');

    let filtered = trips;
    if (period === 'today') {
      const th = startOfDay(now);
      filtered = trips.filter((t) => t.startedAt >= th);
    } else if (period === 'week') {
      const th = startOfWeekMonday(now);
      filtered = trips.filter((t) => t.startedAt >= th);
    } else if (period === 'month') {
      const th = startOfMonth(now);
      filtered = trips.filter((t) => t.startedAt >= th);
    }

    const totalRevenue = filtered.reduce((sum, t) => sum + (t.fare?.finalFare || 0), 0);
    const totalTrips = filtered.length;
    const totalDistanceKm = filtered.reduce((sum, t) => sum + (t.distanceM || 0), 0) / 1000;
    const avgFare = totalTrips > 0 ? Math.round(totalRevenue / totalTrips) : 0;

    const chartData = buildChartData(trips, chartRange);
    const rawMax = chartData.reduce((m, d) => Math.max(m, d.revenue), 0);
    const step = rawMax <= 500 ? 100 : rawMax <= 2000 ? 500 : 1000;
    const maxRevenue = rawMax <= 0 ? 500 : Math.ceil(rawMax / step) * step;

    if (activeBarIndex !== null && !chartData[activeBarIndex]) {
      activeBarIndex = null;
    }
    const activeDatum = activeBarIndex !== null ? chartData[activeBarIndex] : null;

    // SVG layout
    const svgW = 340;
    const svgH = 148;
    const padLeft = 36;
    const padRight = 10;
    const padTop = 16;
    const padBottom = 26;
    const plotW = svgW - padLeft - padRight;
    const plotH = svgH - padTop - padBottom;
    const slotW = plotW / Math.max(chartData.length, 1);
    const barW = Math.min(28, Math.max(14, slotW * 0.56));
    const yTicks = [0, 0.5, 1];

    const gridSvg = yTicks
      .map((ratio) => {
        const y = padTop + plotH * (1 - ratio);
        const val = Math.round(maxRevenue * ratio);
        const label =
          val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `${val}`;
        return `
          <g>
            <line x1="${padLeft}" y1="${y}" x2="${svgW - padRight}" y2="${y}"
              stroke="rgba(148, 163, 184, 0.14)"
              ${ratio === 0 ? '' : 'stroke-dasharray="3 3"'} stroke-width="1" />
            <text x="${padLeft - 6}" y="${y + 3.5}" text-anchor="end"
              fill="#64748b" font-size="9.5" class="tabular-nums">${label}</text>
          </g>
        `;
      })
      .join('');

    const barsSvg = chartData
      .map((d, idx) => {
        const cx = padLeft + idx * slotW + slotW / 2;
        const rawBarH = maxRevenue > 0 ? (d.revenue / maxRevenue) * plotH : 0;
        const barH = d.revenue > 0 ? Math.max(4, rawBarH) : 2;
        const barX = cx - barW / 2;
        const barY = padTop + plotH - barH;
        const isSelected = activeBarIndex === idx;
        const fill =
          d.revenue <= 0
            ? 'rgba(148, 163, 184, 0.16)'
            : isSelected
              ? 'url(#cosmosBarActiveGrad)'
              : 'url(#cosmosBarGrad)';
        const valLabel =
          d.revenue > 0
            ? `<text x="${cx}" y="${Math.max(10, barY - 4)}" text-anchor="middle"
                fill="${isSelected ? '#93c5fd' : '#94a3b8'}" font-size="9"
                font-weight="${isSelected ? 700 : 500}" class="tabular-nums">${
                d.revenue >= 10000
                  ? `${(d.revenue / 1000).toFixed(1)}k`
                  : Math.round(d.revenue)
              }</text>`
            : '';

        return `
          <g data-bar-idx="${idx}" style="cursor:pointer;">
            <rect x="${padLeft + idx * slotW}" y="${padTop}" width="${slotW}" height="${plotH + padBottom}" fill="transparent" />
            ${
              isSelected
                ? `<rect x="${barX - 4}" y="${padTop}" width="${barW + 8}" height="${plotH}" rx="6" fill="rgba(59, 130, 246, 0.09)" />`
                : ''
            }
            <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}"
              rx="${d.revenue > 0 ? 5 : 1}" fill="${fill}"
              style="transition:all 0.18s ease;${
                isSelected && d.revenue > 0
                  ? 'filter:drop-shadow(0 0 8px rgba(59,130,246,0.65));'
                  : ''
              }" />
            ${valLabel}
            <text x="${cx}" y="${svgH - 6}" text-anchor="middle"
              fill="${isSelected ? '#f8fafc' : '#94a3b8'}" font-size="10"
              font-weight="${isSelected ? 700 : 500}">${d.label}</text>
          </g>
        `;
      })
      .join('');

    section.innerHTML = `
      <!-- Period Switcher -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;background:var(--bg-surface,#0f1420);border:1px solid var(--border-subtle,rgba(148,163,184,0.12));border-radius:14px;">
        ${PERIOD_OPTIONS.map((opt) => {
          const isActive = period === opt.key;
          return `
            <button type="button" data-period="${opt.key}" style="
              appearance:none;border:none;border-radius:10px;padding:8px 4px;
              font-size:13px;font-weight:${isActive ? 700 : 500};cursor:pointer;
              color:${isActive ? '#ffffff' : 'var(--text-secondary,#94a3b8)'};
              background:${isActive ? 'linear-gradient(135deg,#2b7fff,#1d4ed8)' : 'transparent'};
              box-shadow:${isActive ? '0 4px 12px rgba(43,127,255,0.3)' : 'none'};
              transition:all 0.18s ease;
            ">${opt.label}</button>
          `;
        }).join('')}
      </div>

      <!-- 2x2 Summary KPI Cards -->
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
        <div class="card" style="padding:13px 14px;background:linear-gradient(155deg,rgba(43,127,255,0.14) 0%,rgba(15,20,32,0.96) 65%);border-color:rgba(43,127,255,0.32);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:12px;color:#94a3b8;font-weight:500;">總收入</span>
            ${ICONS.dollar}
          </div>
          <div class="tabular-nums" style="font-size:22px;font-weight:800;color:#f8fafc;letter-spacing:-0.02em;line-height:1.15;">
            <span style="font-size:12px;font-weight:600;color:#60a5fa;margin-right:4px;">NT$</span>${formatMoney(totalRevenue)}
          </div>
        </div>

        <div class="card" style="padding:13px 14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:12px;color:#94a3b8;font-weight:500;">總趟次</span>
            ${ICONS.route}
          </div>
          <div class="tabular-nums" style="font-size:22px;font-weight:800;color:#f8fafc;line-height:1.15;">
            ${totalTrips}<span style="font-size:12px;font-weight:500;color:#94a3b8;margin-left:4px;">趟</span>
          </div>
        </div>

        <div class="card" style="padding:13px 14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:12px;color:#94a3b8;font-weight:500;">總里程</span>
            ${ICONS.nav}
          </div>
          <div class="tabular-nums" style="font-size:20px;font-weight:700;color:#f8fafc;line-height:1.15;">
            ${totalDistanceKm.toFixed(1)}<span style="font-size:12px;font-weight:500;color:#94a3b8;margin-left:4px;">km</span>
          </div>
        </div>

        <div class="card" style="padding:13px 14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:12px;color:#94a3b8;font-weight:500;">平均單趟車資</span>
            ${ICONS.trend}
          </div>
          <div class="tabular-nums" style="font-size:20px;font-weight:700;color:#f8fafc;line-height:1.15;">
            <span style="font-size:11px;font-weight:600;color:#94a3b8;margin-right:3px;">NT$</span>${formatMoney(avgFare)}
          </div>
        </div>
      </div>

      <!-- Custom SVG Bar Chart -->
      <div class="card" style="padding:14px 14px 10px;position:relative;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;">
          <div style="display:flex;align-items:center;gap:7px;">
            ${ICONS.chart}
            <span style="font-size:13px;font-weight:700;color:#f8fafc;">
              ${chartRange === '7d' ? '近 7 日收入趨勢' : '近 6 個月收入趨勢'}
            </span>
          </div>
          <div style="display:inline-flex;background:var(--bg-surface-elevated,#161d2d);border-radius:8px;padding:2px;border:1px solid rgba(148,163,184,0.14);">
            <button type="button" data-range="7d" style="border:none;border-radius:6px;padding:3px 9px;font-size:11px;font-weight:600;cursor:pointer;background:${chartRange === '7d' ? '#2b7fff' : 'transparent'};color:${chartRange === '7d' ? '#ffffff' : '#94a3b8'};">7日</button>
            <button type="button" data-range="6m" style="border:none;border-radius:6px;padding:3px 9px;font-size:11px;font-weight:600;cursor:pointer;background:${chartRange === '6m' ? '#2b7fff' : 'transparent'};color:${chartRange === '6m' ? '#ffffff' : '#94a3b8'};">6月</button>
          </div>
        </div>

        <div data-tooltip-strip style="
          min-height:24px;margin-bottom:4px;display:flex;align-items:center;justify-content:space-between;
          padding:3px 8px;border-radius:8px;font-size:11px;
          background:${activeDatum ? 'rgba(43,127,255,0.14)' : 'rgba(22,29,45,0.6)'};
          border:${activeDatum ? '1px solid rgba(59,130,246,0.35)' : '1px solid transparent'};
          color:${activeDatum ? '#e2e8f0' : '#64748b'};
        ">
          ${
            activeDatum
              ? `<span style="font-weight:600;color:#93c5fd;">${activeDatum.fullLabel}</span>
                 <span class="tabular-nums" style="font-weight:700;color:#f8fafc;">NT$ ${formatMoney(activeDatum.revenue)} · ${activeDatum.count} 趟 · ${activeDatum.distanceKm.toFixed(1)} km</span>`
              : `<span>點擊或滑過長條查看當期收入與里程明細</span>`
          }
        </div>

        <svg data-chart-svg viewBox="0 0 ${svgW} ${svgH}" width="100%"
          style="display:block;overflow:visible;touch-action:manipulation;"
          role="img" aria-label="${chartRange === '7d' ? '近 7 日收入長條圖' : '近 6 個月收入長條圖'}">
          <defs>
            <linearGradient id="cosmosBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.98" />
              <stop offset="45%" stop-color="#2b7fff" stop-opacity="0.88" />
              <stop offset="100%" stop-color="#1e3a8a" stop-opacity="0.32" />
            </linearGradient>
            <linearGradient id="cosmosBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#93c5fd" stop-opacity="1" />
              <stop offset="45%" stop-color="#3b82f6" stop-opacity="0.98" />
              <stop offset="100%" stop-color="#2563eb" stop-opacity="0.55" />
            </linearGradient>
          </defs>
          ${gridSvg}
          ${barsSvg}
        </svg>
      </div>
    `;

    // Bind interactive buttons & chart bars
    section.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        period = btn.getAttribute('data-period') || 'today';
        chartRangeOverride = null;
        activeBarIndex = null;
        paint();
      });
    });

    section.querySelectorAll('[data-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartRangeOverride = btn.getAttribute('data-range');
        activeBarIndex = null;
        paint();
      });
    });

    section.querySelectorAll('[data-bar-idx]').forEach((group) => {
      const idx = Number(group.getAttribute('data-bar-idx'));
      group.addEventListener('click', () => {
        activeBarIndex = activeBarIndex === idx ? null : idx;
        paint();
      });
      group.addEventListener('mouseenter', () => {
        if (activeBarIndex !== idx) {
          activeBarIndex = idx;
          paint();
        }
      });
    });

    const svgEl = section.querySelector('[data-chart-svg]');
    if (svgEl) {
      svgEl.addEventListener('mouseleave', () => {
        if (activeBarIndex !== null) {
          activeBarIndex = null;
          paint();
        }
      });
    }
  }

  return {
    render({ trips: nextTrips = [] } = {}) {
      trips = Array.isArray(nextTrips) ? nextTrips : [];
      paint();
    },
    destroy() {
      destroyed = true;
      if (section.parentNode) {
        section.parentNode.removeChild(section);
      }
    },
  };
}
