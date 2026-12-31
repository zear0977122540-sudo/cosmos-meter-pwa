export const DEFAULT_SURCHARGES = {
  night: false,
  peak: false,
  springFestival: false,
  baiHui: false,
  extraFee: 0,
  extraFeeNote: '',
};

const EPSILON = 1e-6;

/**
 * Computes progressive staged distance surcharges for long-distance / designated-driver tiers.
 *
 * Example:
 * - tiers: [{ afterKm: 30, extraPerKm: 10 }], distance = 35 km => (35 - 30) * 10 = 50
 * - tiers: [{ afterKm: 10, extraPerKm: 10 }, { afterKm: 30, extraPerKm: 20 }], distance = 35 km
 *   => (30 - 10) * 10 + (35 - 30) * 20 = 200 + 100 = 300
 */
function calculateStagedFare(distanceM, tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0 || distanceM <= 0) {
    return 0;
  }

  const distanceKm = distanceM / 1000;
  const sorted = [...tiers]
    .filter(
      (t) =>
        t &&
        Number.isFinite(t.afterKm) &&
        Number.isFinite(t.extraPerKm) &&
        t.extraPerKm > 0
    )
    .sort((a, b) => a.afterKm - b.afterKm);

  let total = 0;
  for (let i = 0; i < sorted.length; i++) {
    const startKm = Math.max(0, sorted[i].afterKm);
    if (distanceKm <= startKm) {
      break;
    }
    const endKm =
      i + 1 < sorted.length
        ? Math.min(distanceKm, Math.max(startKm, sorted[i + 1].afterKm))
        : distanceKm;
    const bracketKm = Math.max(0, endKm - startKm);
    total += bracketKm * sorted[i].extraPerKm;
  }

  return Math.round(total);
}

/**
 * Calculates full itemized fare breakdown according to Taiwan taxi / designated-driver rules.
 *
 * 百回機制 (Bai-Hui Rebate) exact formula:
 * When `surcharges.baiHui && tariff.baiHui.enabled && subtotal >= tariff.baiHui.minFareForRebate`:
 *   1. `afterFixed = Math.max(0, subtotal - Math.max(0, tariff.baiHui.fixedRebate))`
 *   2. If `tariff.baiHui.roundToHundred` is true:
 *        `finalFare = Math.floor(afterFixed / 100) * 100`
 *      Else:
 *        `finalFare = afterFixed`
 *   3. `baiHuiRebate = subtotal - finalFare`
 */
