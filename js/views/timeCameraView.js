// Cosmos Meter (藍錶) — Time Watermark Camera View (Pure ES Module)
// Supports Live Camera (getUserMedia) + Album Upload (<input type="file">),
// real-time watermark preview & high-res HTML5 Canvas compositing, PNG download & Web Share.

const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];
const MAX_CANVAS_DIM = 2048;

const SVG_ICONS = {
  camera:
    '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  upload:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  rotateCcw:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  download:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
  image:
    '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  switchCamera:
    '<path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/><path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5"/><circle cx="12" cy="12" r="3"/><path d="m18 22-3-3 3-3"/><path d="m6 2 3 3-3 3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  mapPin:
    '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  crosshair:
    '<circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  fileText:
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  alert:
    '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  refresh:
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  sparkles:
    '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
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

function formatTimestamp(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const wd = WEEKDAYS_ZH[date.getDay()];
  return `${y}/${m}/${d} (${wd}) ${hh}:${mm}:${ss}`;
}

function formatFileStamp(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}${m}${d}_${hh}${mm}${ss}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  if (!text) return [];
  const lines = [];
  let current = '';
  for (const ch of text) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const candidate = current + ch;
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatTaiwanAddress(data) {
  const a = data && data.address;
  if (a) {
    const city = a.city || a.county || a.town || '';
    const district = a.city_district || a.district || a.suburb || '';
    const road = a.road || a.neighbourhood || '';
    const house = a.house_number ? `${a.house_number}號` : '';
    const combined = `${city}${district}${road}${house}`.trim();
    if (combined.length >= 4) return combined;
  }
  if (data && data.display_name) {
    const parts = data.display_name
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !/^\d{3,6}$/.test(s) && s !== '臺灣' && s !== '台灣' && s !== 'Taiwan');
    if (parts.length > 0) return parts.reverse().slice(0, 4).join('');
  }
  return '';
}

