const EARTH_RADIUS_M = 6371000;

/**
 * Great-circle distance between two WGS-84 coordinates in meters using the Haversine formula.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number}
 */
export function haversineDistanceM(lat1, lng1, lat2, lng2) {
  if (lat1 === lat2 && lng1 === lng2) {
    return 0;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const radLat1 = toRad(lat1);
  const radLat2 = toRad(lat2);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(radLat1) * Math.cos(radLat2) * sinHalfLng * sinHalfLng;

  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));
  return EARTH_RADIUS_M * c;
}

/**
 * Computes the Cosmos Meter low-speed verification threshold in km/h.
 * Example: 7m / 2s => 3.5 m/s => 12.6 km/h.
 * @param {number} distanceM
 * @param {number} windowSec
 * @returns {number}
 */
export function computeLowSpeedThresholdKmh(distanceM, windowSec) {
  if (!Number.isFinite(distanceM) || !Number.isFinite(windowSec)) {
    return 0;
  }
  if (distanceM <= 0 || windowSec <= 0) {
    return 0;
  }
  return Math.round(((distanceM / windowSec) * 3.6) * 100) / 100;
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Anti-drift & anti-jitter GPS filter inspired by Cosmos Meter (藍錶) v3.3.3:
 * 1. Rejects low-accuracy fixes (> maxAccuracyM).
 * 2. Rejects impossible teleport spikes (> maxJumpSpeedKmh) before median buffering.
 * 3. Applies a sliding median filter (medianWindowSize) to suppress GPS scatter.
 * 4. Suppresses stationary drift using net displacement over lowSpeedWindowSec
 *    and stationaryTimeoutSec so parked/red-light jitter adds 0m phantom mileage.
 */
export class GpsNoiseFilter {
  constructor(config) {
    this.config = { ...config };
    this.rawWindow = [];
    this.recentFiltered = [];
    this.lastRawValid = null;
    this.lastCommitted = null;
    this.stationaryAnchor = null;
    this.lowSpeedSince = null;
    this.isMovingState = false;
    this.lastSpeedKmh = 0;
  }

  updateConfig(next) {
    this.config = { ...next };
    const maxLen = Math.max(1, Math.round(this.config.medianWindowSize));
    if (this.rawWindow.length > maxLen) {
      this.rawWindow = this.rawWindow.slice(-maxLen);
    }
  }

  getConfig() {
    return { ...this.config };
  }

  reset() {
    this.rawWindow = [];
    this.recentFiltered = [];
    this.lastRawValid = null;
    this.lastCommitted = null;
    this.stationaryAnchor = null;
    this.lowSpeedSince = null;
    this.isMovingState = false;
    this.lastSpeedKmh = 0;
  }

  process(fix) {
    const fallbackPoint = {
      lat: fix.lat,
      lng: fix.lng,
      timestamp: fix.timestamp,
      accuracy: fix.accuracy,
      speedKmh: 0,
      filtered: false,
    };

    // 1. Validate numbers & accuracy threshold
    if (
      !Number.isFinite(fix.lat) ||
      !Number.isFinite(fix.lng) ||
      !Number.isFinite(fix.timestamp) ||
      !Number.isFinite(fix.accuracy) ||
      fix.accuracy < 0 ||
      fix.accuracy > this.config.maxAccuracyM
    ) {
      return {
        accepted: false,
        point: fallbackPoint,
        deltaDistanceM: 0,
        speedKmh: this.lastSpeedKmh,
        isMoving: this.isMovingState,
        reason: 'low_accuracy',
      };
    }

    // 2. Reject out-of-order / duplicate timestamps
    if (this.lastRawValid && fix.timestamp <= this.lastRawValid.timestamp) {
      return {
        accepted: false,
        point: fallbackPoint,
        deltaDistanceM: 0,
        speedKmh: this.lastSpeedKmh,
        isMoving: this.isMovingState,
        reason: 'stale_timestamp',
      };
    }

    // 3. Reject teleport spikes before letting them pollute the median buffer
    if (this.lastRawValid) {
      const dtSec = (fix.timestamp - this.lastRawValid.timestamp) / 1000;
      const rawDistM = haversineDistanceM(
        this.lastRawValid.lat,
        this.lastRawValid.lng,
        fix.lat,
        fix.lng
      );
      const impliedSpeedKmh = dtSec > 0 ? (rawDistM / dtSec) * 3.6 : Infinity;

      if (impliedSpeedKmh > this.config.maxJumpSpeedKmh) {
        return {
          accepted: false,
          point: fallbackPoint,
          deltaDistanceM: 0,
          speedKmh: this.lastSpeedKmh,
          isMoving: this.isMovingState,
          reason: 'teleport_spike',
        };
      }

      // Reset median buffer after a long GPS gap (e.g. tunnel) with valid speed
      if (dtSec >= Math.max(10, this.config.stationaryTimeoutSec * 2) && rawDistM > 50) {
        this.rawWindow = [];
      }
    }

    this.lastRawValid = {
      lat: fix.lat,
      lng: fix.lng,
      timestamp: fix.timestamp,
    };

    // 4. Sliding median coordinate filter
    const windowSize = Math.max(1, Math.round(this.config.medianWindowSize));
    this.rawWindow.push({ lat: fix.lat, lng: fix.lng });
    if (this.rawWindow.length > windowSize) {
      this.rawWindow.shift();
    }

    const filteredLat =
      this.rawWindow.length === 1
        ? fix.lat
        : median(this.rawWindow.map((p) => p.lat));
    const filteredLng =
      this.rawWindow.length === 1
        ? fix.lng
        : median(this.rawWindow.map((p) => p.lng));

    const currentSample = {
      lat: filteredLat,
      lng: filteredLng,
      timestamp: fix.timestamp,
    };

    this.recentFiltered.push(currentSample);
    const maxHistoryMs = Math.max(
      this.config.lowSpeedWindowSec * 2000,
      this.config.stationaryTimeoutSec * 2000,
      10000
    );
    while (
      this.recentFiltered.length > 2 &&
      fix.timestamp - this.recentFiltered[0].timestamp > maxHistoryMs
    ) {
      this.recentFiltered.shift();
    }

    // First accepted fix establishes the starting anchor
    if (!this.lastCommitted) {
      this.lastCommitted = currentSample;
      this.stationaryAnchor = currentSample;
      this.lowSpeedSince = fix.timestamp;
      this.isMovingState = false;
      this.lastSpeedKmh = 0;

      const point = {
        lat: filteredLat,
        lng: filteredLng,
        timestamp: fix.timestamp,
        accuracy: fix.accuracy,
        speedKmh: 0,
        filtered: this.rawWindow.length > 1,
      };
      return {
        accepted: true,
        point,
        deltaDistanceM: 0,
        speedKmh: 0,
        isMoving: false,
      };
    }

    // 5. Evaluate displacement over lowSpeedWindowSec
    const windowRef = this._findWindowReference(fix.timestamp);
    const windowDtSec = Math.max(0.001, (fix.timestamp - windowRef.timestamp) / 1000);
    const windowDistM = haversineDistanceM(
      windowRef.lat,
      windowRef.lng,
      filteredLat,
      filteredLng
    );
    const windowSpeedKmh = (windowDistM / windowDtSec) * 3.6;
    const lowSpeedThresholdKmh = computeLowSpeedThresholdKmh(
      this.config.lowSpeedDistanceM,
      this.config.lowSpeedWindowSec
    );

    const meetsLowSpeedGate =
      windowDistM >= this.config.lowSpeedDistanceM &&
      windowSpeedKmh >= lowSpeedThresholdKmh * 0.95;

    let deltaDistanceM = 0;
    let speedKmh = 0;

    if (meetsLowSpeedGate) {
      const origin = this.stationaryAnchor ?? this.lastCommitted;
      const stepDistM = haversineDistanceM(
        origin.lat,
        origin.lng,
        filteredLat,
        filteredLng
      );
      const stepDtSec = Math.max(0.001, (fix.timestamp - origin.timestamp) / 1000);
      const stepSpeedKmh = (stepDistM / stepDtSec) * 3.6;

      if (stepSpeedKmh <= this.config.maxJumpSpeedKmh) {
        deltaDistanceM = stepDistM;
        speedKmh = Math.round(windowSpeedKmh * 10) / 10;
        this.lastCommitted = currentSample;
      }

      this.stationaryAnchor = null;
      this.lowSpeedSince = null;
      this.isMovingState = true;
    } else {
      if (!this.stationaryAnchor) {
        this.stationaryAnchor = this.lastCommitted;
      }
      if (this.lowSpeedSince === null) {
        this.lowSpeedSince = fix.timestamp;
      }

      const netFromAnchorM = haversineDistanceM(
        this.stationaryAnchor.lat,
        this.stationaryAnchor.lng,
        filteredLat,
        filteredLng
      );
      const anchorDtSec = Math.max(
        0.001,
        (fix.timestamp - this.stationaryAnchor.timestamp) / 1000
      );
      const lowSpeedElapsedSec = (fix.timestamp - this.lowSpeedSince) / 1000;

      if (netFromAnchorM >= this.config.lowSpeedDistanceM) {
        // Real slow-crawl movement (e.g. heavy traffic < 5 km/h)
        const crawlSpeedKmh = (netFromAnchorM / anchorDtSec) * 3.6;
        deltaDistanceM = netFromAnchorM;
        speedKmh = Math.round(Math.min(crawlSpeedKmh, lowSpeedThresholdKmh) * 10) / 10;
        this.lastCommitted = currentSample;
        this.stationaryAnchor = currentSample;
        this.lowSpeedSince = fix.timestamp;
        this.isMovingState = true;
      } else if (lowSpeedElapsedSec >= this.config.stationaryTimeoutSec) {
        // Confirmed stationary: suppress drift mileage & clamp speed to 0
        deltaDistanceM = 0;
        speedKmh = 0;
        this.isMovingState = false;
      } else {
        // Deceleration / waiting grace window: hold anchor, emit 0 phantom distance
        deltaDistanceM = 0;
        speedKmh = this.isMovingState
          ? Math.round(Math.min(windowSpeedKmh, lowSpeedThresholdKmh) * 10) / 10
          : 0;
        if (speedKmh < 1) {
          speedKmh = 0;
          this.isMovingState = false;
        }
      }
    }

    this.lastSpeedKmh = speedKmh;

    const point = {
      lat: filteredLat,
      lng: filteredLng,
      timestamp: fix.timestamp,
      accuracy: fix.accuracy,
      speedKmh,
      filtered: this.rawWindow.length > 1,
    };

    return {
      accepted: true,
      point,
      deltaDistanceM,
      speedKmh,
      isMoving: this.isMovingState,
    };
  }

  _findWindowReference(nowMs) {
    const targetMs = nowMs - this.config.lowSpeedWindowSec * 1000;
    let best = this.recentFiltered[0];
    let bestDiff = Math.abs(best.timestamp - targetMs);

    for (let i = 1; i < this.recentFiltered.length - 1; i++) {
      const candidate = this.recentFiltered[i];
      const diff = Math.abs(candidate.timestamp - targetMs);
      if (diff <= bestDiff) {
        best = candidate;
        bestDiff = diff;
      }
    }

    return best;
  }
}