export function calculateFare(params) {
  const { tariff, surcharges = DEFAULT_SURCHARGES } = params;
  const distanceM = Math.max(0, params.distanceM || 0);
  const waitingSec = Math.max(0, params.waitingSec || 0);
  const elapsedSec = Math.max(0, params.elapsedSec || 0);

  const baseFare = Math.max(0, tariff.baseFare || 0);

  // Distance fare (applies to 'hybrid' and 'distance')
  let distanceFare = 0;
  if (
    tariff.billingMode !== 'time' &&
    tariff.stepDistanceM > 0 &&
    distanceM > tariff.baseDistanceM
  ) {
    const excessM = distanceM - tariff.baseDistanceM;
    const steps = Math.floor((excessM + EPSILON) / tariff.stepDistanceM);
    distanceFare = steps * Math.max(0, tariff.stepDistanceFare);
  }

  // Delay / Time fare
  let delayFare = 0;
  if (tariff.billingMode === 'hybrid' && tariff.delayIntervalSec > 0 && waitingSec > 0) {
    const delaySteps = Math.floor((waitingSec + EPSILON) / tariff.delayIntervalSec);
    delayFare = delaySteps * Math.max(0, tariff.delayFare);
  } else if (tariff.billingMode === 'time' && tariff.delayIntervalSec > 0 && elapsedSec > 0) {
    const timeSteps = Math.floor((elapsedSec + EPSILON) / tariff.delayIntervalSec);
    delayFare = timeSteps * Math.max(0, tariff.delayFare);
  }

  // Staged long-distance tier surcharges
  const stagedFare =
    tariff.billingMode !== 'time'
      ? calculateStagedFare(distanceM, tariff.stagedTiers)
      : 0;

  // Surcharges
  const nightFare = surcharges.night ? Math.max(0, tariff.nightSurcharge || 0) : 0;

  const meteredCore = baseFare + distanceFare + delayFare + stagedFare;
  const peakExtra =
    surcharges.peak && tariff.peakMultiplier > 1
      ? Math.round(meteredCore * (tariff.peakMultiplier - 1))
      : 0;

  const springFestivalFare = surcharges.springFestival
    ? Math.max(0, tariff.springFestivalSurcharge || 0)
    : 0;

  const extraFee = Math.max(0, Math.round(surcharges.extraFee || 0));

  const subtotal =
    baseFare +
    distanceFare +
    delayFare +
    stagedFare +
    nightFare +
    peakExtra +
    springFestivalFare +
    extraFee;

  // 百回機制 (Bai-Hui Rebate)
  let baiHuiRebate = 0;
  let finalFare = subtotal;
  const baiHui = tariff.baiHui;

  if (
    surcharges.baiHui &&
    baiHui &&
    baiHui.enabled &&
    subtotal >= baiHui.minFareForRebate
  ) {
    const fixedRebate = Math.max(0, baiHui.fixedRebate || 0);
    const afterFixed = Math.max(0, subtotal - fixedRebate);
    finalFare = baiHui.roundToHundred
      ? Math.floor(afterFixed / 100) * 100
      : afterFixed;
    baiHuiRebate = subtotal - finalFare;
  }

  return {
    baseFare,
    distanceFare,
    delayFare,
    stagedFare,
    nightFare,
    peakExtra,
    springFestivalFare,
    extraFee,
    baiHuiRebate,
    subtotal,
    finalFare,
  };
}

/**
 * Checks whether a given Date falls inside the configured night surcharge window.
 * Properly handles overnight spans such as 23:00 -> 06:00.
 */
export function isNightTime(date, startHour, endHour) {
  const start = ((startHour % 24) + 24) % 24;
  const end = ((endHour % 24) + 24) % 24;
  if (start === end) {
    return false;
  }
  const hour = date.getHours();
  if (start > end) {
    return hour >= start || hour < end;
  }
  return hour >= start && hour < end;
}

/**
 * Estimates fare for a planned route (used by DispatchView 報分試算).
 * Models realistic Taiwan urban traffic-light / congestion waiting time from
 * distance and estimated travel duration.
 */
export function estimateRouteFare(
  tariff,
  distanceKm,
  estimatedMinutes,
  surcharges = DEFAULT_SURCHARGES
) {
  const safeDistanceKm = Math.max(0, distanceKm || 0);
  const safeMinutes = Math.max(0, estimatedMinutes || 0);
  const distanceM = safeDistanceKm * 1000;
  const elapsedSec = safeMinutes * 60;

  let waitingSec = 0;
  if (elapsedSec > 0) {
    if (safeDistanceKm <= 0) {
      waitingSec = elapsedSec;
    } else {
      const avgSpeedKmh = safeDistanceKm / (safeMinutes / 60);
      if (avgSpeedKmh <= Math.max(1, tariff.delaySpeedKmh || 5)) {
        waitingSec = elapsedSec;
      } else {
        const freeFlowSec = (safeDistanceKm / 36) * 3600;
        const congestionExcessSec = Math.max(0, elapsedSec - freeFlowSec);
        waitingSec = Math.round(Math.min(elapsedSec * 0.65, congestionExcessSec * 0.45));
      }
    }
  }

  return calculateFare({
    tariff,
    distanceM,
    waitingSec,
    elapsedSec,
    surcharges,
  });
}
