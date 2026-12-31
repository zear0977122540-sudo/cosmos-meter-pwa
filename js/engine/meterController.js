import { calculateFare, isNightTime } from './fareCalculator.js';
import { GpsNoiseFilter, haversineDistanceM } from './gpsFilter.js';
import { TaipeiGpsSimulator } from './gpsSimulator.js';

function buildInitialSurcharges(tariff) {
  return {
    night: isNightTime(new Date(), tariff.nightStartHour, tariff.nightEndHour),
    peak: false,
    springFestival: false,
    baiHui: Boolean(tariff.baiHui && tariff.baiHui.enabled),
    extraFee: 0,
    extraFeeNote: '',
  };
}

function createInitialState(tariff) {
  const surcharges = buildInitialSurcharges(tariff);
  const fare = calculateFare({
    tariff,
    distanceM: 0,
    waitingSec: 0,
    elapsedSec: 0,
    surcharges,
  });

  return {
    status: 'idle',
    startedAt: null,
    endedAt: null,
    elapsedSec: 0,
    movingSec: 0,
    waitingSec: 0,
    distanceM: 0,
    currentSpeedKmh: 0,
    gpsAccuracyM: null,
    gpsSignal: 'good',
    isSimulating: false,
    route: [],
    fare,
    activeTariffId: tariff.id,
    surcharges,
  };
}

function appendRoutePoint(route, next, forceAppend = false) {
  if (route.length === 0 || forceAppend) {
    return [...route, next];
  }
  const last = route[route.length - 1];
  const dist = haversineDistanceM(last.lat, last.lng, next.lat, next.lng);
  if (dist < 1.5 && next.timestamp - last.timestamp < 5000) {
    return route;
  }
  return [...route, next];
}

/**
 * Stateful fare meter engine controller for zero-build ES Module PWA.
 * Manages live GPS watching, anti-drift filtering, Taipei demo simulation,
 * background tab catch-up via Date.now(), Screen Wake Lock, and Web Audio chime.
 */
