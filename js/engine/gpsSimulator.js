import { haversineDistanceM } from './gpsFilter.js';

/**
 * Iconic Taipei route: 台北車站 -> 忠孝東路一至四段 -> 市府/基隆路 -> 台北101 / 信義區 (~5.6 km).
 * Includes cruising (35-46 km/h), red-light stops with GPS drift noise, slow traffic (<5 km/h),
 * and an express burst segment (58 km/h).
 */
const TAIPEI_ROUTE_SEGMENTS = [
  {
    from: [25.0478, 121.5170],
    to: [25.0448, 121.5236],
    speedKmh: 40,
    phase: 'cruising',
    label: '台北車站 → 善導寺（忠孝東路一段）',
  },
  {
    from: [25.0448, 121.5236],
    to: [25.0423, 121.5329],
    speedKmh: 45,
    phase: 'cruising',
    label: '善導寺 → 忠孝新生路口',
    stopAfterSec: 16,
    stopLabel: '忠孝新生路口紅燈停等（GPS 漂移防呆測試）',
  },
  {
    from: [25.0423, 121.5329],
    to: [25.04215, 121.53355],
    speedKmh: 3.2,
    phase: 'slow_traffic',
    label: '忠孝東路三段壅塞慢行（觸發延滯計費）',
  },
  {
    from: [25.04215, 121.53355],
    to: [25.0416, 121.5438],
    speedKmh: 38,
    phase: 'cruising',
    label: '忠孝新生 → 忠孝復興（SOGO）',
  },
  {
    from: [25.0416, 121.5438],
    to: [25.0413, 121.5578],
    speedKmh: 46,
    phase: 'cruising',
    label: '忠孝復興 → 國父紀念館',
    stopAfterSec: 14,
    stopLabel: '光復南路口紅燈停等（GPS 漂移防呆測試）',
  },
  {
    from: [25.0413, 121.5578],
    to: [25.0409, 121.5646],
    speedKmh: 58,
    phase: 'burst',
    label: '國父紀念館 → 台北市政府（快速路段）',
  },
  {
    from: [25.0409, 121.5646],
    to: [25.0360, 121.5673],
    speedKmh: 42,
    phase: 'cruising',
    label: '基隆路一段 → 松壽路（信義商圈）',
  },
  {
    from: [25.0360, 121.5673],
    to: [25.0339, 121.5645],
    speedKmh: 32,
    phase: 'cruising',
    label: '松壽路 → 台北 101 / 信義區終點',
  },
];

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function addGpsJitter(lat, lng, maxRadiusM, rand) {
  const angle = rand() * Math.PI * 2;
  const radiusM = rand() * maxRadiusM;
  const dLat = (radiusM * Math.cos(angle)) / 111320;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const dLng = (radiusM * Math.sin(angle)) / (111320 * Math.max(0.1, cosLat));
  return { lat: lat + dLat, lng: lng + dLng };
}

/**
 * Generates a realistic 1Hz Taipei demo GPS track from Taipei Main Station to Taipei 101 (~5.6 km).
 */