export function createTimeCameraView(container) {
  let destroyed = false;
  let initialized = false;
  let stream = null;
  let clockTimer = null;
  let feedbackTimer = null;

  const state = {
    settings: {
      plateNumber: '',
      defaultWatermarkNote: '',
    },
    latestFare: null,
    captureMode: 'camera', // 'camera' | 'upload'
    facingMode: 'environment', // 'environment' | 'user'
    cameraReady: false,
    cameraLoading: false,
    cameraError: null,
    sourceImage: null,
    stampedDataUrl: null,
    now: new Date(),
    geo: {
      lat: null,
      lng: null,
      accuracy: null,
      loading: false,
      error: null,
    },
    config: {
      showTimestamp: true,
      useLiveClock: true,
      customTimestamp: formatTimestamp(new Date()),
      showLocation: true,
      addressText: '',
      showCoords: true,
      showPlate: true,
      plateText: '',
      showNote: true,
      noteText: '',
      position: 'bottom-left', // 'bottom-left' | 'bottom-right' | 'top-left'
      style: 'pro', // 'pro' | 'minimal'
    },
  };

  // DOM refs populated on mount
  const refs = {};

  function getEffectiveTimestamp() {
    return state.config.useLiveClock
      ? formatTimestamp(state.now)
      : state.config.customTimestamp;
  }

  function getCoordsText() {
    if (state.geo.lat === null || state.geo.lng === null) return '';
    return `${state.geo.lat.toFixed(5)}, ${state.geo.lng.toFixed(5)}`;
  }

  function showFeedback(msg) {
    if (destroyed || !refs.feedbackBox || !refs.feedbackText) return;
    refs.feedbackText.textContent = msg;
    refs.feedbackBox.style.display = 'flex';
    if (feedbackTimer !== null) window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      if (!destroyed && refs.feedbackBox) {
        refs.feedbackBox.style.display = 'none';
      }
      feedbackTimer = null;
    }, 2800);
  }

  function stopCameraStream() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    if (refs.video) {
      refs.video.srcObject = null;
    }
    state.cameraReady = false;
  }

  async function startCameraStream() {
    stopCameraStream();
    state.cameraError = null;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      state.cameraLoading = false;
      state.cameraError =
        '此瀏覽器或環境不支援即時相機（需 HTTPS 安全連線或相機裝置），請改用下方「從相簿上傳」功能。';
      syncViewportUI();
      return;
    }

    state.cameraLoading = true;
    syncViewportUI();

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: state.facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      if (destroyed || state.captureMode !== 'camera' || state.sourceImage) {
        mediaStream.getTracks().forEach((t) => t.stop());
        return;
      }

      stream = mediaStream;
      if (refs.video) {
        refs.video.srcObject = mediaStream;
        await refs.video.play().catch(() => {
          // Safari auto-plays once metadata is loaded
        });
      }
      state.cameraReady = true;
    } catch (err) {
      if (destroyed) return;
      const errName = err && err.name ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        state.cameraError =
          '尚未取得相機存取權限，請至瀏覽器設定允許相機，或直接點選「相簿上傳」。';
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        state.cameraError =
          '找不到可用的相機鏡頭，請改用「相簿上傳」選擇照片加印浮水印。';
      } else {
        state.cameraError =
          '無法啟動相機預覽，建議改用「相簿上傳」功能（iPhone 與電腦皆適用）。';
      }
    } finally {
      if (!destroyed) {
        state.cameraLoading = false;
        syncViewportUI();
      }
    }
  }

  function fetchGpsLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      state.geo.loading = false;
      state.geo.error = '此裝置不支援 GPS 定位，請手動輸入地址';
      syncGeoUI();
      return;
    }

    state.geo.loading = true;
    state.geo.error = null;
    syncGeoUI();

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (destroyed) return;
        const { latitude, longitude, accuracy } = pos.coords;
        state.geo = {
          lat: latitude,
          lng: longitude,
          accuracy: Math.round(accuracy),
          loading: false,
          error: null,
        };
        syncGeoUI();
        updateLiveOverlay();
        if (state.sourceImage) renderWatermarkCanvas();

        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 5000);
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
            latitude.toFixed(6)
          )}&lon=${encodeURIComponent(longitude.toFixed(6))}&accept-language=zh-TW`;
          const res = await fetch(url, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
          window.clearTimeout(timer);
          if (!destroyed && res.ok) {
            const data = await res.json();
            const formatted = formatTaiwanAddress(data);
            if (formatted) {
              state.config.addressText = formatted;
              if (refs.addressInput) refs.addressInput.value = formatted;
              updateLiveOverlay();
              if (state.sourceImage) renderWatermarkCanvas();
            }
          }
        } catch {
          // Optional reverse geocode; coordinates already captured and user can edit manually
        }
      },
      (err) => {
        if (destroyed) return;
        const msg =
          err && err.code === 1
            ? '未授予定位權限，可手動填寫地點'
            : '定位逾時或訊號微弱，可重試或手動輸入地址';
        state.geo.loading = false;
        state.geo.error = msg;
        syncGeoUI();
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 15000,
      }
    );
  }

  function renderWatermarkCanvas() {
    const img = state.sourceImage;
    const canvas = refs.canvas;
    if (!img || !canvas) return;

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW <= 0 || srcH <= 0) return;

    const scale = Math.min(1, MAX_CANVAS_DIM / Math.max(srcW, srcH));
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const cfg = state.config;
    const stampTime = getEffectiveTimestamp();
    const coordsText = getCoordsText();

    const lines = [];
    if (cfg.showTimestamp && stampTime.trim()) {
      lines.push({ text: stampTime.trim(), kind: 'time' });
    }
    if (cfg.showLocation) {
      if (cfg.addressText.trim()) {
        lines.push({ text: `📍 ${cfg.addressText.trim()}`, kind: 'location' });
      }
      if (cfg.showCoords && coordsText) {
        lines.push({ text: `GPS ${coordsText}`, kind: 'coords' });
      }
    }
    if (cfg.showPlate && cfg.plateText.trim()) {
      lines.push({ text: `車號 ${cfg.plateText.trim().toUpperCase()}`, kind: 'meta' });
    }
    if (cfg.showNote && cfg.noteText.trim()) {
      lines.push({ text: cfg.noteText.trim(), kind: 'note' });
    }

    if (lines.length > 0) {
      const minSide = Math.min(w, h);
      const unit = Math.max(12, Math.min(34, Math.round(minSide * 0.028)));
      const margin = Math.round(unit * 1.15);
      const padX = Math.round(unit * 0.95);
      const padY = Math.round(unit * 0.8);
      const barW = Math.max(4, Math.round(unit * 0.28));
      const maxBoxWidth = Math.round(w - margin * 2);
      const maxTextWidth = Math.max(
        120,
        maxBoxWidth - padX * 2 - barW - Math.round(unit * 0.6)
      );

      const fontFamily =
        '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

      const measured = [];

      if (cfg.style === 'pro') {
        const badgeSize = Math.max(11, Math.round(unit * 0.72));
        measured.push({
          text: 'COSMOS METER · 藍錶時間相機',
          font: `700 ${badgeSize}px ${fontFamily}`,
          color: '#60A5FA',
          lineHeight: Math.round(badgeSize * 1.45),
        });
      }

      for (const item of lines) {
        let fontSize = unit;
        let fontWeight = '600';
        let color = '#F8FAFC';

        if (item.kind === 'time') {
          fontSize = Math.round(unit * 1.28);
          fontWeight = '800';
          color = '#FFFFFF';
        } else if (item.kind === 'location') {
          fontSize = Math.round(unit * 0.94);
          fontWeight = '600';
          color = '#E2E8F0';
        } else if (item.kind === 'coords') {
          fontSize = Math.round(unit * 0.78);
          fontWeight = '500';
          color = '#94A3B8';
        } else if (item.kind === 'meta') {
          fontSize = Math.round(unit * 0.96);
          fontWeight = '700';
          color = '#93C5FD';
        } else if (item.kind === 'note') {
          fontSize = Math.round(unit * 0.95);
          fontWeight = '600';
          color = '#34D399';
        }

        const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.font = font;
        const wrapped = wrapCanvasText(ctx, item.text, maxTextWidth);
        for (const seg of wrapped) {
          measured.push({
            text: seg,
            font,
            color,
            lineHeight: Math.round(fontSize * 1.38),
          });
        }
      }

      let contentWidth = 0;
      let contentHeight = 0;
      for (const ml of measured) {
        ctx.font = ml.font;
        contentWidth = Math.max(contentWidth, ctx.measureText(ml.text).width);
        contentHeight += ml.lineHeight;
      }

      const innerGap = Math.round(unit * 0.65);
      const boxW = Math.min(
        maxBoxWidth,
        Math.round(contentWidth + padX * 2 + (cfg.style === 'pro' ? barW + innerGap : 0))
      );
      const boxH = Math.round(contentHeight + padY * 2);

      let boxX = margin;
      let boxY = h - margin - boxH;
      if (cfg.position === 'bottom-right') {
        boxX = w - margin - boxW;
        boxY = h - margin - boxH;
      } else if (cfg.position === 'top-left') {
        boxX = margin;
        boxY = margin;
      }

      ctx.save();
      if (cfg.style === 'pro') {
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.round(unit * 0.65));
        ctx.fillStyle = 'rgba(7, 10, 16, 0.80)';
        ctx.fill();
        ctx.lineWidth = Math.max(1, Math.round(unit * 0.08));
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.38)';
        ctx.stroke();

        const barX = boxX + Math.round(padX * 0.72);
        const barY = boxY + padY;
        const barH = Math.max(12, boxH - padY * 2);
        drawRoundedRect(ctx, barX, barY, barW, barH, barW / 2);
        const grad = ctx.createLinearGradient(barX, barY, barX, barY + barH);
        grad.addColorStop(0, '#60A5FA');
        grad.addColorStop(0.5, '#2B7FFF');
        grad.addColorStop(1, '#1D4ED8');
        ctx.fillStyle = grad;
        ctx.fill();

        const textStartX = barX + barW + innerGap;
        let cursorY = boxY + padY;
        ctx.textBaseline = 'top';
        for (const ml of measured) {
          ctx.font = ml.font;
          ctx.fillStyle = ml.color;
          ctx.fillText(ml.text, textStartX, cursorY);
          cursorY += ml.lineHeight;
        }
      } else {
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.round(unit * 0.45));
        ctx.fillStyle = 'rgba(7, 10, 16, 0.34)';
        ctx.fill();

        ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
        ctx.shadowBlur = Math.max(4, Math.round(unit * 0.35));
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = Math.max(1, Math.round(unit * 0.08));

        const textStartX = boxX + padX;
        let cursorY = boxY + padY;
        ctx.textBaseline = 'top';
        for (const ml of measured) {
          ctx.font = ml.font;
          ctx.fillStyle = ml.color;
          ctx.fillText(ml.text, textStartX, cursorY);
          cursorY += ml.lineHeight;
        }
      }
      ctx.restore();
    }

    try {
      state.stampedDataUrl = canvas.toDataURL('image/png');
      if (refs.stampedImg) {
        refs.stampedImg.src = state.stampedDataUrl;
      }
    } catch {
      showFeedback('產生浮水印預覽失敗，請重試');
    }
  }

  function updateLiveOverlay() {
    if (!refs.liveOverlay) return;
    const cfg = state.config;
    const coordsText = getCoordsText();

    refs.liveOverlay.style.left = '';
    refs.liveOverlay.style.right = '';
    refs.liveOverlay.style.top = '';
    refs.liveOverlay.style.bottom = '';
    if (cfg.position === 'bottom-left') {
      refs.liveOverlay.style.left = '12px';
      refs.liveOverlay.style.bottom = '12px';
    } else if (cfg.position === 'bottom-right') {
      refs.liveOverlay.style.right = '12px';
      refs.liveOverlay.style.bottom = '12px';
    } else {
      refs.liveOverlay.style.left = '12px';
      refs.liveOverlay.style.top = '12px';
    }

    const isPro = cfg.style === 'pro';
    const boxStyle = isPro
      ? 'background:rgba(7,10,16,0.78);border:1px solid rgba(96,165,250,0.4);border-radius:10px;padding:8px 11px;display:flex;gap:8px;backdrop-filter:blur(6px);'
      : 'background:rgba(7,10,16,0.34);border-radius:8px;padding:6px 9px;text-shadow:0 1px 4px rgba(0,0,0,0.95);';

    const parts = [];
    if (isPro) {
      parts.push(
        '<span style="font-size:9px;font-weight:700;color:#60A5FA;letter-spacing:0.06em;">COSMOS METER · 藍錶時間相機</span>'
      );
    }
    if (cfg.showTimestamp) {
      parts.push(
        `<span class="tabular-nums" style="font-size:13px;font-weight:800;color:#FFFFFF;">${escapeHtml(
          getEffectiveTimestamp()
        )}</span>`
      );
    }
    if (cfg.showLocation && cfg.addressText.trim()) {
      parts.push(
        `<span style="font-size:11px;color:#E2E8F0;word-break:break-all;">📍 ${escapeHtml(
          cfg.addressText.trim()
        )}</span>`
      );
    }
    if (cfg.showLocation && cfg.showCoords && coordsText) {
      parts.push(
        `<span class="tabular-nums" style="font-size:10px;color:#94A3B8;">GPS ${escapeHtml(
          coordsText
        )}</span>`
      );
    }
    if (cfg.showPlate && cfg.plateText.trim()) {
      parts.push(
        `<span style="font-size:11px;font-weight:700;color:#93C5FD;">車號 ${escapeHtml(
          cfg.plateText.trim().toUpperCase()
        )}</span>`
      );
    }
    if (cfg.showNote && cfg.noteText.trim()) {
      parts.push(
        `<span style="font-size:11px;font-weight:600;color:#34D399;">${escapeHtml(
          cfg.noteText.trim()
        )}</span>`
      );
    }

    if (parts.length === 0) {
      refs.liveOverlay.innerHTML = '';
      return;
    }

    refs.liveOverlay.innerHTML = `
      <div style="${boxStyle}">
        ${
          isPro
            ? '<div style="width:3px;border-radius:99px;background:linear-gradient(180deg,#60A5FA,#2B7FFF,#1D4ED8);flex-shrink:0;"></div>'
            : ''
        }
        <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
          ${parts.join('')}
        </div>
      </div>
    `;
  }

  function syncGeoUI() {
    if (!refs.geoStatus || !refs.btnLocate) return;
    const coords = getCoordsText();
    if (coords) {
      refs.geoStatus.textContent = `座標：${coords}${
        state.geo.accuracy ? ` (±${state.geo.accuracy}m)` : ''
      }`;
    } else {
      refs.geoStatus.textContent = state.geo.error || '尚未取得 GPS 座標';
    }
    refs.btnLocate.disabled = state.geo.loading;
    refs.btnLocateLabel.textContent = state.geo.loading ? '定位中...' : '重新定位';
  }

  function syncStylePositionButtons() {
    refs.styleButtons.forEach((btn) => {
      const active = btn.dataset.style === state.config.style;
      btn.className = `btn ${active ? 'btn-primary' : 'btn-ghost'}`;
    });
    refs.posButtons.forEach((btn) => {
      const active = btn.dataset.pos === state.config.position;
      btn.className = `btn ${active ? 'btn-primary' : 'btn-ghost'}`;
    });
  }

  function syncClockUI() {
    if (!refs.timestampInput || !refs.btnToggleClock) return;
    if (state.config.useLiveClock) {
      refs.timestampInput.value = getEffectiveTimestamp();
      refs.timestampInput.readOnly = true;
      refs.timestampInput.style.opacity = '0.85';
      refs.btnToggleClock.textContent = '即時跳動中 (點此手動編輯)';
    } else {
      refs.timestampInput.readOnly = false;
      refs.timestampInput.style.opacity = '1';
      refs.btnToggleClock.textContent = '改回即時時間';
    }
  }

  function syncViewportUI() {
    const hasPhoto = Boolean(state.sourceImage);

    refs.btnResetPhoto.style.display = hasPhoto ? 'inline-flex' : 'none';
    refs.modeSwitcher.style.display = hasPhoto ? 'none' : 'grid';

    refs.btnModeCamera.className = `btn ${
      state.captureMode === 'camera' ? 'btn-primary' : 'btn-ghost'
    }`;
    refs.btnModeUpload.className = `btn ${
      state.captureMode === 'upload' ? 'btn-primary' : 'btn-ghost'
    }`;

    refs.resultPane.style.display = hasPhoto ? 'block' : 'none';
    refs.cameraPane.style.display = !hasPhoto && state.captureMode === 'camera' ? 'block' : 'none';
    refs.uploadPane.style.display = !hasPhoto && state.captureMode === 'upload' ? 'flex' : 'none';

    if (!hasPhoto && state.captureMode === 'camera') {
      refs.video.style.display = state.cameraReady ? 'block' : 'none';
      refs.video.style.transform = state.facingMode === 'user' ? 'scaleX(-1)' : 'none';
      refs.liveOverlay.style.display = state.cameraReady ? 'block' : 'none';
      refs.cameraFallback.style.display = state.cameraReady ? 'none' : 'flex';

      if (state.cameraLoading) {
        refs.cameraFallback.innerHTML = `
          ${svgIcon('refresh', 26, 'var(--accent-blue-soft, #60a5fa)')}
          <div style="font-size:14px;font-weight:600;">正在啟動相機鏡頭...</div>
        `;
      } else if (!state.cameraReady) {
        refs.cameraFallback.innerHTML = `
          ${svgIcon('alert', 28, 'var(--color-amber, #f59e0b)')}
          <div style="font-size:13px;color:var(--text-secondary, #94a3b8);line-height:1.55;">
            ${escapeHtml(state.cameraError || '相機尚未啟動')}
          </div>
          <div style="display:flex;gap:8px;margin-top:4px;">
            <button type="button" class="btn btn-ghost" data-action="retry-camera" style="padding:8px 12px;font-size:12px;">
              ${svgIcon('refresh', 14)}
              <span>重試相機</span>
            </button>
            <button type="button" class="btn btn-primary" data-action="fallback-upload" style="padding:8px 12px;font-size:12px;">
              ${svgIcon('upload', 14)}
              <span>改用相簿上傳</span>
            </button>
          </div>
        `;
      }

      refs.btnShutter.disabled = !state.cameraReady;
      refs.btnShutter.style.opacity = state.cameraReady ? '1' : '0.45';
      refs.btnShutter.style.background = state.cameraReady
        ? 'linear-gradient(135deg, var(--accent-blue, #2b7fff), #1D4ED8)'
        : 'var(--bg-surface-elevated, #161d2d)';
      refs.btnShutter.style.boxShadow = state.cameraReady
        ? '0 0 22px var(--accent-blue-glow, rgba(43,127,255,0.28))'
        : 'none';
      refs.facingLabel.textContent = state.facingMode === 'environment' ? '後鏡' : '前鏡';
      updateLiveOverlay();
    }
  }

  function handleConfigChanged() {
    refs.timestampWrap.style.display = state.config.showTimestamp ? 'block' : 'none';
    refs.locationWrap.style.display = state.config.showLocation ? 'flex' : 'none';
    refs.plateWrap.style.display = state.config.showPlate ? 'block' : 'none';
    refs.noteWrap.style.display = state.config.showNote ? 'block' : 'none';
    syncStylePositionButtons();
    syncClockUI();
    updateLiveOverlay();
    if (state.sourceImage) {
      renderWatermarkCanvas();
    }
  }

  function handleCaptureShutter() {
    const video = refs.video;
    if (!video || !video.videoWidth || !video.videoHeight) {
      showFeedback('相機畫面尚未就緒，請稍候');
      return;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    if (state.facingMode === 'user') {
      ctx.translate(tempCanvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

    const capturedTime = formatTimestamp(new Date());
    const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.96);
    const img = new window.Image();
    img.onload = () => {
      if (destroyed) return;
      state.config.useLiveClock = false;
      state.config.customTimestamp = capturedTime;
      if (refs.timestampInput) refs.timestampInput.value = capturedTime;
      state.sourceImage = img;
      stopCameraStream();
      syncClockUI();
      syncViewportUI();
      renderWatermarkCanvas();
      showFeedback('已拍攝並套用時間浮水印');
    };
    img.src = dataUrl;
  }

  function handleUploadFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (destroyed) return;
      const stampTime = state.config.useLiveClock
        ? formatTimestamp(new Date())
        : state.config.customTimestamp;
      state.config.useLiveClock = false;
      state.config.customTimestamp = stampTime;
      if (refs.timestampInput) refs.timestampInput.value = stampTime;
      state.sourceImage = img;
      stopCameraStream();
      syncClockUI();
      syncViewportUI();
      renderWatermarkCanvas();
      showFeedback('已載入照片並套用浮水印');
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      if (!destroyed) showFeedback('無法讀取此圖片檔案，請選擇其他照片');
    };
    img.src = objectUrl;
    e.target.value = '';
  }

  function handleResetPhoto() {
    state.sourceImage = null;
    state.stampedDataUrl = null;
    state.config.useLiveClock = true;
    state.config.customTimestamp = formatTimestamp(new Date());
    syncClockUI();
    syncViewportUI();
    if (state.captureMode === 'camera') {
      void startCameraStream();
    }
  }

  function handleDownloadPng() {
    if (!state.stampedDataUrl) return;
    const a = document.createElement('a');
    a.href = state.stampedDataUrl;
    a.download = `藍錶時間相機_${formatFileStamp(new Date())}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showFeedback('已下載 PNG 浮水印照片');
  }

  async function handleSharePhoto() {
    const canvas = refs.canvas;
    if (!canvas || !state.stampedDataUrl) return;

    const fileName = `藍錶時間相機_${formatFileStamp(new Date())}.png`;
    const blob = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    });

    if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const file = new File([blob], fileName, { type: 'image/png' });
      const cfg = state.config;
      const shareData = {
        title: '藍錶時間相機紀錄',
        text: [
          cfg.showTimestamp ? getEffectiveTimestamp() : '',
          cfg.showLocation && cfg.addressText ? cfg.addressText : '',
          cfg.showPlate && cfg.plateText ? `車號 ${cfg.plateText}` : '',
          cfg.showNote && cfg.noteText ? cfg.noteText : '',
        ]
          .filter(Boolean)
          .join('｜'),
        files: [file],
      };

      try {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share(shareData);
          showFeedback('已開啟系統分享');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    handleDownloadPng();
    showFeedback('此瀏覽器不支援直接分享圖片檔，已改為下載 PNG 照片');
  }

  function mount() {
    container.innerHTML = `
      <div style="padding:6px 14px 24px;display:flex;flex-direction:column;gap:14px;">
        <canvas data-ref="canvas" style="display:none;"></canvas>
        <input data-ref="fileInput" type="file" accept="image/*" style="display:none;" />

        <!-- Header + Capture Mode Switcher -->
        <div class="card" style="padding:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:7px;">
                ${svgIcon('camera', 18, 'var(--accent-blue-soft, #60a5fa)')}
                <h2 style="margin:0;font-size:16px;font-weight:700;">時間浮水印相機</h2>
              </div>
              <p style="margin:3px 0 0;font-size:12px;color:var(--text-secondary, #94a3b8);">
                代駕交車、包車留證、收據拍照專用 · 無廣告高清壓印
              </p>
            </div>
            <button type="button" class="btn btn-ghost" data-ref="btnResetPhoto" style="padding:7px 10px;font-size:12px;display:none;">
              ${svgIcon('rotateCcw', 14)}
              <span>重拍 / 換圖</span>
            </button>
          </div>

          <div data-ref="modeSwitcher" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn-primary" data-ref="btnModeCamera" style="padding:10px 12px;font-size:13px;">
              ${svgIcon('camera', 15)}
              <span>即時相機拍攝</span>
            </button>
            <button type="button" class="btn btn-ghost" data-ref="btnModeUpload" style="padding:10px 12px;font-size:13px;">
              ${svgIcon('upload', 15)}
              <span>從相簿選照片</span>
            </button>
          </div>
        </div>

        <!-- Main Viewport Card -->
        <div class="card" style="overflow:hidden;position:relative;background:#05080E;">
          <!-- 1) Stamped Preview Pane -->
          <div data-ref="resultPane" class="animate-fade-in" style="display:none;">
            <div style="position:relative;background:#03050A;">
              <img data-ref="stampedImg" alt="浮水印預覽照片" style="display:block;width:100%;max-height:460px;object-fit:contain;margin:0 auto;" />
              <div style="position:absolute;top:10px;right:10px;background:rgba(16,185,129,0.9);color:#04120B;font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;">
                ${svgIcon('check', 12, '#04120B')}
                <span>浮水印即時套用</span>
              </div>
            </div>
            <div style="padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px solid var(--border-subtle, rgba(148,163,184,0.12));background:var(--bg-surface, #0f1420);">
              <button type="button" class="btn btn-primary" data-ref="btnDownload" style="padding:12px 10px;font-size:14px;">
                ${svgIcon('download', 16)}
                <span>下載照片 (PNG)</span>
              </button>
              <button type="button" class="btn btn-emerald" data-ref="btnShare" style="padding:12px 10px;font-size:14px;">
                ${svgIcon('share', 16)}
                <span>系統分享</span>
              </button>
            </div>
          </div>

          <!-- 2) Live Camera Pane -->
          <div data-ref="cameraPane">
            <div style="position:relative;width:100%;aspect-ratio:4 / 3;background:#04070D;display:flex;align-items:center;justify-content:center;overflow:hidden;">
              <video data-ref="video" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;display:none;"></video>
              <div data-ref="liveOverlay" style="position:absolute;max-width:88%;pointer-events:none;z-index:4;display:none;"></div>
              <div data-ref="cameraFallback" style="padding:20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:320px;"></div>
            </div>

            <div style="padding:12px 16px;background:var(--bg-surface, #0f1420);border-top:1px solid var(--border-subtle, rgba(148,163,184,0.12));display:flex;align-items:center;justify-content:space-between;gap:12px;">
              <button type="button" class="btn btn-ghost" data-ref="btnQuickAlbum" style="padding:10px 12px;font-size:12px;">
                ${svgIcon('image', 16)}
                <span>相簿</span>
              </button>
              <button type="button" data-ref="btnShutter" aria-label="拍攝時間浮水印照片" style="width:60px;height:60px;border-radius:50%;border:3px solid #FFFFFF;background:var(--bg-surface-elevated, #161d2d);cursor:pointer;display:flex;align-items:center;justify-content:center;color:#FFFFFF;opacity:0.45;transition:transform 0.12s ease;">
                ${svgIcon('camera', 24)}
              </button>
              <button type="button" class="btn btn-ghost" data-ref="btnSwitchFacing" style="padding:10px 12px;font-size:12px;">
                ${svgIcon('switchCamera', 16)}
                <span data-ref="facingLabel">後鏡</span>
              </button>
            </div>
          </div>

          <!-- 3) Album Upload Dropzone Pane -->
          <div data-ref="uploadPane" style="display:none;padding:32px 20px;flex-direction:column;align-items:center;text-align:center;gap:12px;background:radial-gradient(circle at 50% 0%, rgba(43,127,255,0.12), rgba(7,10,16,0.95) 70%);">
            <div style="width:56px;height:56px;border-radius:16px;background:var(--accent-blue-subtle, rgba(43,127,255,0.14));border:1px solid var(--border-blue, rgba(43,127,255,0.42));display:flex;align-items:center;justify-content:center;">
              ${svgIcon('upload', 26, 'var(--accent-blue-soft, #60a5fa)')}
            </div>
            <div>
              <div style="font-size:15px;font-weight:700;margin-bottom:4px;">選擇照片或直接拍照上傳</div>
              <div style="font-size:12px;color:var(--text-secondary, #94a3b8);line-height:1.5;">
                支援 iPhone 相簿、拍照及電腦圖檔，載入後可即時調整下方浮水印位置與文字內容
              </div>
            </div>
            <button type="button" class="btn btn-primary" data-ref="btnPickPhoto" style="padding:12px 22px;font-size:14px;margin-top:4px;">
              ${svgIcon('image', 16)}
              <span>選擇相簿照片</span>
            </button>
          </div>
        </div>

        <!-- Feedback Banner -->
        <div data-ref="feedbackBox" class="animate-fade-in" style="display:none;padding:9px 12px;border-radius:var(--radius-md, 14px);background:var(--accent-blue-subtle, rgba(43,127,255,0.14));border:1px solid var(--border-blue, rgba(43,127,255,0.42));color:var(--accent-blue-soft, #60a5fa);font-size:12px;font-weight:600;align-items:center;gap:8px;">
          ${svgIcon('sparkles', 14)}
          <span data-ref="feedbackText"></span>
        </div>

        <!-- Watermark Style & Position Card -->
        <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:13px;font-weight:700;color:var(--text-primary, #f8fafc);">浮水印樣式與位置</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn-primary" data-style="pro" style="padding:9px 10px;font-size:12px;">藍錶專業標籤</button>
            <button type="button" class="btn btn-ghost" data-style="minimal" style="padding:9px 10px;font-size:12px;">簡約透明</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <button type="button" class="btn btn-primary" data-pos="bottom-left" style="padding:8px 6px;font-size:12px;">左下角</button>
            <button type="button" class="btn btn-ghost" data-pos="bottom-right" style="padding:8px 6px;font-size:12px;">右下角</button>
            <button type="button" class="btn btn-ghost" data-pos="top-left" style="padding:8px 6px;font-size:12px;">左上角</button>
          </div>
        </div>

        <!-- Watermark Fields Config Card -->
        <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:14px;">
          <div style="font-size:13px;font-weight:700;">浮水印顯示內容</div>

          <!-- 1. Timestamp -->
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" data-ref="chkTimestamp" checked />
                ${svgIcon('clock', 14, 'var(--accent-blue-soft, #60a5fa)')}
                <span>日期時間</span>
              </label>
              <button type="button" class="btn btn-ghost" data-ref="btnToggleClock" style="padding:4px 9px;font-size:11px;">
                即時跳動中 (點此手動編輯)
              </button>
            </div>
            <div data-ref="timestampWrap">
              <input type="text" class="tabular-nums" data-ref="timestampInput" readonly style="width:100%;padding:9px 11px;font-size:13px;opacity:0.85;" />
            </div>
          </div>

          <!-- 2. GPS & Address -->
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" data-ref="chkLocation" checked />
                ${svgIcon('mapPin', 14, 'var(--color-emerald, #10b981)')}
                <span>GPS 座標與地址</span>
              </label>
              <button type="button" class="btn btn-ghost" data-ref="btnLocate" style="padding:4px 9px;font-size:11px;">
                ${svgIcon('crosshair', 12)}
                <span data-ref="btnLocateLabel">重新定位</span>
              </button>
            </div>
            <div data-ref="locationWrap" style="display:flex;flex-direction:column;gap:6px;">
              <input type="text" data-ref="addressInput" placeholder="輸入或自動帶入拍攝地點（例：台北市信義區市府路45號）" style="width:100%;padding:9px 11px;font-size:13px;" />
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-secondary, #94a3b8);gap:8px;">
                <span class="tabular-nums" data-ref="geoStatus">尚未取得 GPS 座標</span>
                <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;white-space:nowrap;">
                  <input type="checkbox" data-ref="chkCoords" checked />
                  <span>顯示經緯度</span>
                </label>
              </div>
            </div>
          </div>

          <!-- 3. Plate Number -->
          <div style="display:flex;flex-direction:column;gap:6px;">
            <label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">
              <input type="checkbox" data-ref="chkPlate" checked />
              ${svgIcon('car', 14, 'var(--accent-blue-soft, #60a5fa)')}
              <span>車牌號碼</span>
            </label>
            <div data-ref="plateWrap">
              <input type="text" data-ref="plateInput" placeholder="例：TDA-8888" style="width:100%;padding:9px 11px;font-size:13px;" />
            </div>
          </div>

          <!-- 4. Custom Note / Fare -->
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" data-ref="chkNote" checked />
                ${svgIcon('fileText', 14, 'var(--color-amber, #f59e0b)')}
                <span>自訂備註 / 車資</span>
              </label>
              <button type="button" class="btn btn-ghost" data-ref="btnFillLatestFare" style="display:none;padding:4px 9px;font-size:11px;color:var(--color-emerald, #10b981);"></button>
            </div>
            <div data-ref="noteWrap">
              <input type="text" data-ref="noteInput" placeholder="例：實收車資 NT$ 320 · 機場送機留存" style="width:100%;padding:9px 11px;font-size:13px;" />
            </div>
          </div>
        </div>
      </div>
    `;

    const q = (name) => container.querySelector(`[data-ref="${name}"]`);
    refs.canvas = q('canvas');
    refs.fileInput = q('fileInput');
    refs.btnResetPhoto = q('btnResetPhoto');
    refs.modeSwitcher = q('modeSwitcher');
    refs.btnModeCamera = q('btnModeCamera');
    refs.btnModeUpload = q('btnModeUpload');
    refs.resultPane = q('resultPane');
    refs.stampedImg = q('stampedImg');
    refs.btnDownload = q('btnDownload');
    refs.btnShare = q('btnShare');
    refs.cameraPane = q('cameraPane');
    refs.video = q('video');
    refs.liveOverlay = q('liveOverlay');
    refs.cameraFallback = q('cameraFallback');
    refs.btnQuickAlbum = q('btnQuickAlbum');
    refs.btnShutter = q('btnShutter');
    refs.btnSwitchFacing = q('btnSwitchFacing');
    refs.facingLabel = q('facingLabel');
    refs.uploadPane = q('uploadPane');
    refs.btnPickPhoto = q('btnPickPhoto');
    refs.feedbackBox = q('feedbackBox');
    refs.feedbackText = q('feedbackText');
    refs.chkTimestamp = q('chkTimestamp');
    refs.btnToggleClock = q('btnToggleClock');
    refs.timestampWrap = q('timestampWrap');
    refs.timestampInput = q('timestampInput');
    refs.chkLocation = q('chkLocation');
    refs.btnLocate = q('btnLocate');
    refs.btnLocateLabel = q('btnLocateLabel');
    refs.locationWrap = q('locationWrap');
    refs.addressInput = q('addressInput');
    refs.geoStatus = q('geoStatus');
    refs.chkCoords = q('chkCoords');
    refs.chkPlate = q('chkPlate');
    refs.plateWrap = q('plateWrap');
    refs.plateInput = q('plateInput');
    refs.chkNote = q('chkNote');
    refs.btnFillLatestFare = q('btnFillLatestFare');
    refs.noteWrap = q('noteWrap');
    refs.noteInput = q('noteInput');
    refs.styleButtons = Array.from(container.querySelectorAll('[data-style]'));
    refs.posButtons = Array.from(container.querySelectorAll('[data-pos]'));

    // Event bindings
    refs.fileInput.addEventListener('change', handleUploadFile);
    refs.btnResetPhoto.addEventListener('click', handleResetPhoto);
    refs.btnDownload.addEventListener('click', handleDownloadPng);
    refs.btnShare.addEventListener('click', () => void handleSharePhoto());
    refs.btnQuickAlbum.addEventListener('click', () => refs.fileInput.click());
    refs.btnPickPhoto.addEventListener('click', () => refs.fileInput.click());
    refs.btnShutter.addEventListener('click', handleCaptureShutter);

    refs.btnModeCamera.addEventListener('click', () => {
      state.captureMode = 'camera';
      syncViewportUI();
      if (!state.sourceImage) void startCameraStream();
    });

    refs.btnModeUpload.addEventListener('click', () => {
      state.captureMode = 'upload';
      stopCameraStream();
      syncViewportUI();
    });

    refs.btnSwitchFacing.addEventListener('click', () => {
      state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
      if (state.captureMode === 'camera' && !state.sourceImage) {
        void startCameraStream();
      } else {
        syncViewportUI();
      }
    });

    refs.cameraFallback.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'retry-camera') {
        void startCameraStream();
      } else if (btn.dataset.action === 'fallback-upload') {
        state.captureMode = 'upload';
        stopCameraStream();
        syncViewportUI();
        refs.fileInput.click();
      }
    });

    refs.styleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.style = btn.dataset.style;
        handleConfigChanged();
      });
    });

    refs.posButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.position = btn.dataset.pos;
        handleConfigChanged();
      });
    });

    refs.chkTimestamp.addEventListener('change', (e) => {
      state.config.showTimestamp = e.target.checked;
      handleConfigChanged();
    });

    refs.btnToggleClock.addEventListener('click', () => {
      state.config.useLiveClock = !state.config.useLiveClock;
      state.config.customTimestamp = formatTimestamp(new Date());
      refs.timestampInput.value = state.config.customTimestamp;
      handleConfigChanged();
    });

    refs.timestampInput.addEventListener('input', (e) => {
      state.config.useLiveClock = false;
      state.config.customTimestamp = e.target.value;
      handleConfigChanged();
    });

    refs.chkLocation.addEventListener('change', (e) => {
      state.config.showLocation = e.target.checked;
      handleConfigChanged();
    });

    refs.btnLocate.addEventListener('click', fetchGpsLocation);

    refs.addressInput.addEventListener('input', (e) => {
      state.config.addressText = e.target.value;
      handleConfigChanged();
    });

    refs.chkCoords.addEventListener('change', (e) => {
      state.config.showCoords = e.target.checked;
      handleConfigChanged();
    });

    refs.chkPlate.addEventListener('change', (e) => {
      state.config.showPlate = e.target.checked;
      handleConfigChanged();
    });

    refs.plateInput.addEventListener('input', (e) => {
      state.config.plateText = e.target.value;
      handleConfigChanged();
    });

    refs.chkNote.addEventListener('change', (e) => {
      state.config.showNote = e.target.checked;
      handleConfigChanged();
    });

    refs.noteInput.addEventListener('input', (e) => {
      state.config.noteText = e.target.value;
      handleConfigChanged();
    });

    refs.btnFillLatestFare.addEventListener('click', () => {
      if (state.latestFare != null && state.latestFare > 0) {
        state.config.showNote = true;
        state.config.noteText = `實收車資 NT$ ${state.latestFare}`;
        refs.chkNote.checked = true;
        refs.noteInput.value = state.config.noteText;
        handleConfigChanged();
      }
    });

    // Live 1s clock tick
    clockTimer = window.setInterval(() => {
      if (destroyed) return;
      state.now = new Date();
      if (state.config.useLiveClock) {
        if (refs.timestampInput) refs.timestampInput.value = getEffectiveTimestamp();
        if (state.cameraReady && !state.sourceImage) updateLiveOverlay();
        if (state.sourceImage) renderWatermarkCanvas();
      }
    }, 1000);

    initialized = true;
    syncClockUI();
    syncGeoUI();
    syncStylePositionButtons();
    syncViewportUI();
    fetchGpsLocation();
    void startCameraStream();
  }

  function render({ settings, latestFare } = {}) {
    if (destroyed) return;
    const isFirstRender = !initialized;
    if (settings) state.settings = settings;
    state.latestFare = latestFare ?? null;

    if (!initialized) {
      state.config.plateText = (state.settings && state.settings.plateNumber) || '';
      const defaultNote =
        (state.settings && state.settings.defaultWatermarkNote && state.settings.defaultWatermarkNote.trim()) ||
        (state.latestFare != null && state.latestFare > 0 ? `車資 NT$ ${state.latestFare}` : '');
      state.config.noteText = defaultNote;
      mount();
      refs.plateInput.value = state.config.plateText;
      refs.noteInput.value = state.config.noteText;
    } else if (!state.config.plateText && state.settings && state.settings.plateNumber) {
      state.config.plateText = state.settings.plateNumber;
      refs.plateInput.value = state.config.plateText;
      updateLiveOverlay();
      if (state.sourceImage) renderWatermarkCanvas();
    }

    if (refs.btnFillLatestFare) {
      if (state.latestFare != null && state.latestFare > 0) {
        refs.btnFillLatestFare.style.display = 'inline-flex';
        refs.btnFillLatestFare.textContent = `帶入最新車資 NT$ ${state.latestFare}`;
      } else {
        refs.btnFillLatestFare.style.display = 'none';
      }
    }

    if (isFirstRender) {
      updateLiveOverlay();
    }
  }

  function destroy() {
    destroyed = true;
    stopCameraStream();
    if (clockTimer !== null) {
      window.clearInterval(clockTimer);
      clockTimer = null;
    }
    if (feedbackTimer !== null) {
      window.clearTimeout(feedbackTimer);
      feedbackTimer = null;
    }
    container.innerHTML = '';
  }

  return { render, destroy };
}

export default createTimeCameraView;
