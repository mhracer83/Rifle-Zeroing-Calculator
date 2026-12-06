// @ts-check
import { findZeroAngle, simulateTrajectory } from './trajectory.js';
import { findHighestSample } from './trajectoryAnalysis.js';
import { METERS_PER_YARD, metersToYards, yardsToMeters } from './units.js';

/** @typedef {import('./trajectory.js').ShotConditions} ShotConditions */

/**
 * @typedef {object} PointBlankBand
 * @property {number | null} nearYards Where the bullet first rises into the vital zone.
 * @property {number | null} farYards Where it drops out again; null if not within the limit.
 * @property {number} peakHeightM Highest point above the line of sight.
 */

/**
 * @typedef {object} BestHuntingZero
 * @property {number} zeroYards
 * @property {PointBlankBand} band
 */

const BEST_ZERO_MIN_YARDS = 10;
const BEST_ZERO_MAX_YARDS = 800;
// Bisection steps; 22 halvings of the 790 yd span resolves well under a yard.
const BEST_ZERO_SEARCH_ITERATIONS = 22;
const BEST_ZERO_BAND_LIMIT_YARDS = 1500;

/**
 * @param {ShotConditions} conditions
 * @param {number} launchAngleRad
 * @param {number} rangeYards
 */
function simulateEveryYard(conditions, launchAngleRad, rangeYards) {
  return simulateTrajectory(conditions, launchAngleRad, yardsToMeters(rangeYards), { sampleIntervalM: METERS_PER_YARD })
    .samples;
}

/**
 * Range over which the bullet stays within ± the vital radius of the aim point.
 * @param {ShotConditions} conditions
 * @param {number} launchAngleRad
 * @param {number} vitalRadiusM
 * @param {number} limitYards How far to look.
 * @returns {PointBlankBand}
 */
export function findPointBlankBand(conditions, launchAngleRad, vitalRadiusM, limitYards) {
  const samples = simulateEveryYard(conditions, launchAngleRad, limitYards);
  let entryM = null;
  let exitM = null;
  for (const sample of samples) {
    if (entryM === null && sample.heightM >= -vitalRadiusM) entryM = sample.rangeM;
    if (entryM !== null && sample.heightM < -vitalRadiusM) {
      exitM = sample.rangeM;
      break;
    }
  }
  return {
    nearYards: entryM === null ? null : metersToYards(entryM),
    farYards: exitM === null ? null : metersToYards(exitM),
    peakHeightM: findHighestSample(samples)?.heightM ?? -Infinity,
  };
}

/**
 * @param {ShotConditions} conditions
 * @param {number} launchAngleRad
 * @param {number} zeroYards
 * @returns {number} meters
 */
function findPeakHeightBeforeZero(conditions, launchAngleRad, zeroYards) {
  return findHighestSample(simulateEveryYard(conditions, launchAngleRad, zeroYards))?.heightM ?? -Infinity;
}

/**
 * Maximum point-blank range zero: the farthest zero whose peak stays inside the vital
 * zone. Peak height grows with zero range, so bisection finds it.
 * @param {ShotConditions} conditions
 * @param {number} vitalRadiusM
 * @returns {BestHuntingZero | null} Null when no zero in the searched span works.
 */
export function findBestHuntingZero(conditions, vitalRadiusM) {
  let lowYards = BEST_ZERO_MIN_YARDS;
  let highYards = BEST_ZERO_MAX_YARDS;
  let bestAngle = null;

  for (let iteration = 0; iteration < BEST_ZERO_SEARCH_ITERATIONS; iteration++) {
    const candidateYards = (lowYards + highYards) / 2;
    const angle = findZeroAngle(conditions, yardsToMeters(candidateYards));
    const isTooHigh = angle === null || findPeakHeightBeforeZero(conditions, angle, candidateYards) > vitalRadiusM;
    if (isTooHigh) {
      highYards = candidateYards;
      continue;
    }
    lowYards = candidateYards;
    bestAngle = angle;
  }

  if (bestAngle === null) return null;
  return {
    zeroYards: lowYards,
    band: findPointBlankBand(conditions, bestAngle, vitalRadiusM, BEST_ZERO_BAND_LIMIT_YARDS),
  };
}