export class MeterController {
  constructor({ tariff, gpsConfig, soundEnabled = true, wakeLockEnabled = true }) {
    this.tariff = tariff;
    this.gpsConfig = { ...gpsConfig };
    this.soundEnabled = Boolean(soundEnabled);
    this.wakeLockEnabled = Boolean(wakeLockEnabled);

    this.filter = new GpsNoiseFilter(this.gpsConfig);
    this.state = createInitialState(this.tariff);
    this.prevFare = this.state.fare.finalFare;

    this.listeners = new Set();
    this.simulator = null;
    this.watchId = null;
    this.liveTimerId = null;
    this.lastTickMs = Date.now();
    this.lastLiveFixMs = 0;
    this.wakeLockSentinel = null;
    this.audioCtx = null;

    this._onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        if (this.state.status === 'running') {
          if (!this.state.isSimulating) {
            this._syncLiveElapsedClock();
          }
          if (this.wakeLockEnabled) {
            void this._acquireWakeLock();
          }
        }
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  setTariff(tariff) {
    if (!tariff) return;
    const prevId = this.tariff ? this.tariff.id : null;
    this.tariff = tariff;

    const nextSurcharges =
      this.state.status === 'idle' && prevId !== tariff.id
        ? {
            ...this.state.surcharges,
            night: isNightTime(new Date(), tariff.nightStartHour, tariff.nightEndHour),
            baiHui: Boolean(tariff.baiHui && tariff.baiHui.enabled),
          }
        : this.state.surcharges;

    const nextFare = calculateFare({
      tariff: this.tariff,
      distanceM: this.state.distanceM,
      waitingSec: this.state.waitingSec,
      elapsedSec: this.state.elapsedSec,
      surcharges: nextSurcharges,
    });

    this._setState({
      ...this.state,
      activeTariffId: this.tariff.id,
      surcharges: nextSurcharges,
      fare: nextFare,
    });
  }

  updateGpsConfig(cfg) {
    if (!cfg) return;
    this.gpsConfig = { ...cfg };
    this.filter.updateConfig(this.gpsConfig);
  }

  updateOptions({ soundEnabled, wakeLockEnabled } = {}) {
    if (soundEnabled !== undefined) {
      this.soundEnabled = Boolean(soundEnabled);
    }
    if (wakeLockEnabled !== undefined) {
      this.wakeLockEnabled = Boolean(wakeLockEnabled);
      if (this.state.status === 'running' && this.wakeLockEnabled) {
        void this._acquireWakeLock();
      } else if (!this.wakeLockEnabled) {
        void this._releaseWakeLock();
      }
    }
  }

  start() {
    this._stopSimulator();
    this._stopLiveWatch();
    this._stopLiveTimer();
    this.filter.reset();

    const surcharges = { ...this.state.surcharges };
    const startedAt = Date.now();
    this.lastTickMs = startedAt;
    this.lastLiveFixMs = 0;

    const fare = calculateFare({
      tariff: this.tariff,
      distanceM: 0,
      waitingSec: 0,
      elapsedSec: 0,
      surcharges,
    });
    this.prevFare = fare.finalFare;

    this._setState({
      status: 'running',
      startedAt,
      endedAt: null,
      elapsedSec: 0,
      movingSec: 0,
      waitingSec: 0,
      distanceM: 0,
      currentSpeedKmh: 0,
      gpsAccuracyM: null,
      gpsSignal: 'weak',
      isSimulating: false,
      route: [],
      fare,
      activeTariffId: this.tariff.id,
      surcharges,
    });

    this._startLiveWatch();
    this._startLiveTimer();
    if (this.wakeLockEnabled) {
      void this._acquireWakeLock();
    }
  }

  startSimulation(speedMultiplier = 3) {
    this._stopLiveWatch();
    this._stopLiveTimer();
    this._stopSimulator();
    this.filter.reset();

    const surcharges = { ...this.state.surcharges };
    const startedAt = Date.now();

    const fare = calculateFare({
      tariff: this.tariff,
      distanceM: 0,
      waitingSec: 0,
      elapsedSec: 0,
      surcharges,
    });
    this.prevFare = fare.finalFare;

    this._setState({
      status: 'running',
      startedAt,
      endedAt: null,
      elapsedSec: 0,
      movingSec: 0,
      waitingSec: 0,
      distanceM: 0,
      currentSpeedKmh: 0,
      gpsAccuracyM: 8,
      gpsSignal: 'simulating',
      isSimulating: true,
      route: [],
      fare,
      activeTariffId: this.tariff.id,
      surcharges,
    });

    if (this.wakeLockEnabled) {
      void this._acquireWakeLock();
    }

    this.simulator = new TaipeiGpsSimulator({
      speedMultiplier,
      onFix: (fix, stepSec) => this._handleSimulatedFix(fix, stepSec),
      onComplete: () => this.finish(),
    });
    this.simulator.start();
  }

  stopSimulation() {
    this._stopSimulator();
    void this._releaseWakeLock();

    if (!this.state.isSimulating) return;

    if (this.state.distanceM > 0 || this.state.elapsedSec > 0) {
      this._setState({
        ...this.state,
        status: 'finished',
        endedAt: Date.now(),
        currentSpeedKmh: 0,
      });
    } else {
      const initial = createInitialState(this.tariff);
      this.prevFare = initial.fare.finalFare;
      this._setState(initial);
    }
  }

  pause() {
    if (this.state.status !== 'running') return;
    if (this.state.isSimulating) {
      if (this.simulator) {
        this.simulator.pause();
      }
    } else {
      this._syncLiveElapsedClock();
      this._stopLiveTimer();
    }
    void this._releaseWakeLock();

    this._setState({
      ...this.state,
      status: 'paused',
      currentSpeedKmh: 0,
    });
  }

  resume() {
    if (this.state.status !== 'paused') return;
    this._setState({
      ...this.state,
      status: 'running',
    });

    if (this.state.isSimulating) {
      if (this.simulator) {
        this.simulator.resume();
      }
    } else {
      this.lastTickMs = Date.now();
      this._startLiveTimer();
    }

    if (this.wakeLockEnabled) {
      void this._acquireWakeLock();
    }
  }

  finish() {
    this._stopLiveWatch();
    this._stopLiveTimer();
    this._stopSimulator();
    void this._releaseWakeLock();

    if (this.state.status === 'idle') return;
    this._setState({
      ...this.state,
      status: 'finished',
      endedAt: Date.now(),
      currentSpeedKmh: 0,
    });
  }

  reset() {
    this._stopLiveWatch();
    this._stopLiveTimer();
    this._stopSimulator();
    void this._releaseWakeLock();
    this.filter.reset();

    const initial = createInitialState(this.tariff);
    this.prevFare = initial.fare.finalFare;
    this._setState(initial);
  }

  toggleSurcharge(key) {
    const allowed = ['night', 'peak', 'springFestival', 'baiHui'];
    if (!allowed.includes(key)) return;

    const nextSurcharges = {
      ...this.state.surcharges,
      [key]: !this.state.surcharges[key],
    };
    const fare = calculateFare({
      tariff: this.tariff,
      distanceM: this.state.distanceM,
      waitingSec: this.state.waitingSec,
      elapsedSec: this.state.elapsedSec,
      surcharges: nextSurcharges,
    });

    this._setState({
      ...this.state,
      surcharges: nextSurcharges,
      fare,
    });
  }

  setExtraFee(amount, note) {
    const safeAmount = Math.max(0, Math.round(amount || 0));
    const nextSurcharges = {
      ...this.state.surcharges,
      extraFee: safeAmount,
      extraFeeNote:
        note !== undefined
          ? note
          : safeAmount === 0
            ? ''
            : this.state.surcharges.extraFeeNote,
    };

    const fare = calculateFare({
      tariff: this.tariff,
      distanceM: this.state.distanceM,
      waitingSec: this.state.waitingSec,
      elapsedSec: this.state.elapsedSec,
      surcharges: nextSurcharges,
    });

    this._setState({
      ...this.state,
      surcharges: nextSurcharges,
      fare,
    });
  }

  buildTripRecord(meta = {}) {
    const current = this.state;
    const now = Date.now();
    const id = `trip_${now}_${Math.random().toString(36).slice(2, 8)}`;

    return {
      id,
      source: 'meter',
      startedAt: current.startedAt ?? now,
      endedAt: current.endedAt ?? now,
      tariffId: this.tariff.id,
      tariffName: this.tariff.name,
      category: this.tariff.category,
      distanceM: Math.round(current.distanceM),
      elapsedSec: Math.round(current.elapsedSec),
      waitingSec: Math.round(current.waitingSec),
      fare: { ...current.fare },
      surcharges: { ...current.surcharges },
      startAddress:
        meta.startAddress ?? (current.isSimulating ? '台北車站（模擬起點）' : ''),
      endAddress:
        meta.endAddress ??
        (current.isSimulating ? '台北 101 / 信義區（模擬終點）' : ''),
      route: [...current.route],
      note: meta.note ?? '',
      plateNumber: meta.plateNumber,
    };
  }

  destroy() {
    this._stopLiveWatch();
    this._stopLiveTimer();
    this._stopSimulator();
    void this._releaseWakeLock();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.listeners.clear();
  }

  _setState(nextState) {
    const prevFare = this.prevFare;
    this.state = nextState;

    if (
      nextState.status === 'running' &&
      this.soundEnabled &&
      nextState.fare.finalFare > prevFare
    ) {
      this._playFareJumpChime();
    }
    this.prevFare = nextState.fare.finalFare;

    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error('[MeterController] subscriber error:', err);
      }
    }
  }

  _handleSimulatedFix(fix, stepSec) {
    if (this.state.status !== 'running' || !this.state.isSimulating) {
      return;
    }

    const result = this.filter.process({
      lat: fix.lat,
      lng: fix.lng,
      timestamp: fix.timestamp,
      accuracy: fix.accuracy,
      speedKmh: fix.speedKmh,
    });

    const prev = this.state;
    const distanceM = result.accepted
      ? prev.distanceM + result.deltaDistanceM
      : prev.distanceM;
    const speedKmh = result.accepted ? result.speedKmh : prev.currentSpeedKmh;
    const isWaiting = speedKmh < this.tariff.delaySpeedKmh;

    const elapsedSec = prev.elapsedSec + stepSec;
    const waitingSec =
      stepSec > 0 && isWaiting ? prev.waitingSec + stepSec : prev.waitingSec;
    const movingSec =
      stepSec > 0 && !isWaiting ? prev.movingSec + stepSec : prev.movingSec;

    const route = result.accepted
      ? appendRoutePoint(
          prev.route,
          result.point,
          prev.route.length === 0 || result.deltaDistanceM > 0
        )
      : prev.route;

    const fare = calculateFare({
      tariff: this.tariff,
      distanceM,
      waitingSec,
      elapsedSec,
      surcharges: prev.surcharges,
    });

    this._setState({
      ...prev,
      elapsedSec,
      waitingSec,
      movingSec,
      distanceM,
      currentSpeedKmh: speedKmh,
      gpsAccuracyM: Math.round(fix.accuracy),
      gpsSignal: 'simulating',
      route,
      fare,
    });
  }

  _syncLiveElapsedClock() {
    const now = Date.now();
    const deltaSec = Math.max(0, (now - this.lastTickMs) / 1000);
    if (deltaSec <= 0) return;
    this.lastTickMs = now;

    if (this.state.status !== 'running' || this.state.isSimulating) {
      return;
    }

    const prev = this.state;
    const gpsStale =
      this.lastLiveFixMs > 0 && now - this.lastLiveFixMs > 12000;
    const effectiveSpeed = gpsStale ? 0 : prev.currentSpeedKmh;
    const isWaiting = effectiveSpeed < this.tariff.delaySpeedKmh;

    const elapsedSec = prev.elapsedSec + deltaSec;
    const waitingSec = isWaiting ? prev.waitingSec + deltaSec : prev.waitingSec;
    const movingSec = isWaiting ? prev.movingSec : prev.movingSec + deltaSec;

    const fare = calculateFare({
      tariff: this.tariff,
      distanceM: prev.distanceM,
      waitingSec,
      elapsedSec,
      surcharges: prev.surcharges,
    });

    this._setState({
      ...prev,
      elapsedSec,
      waitingSec,
      movingSec,
      currentSpeedKmh: effectiveSpeed,
      gpsSignal: gpsStale ? 'lost' : prev.gpsSignal,
      fare,
    });
  }

  _startLiveTimer() {
    this._stopLiveTimer();
    this.lastTickMs = Date.now();
    this.liveTimerId = setInterval(() => this._syncLiveElapsedClock(), 1000);
  }

  _stopLiveTimer() {
    if (this.liveTimerId !== null) {
      clearInterval(this.liveTimerId);
      this.liveTimerId = null;
    }
  }

  _startLiveWatch() {
    this._stopLiveWatch();
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this._setState({ ...this.state, gpsSignal: 'lost' });
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, speed } = position.coords;
        const timestamp = position.timestamp || Date.now();
        this.lastLiveFixMs = Date.now();

        const signal = accuracy <= 20 ? 'good' : 'weak';
        const result = this.filter.process({
          lat: latitude,
          lng: longitude,
          timestamp,
          accuracy,
          speedMps: speed,
        });

        const prev = this.state;
        if (prev.status !== 'running' || prev.isSimulating || !result.accepted) {
          this._setState({
            ...prev,
            gpsAccuracyM: Math.round(accuracy),
            gpsSignal: signal,
          });
          return;
        }

        const distanceM = prev.distanceM + result.deltaDistanceM;
        const route = appendRoutePoint(
          prev.route,
          result.point,
          prev.route.length === 0 || result.deltaDistanceM > 0
        );

        const fare = calculateFare({
          tariff: this.tariff,
          distanceM,
          waitingSec: prev.waitingSec,
          elapsedSec: prev.elapsedSec,
          surcharges: prev.surcharges,
        });

        this._setState({
          ...prev,
          distanceM,
          currentSpeedKmh: result.speedKmh,
          gpsAccuracyM: Math.round(accuracy),
          gpsSignal: signal,
          route,
          fare,
        });
      },
      () => {
        if (!this.state.isSimulating) {
          this._setState({ ...this.state, gpsSignal: 'lost' });
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 10000,
      }
    );
  }

  _stopLiveWatch() {
    if (
      this.watchId !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  _stopSimulator() {
    if (this.simulator) {
      this.simulator.stop();
      this.simulator = null;
    }
  }

  async _acquireWakeLock() {
    if (!this.wakeLockEnabled) return;
    if (typeof navigator === 'undefined' || !navigator.wakeLock) return;
    try {
      if (this.wakeLockSentinel && !this.wakeLockSentinel.released) return;
      this.wakeLockSentinel = await navigator.wakeLock.request('screen');
    } catch {
      // Gracefully ignore unsupported or denied wake lock
    }
  }

  async _releaseWakeLock() {
    if (this.wakeLockSentinel) {
      try {
        await this.wakeLockSentinel.release();
      } catch {
        // Ignore release errors
      }
      this.wakeLockSentinel = null;
    }
  }

  _playFareJumpChime() {
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      // Ignore audio failures on headless or restricted environments
    }
  }
}