export function generateTaipeiDemoRoute(options = {}) {
  const startTimestamp = options.startTimestamp ?? Date.now();
  const stepSec = Math.max(0.5, options.stepSec ?? 1);
  const rand = createSeededRandom(options.seed ?? 20260301);

  const fixes = [];
  let currentTimeMs = startTimestamp;

  const [startLat, startLng] = TAIPEI_ROUTE_SEGMENTS[0].from;
  fixes.push({
    lat: startLat,
    lng: startLng,
    timestamp: currentTimeMs,
    accuracy: 8,
    speedKmh: 0,
    phase: 'cruising',
    label: TAIPEI_ROUTE_SEGMENTS[0].label,
  });

  for (const seg of TAIPEI_ROUTE_SEGMENTS) {
    const segDistM = haversineDistanceM(
      seg.from[0],
      seg.from[1],
      seg.to[0],
      seg.to[1]
    );
    const speedMps = seg.speedKmh / 3.6;
    const totalSec = Math.max(stepSec, segDistM / Math.max(0.1, speedMps));
    const steps = Math.max(1, Math.round(totalSec / stepSec));

    for (let i = 1; i <= steps; i++) {
      currentTimeMs += Math.round(stepSec * 1000);
      const t = i / steps;
      const baseLat = seg.from[0] + (seg.to[0] - seg.from[0]) * t;
      const baseLng = seg.from[1] + (seg.to[1] - seg.from[1]) * t;

      const jitterRadiusM = seg.phase === 'slow_traffic' ? 0.4 : 1.2;
      const noisy = addGpsJitter(baseLat, baseLng, jitterRadiusM, rand);

      const ripple = 1 + (rand() - 0.5) * 0.16;
      const speedKmh = Math.max(0, Math.round(seg.speedKmh * ripple * 10) / 10);

      fixes.push({
        lat: noisy.lat,
        lng: noisy.lng,
        timestamp: currentTimeMs,
        accuracy: Math.round((6 + rand() * 8) * 10) / 10,
        speedKmh,
        phase: seg.phase,
        label: seg.label,
      });
    }

    if (seg.stopAfterSec && seg.stopAfterSec > 0) {
      const stopSteps = Math.round(seg.stopAfterSec / stepSec);
      const [stopLat, stopLng] = seg.to;
      for (let s = 0; s < stopSteps; s++) {
        currentTimeMs += Math.round(stepSec * 1000);
        const drifted = addGpsJitter(stopLat, stopLng, 2.5, rand);
        fixes.push({
          lat: drifted.lat,
          lng: drifted.lng,
          timestamp: currentTimeMs,
          accuracy: Math.round((9 + rand() * 9) * 10) / 10,
          speedKmh: 0,
          phase: 'red_light',
          label: seg.stopLabel ?? '紅燈停等',
        });
      }
    }
  }

  return fixes;
}

/**
 * Timed playback runner for the Taipei demo route with adjustable speed multiplier (1x / 3x / 5x).
 */
export class TaipeiGpsSimulator {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.stepSec = 1;
    this.cursor = 0;
    this.timerId = null;
    this.speedMultiplier = Math.max(0.5, callbacks.speedMultiplier ?? 1);
    this.fixes = generateTaipeiDemoRoute({
      startTimestamp: Date.now(),
      stepSec: this.stepSec,
    });
  }

  start() {
    this.stop();
    this.cursor = 0;
    this.fixes = generateTaipeiDemoRoute({
      startTimestamp: Date.now(),
      stepSec: this.stepSec,
    });
    if (this.fixes.length > 0) {
      this.callbacks.onFix(this.fixes[0], 0);
      this.cursor = 1;
    }
    this._scheduleLoop();
  }

  pause() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  resume() {
    if (this.timerId !== null) return;
    if (this.cursor >= this.fixes.length) {
      if (typeof this.callbacks.onComplete === 'function') {
        this.callbacks.onComplete();
      }
      return;
    }
    this._scheduleLoop();
  }

  stop() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = Math.max(0.5, multiplier);
    if (this.timerId !== null) {
      this.pause();
      this._scheduleLoop();
    }
  }

  getProgress() {
    return { current: this.cursor, total: this.fixes.length };
  }

  _scheduleLoop() {
    const intervalMs = Math.max(50, Math.round((this.stepSec * 1000) / this.speedMultiplier));
    this.timerId = setInterval(() => {
      if (this.cursor >= this.fixes.length) {
        this.stop();
        if (typeof this.callbacks.onComplete === 'function') {
          this.callbacks.onComplete();
        }
        return;
      }
      const fix = this.fixes[this.cursor];
      this.cursor += 1;
      this.callbacks.onFix(fix, this.stepSec);
    }, intervalMs);
  }
}
